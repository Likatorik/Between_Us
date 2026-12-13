"""Loopback-only bridge for the React build, private video, Gemma and Libra."""
from concurrent.futures import ProcessPoolExecutor
from concurrent.futures.process import BrokenProcessPool
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import multiprocessing
import os
from pathlib import Path
import re
import signal
import subprocess
import threading
from urllib.parse import urlsplit
import webbrowser

import conversation
import dictation
import speech

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DIST = HERE / "dist"
HOST = "127.0.0.1"
PORT = int(os.environ.get("BETWEEN_US_PORT", "8766"))
ORIGIN = f"http://{HOST}:{PORT}"
CHAT_LOCK = threading.Lock()
AUDIO_LOCK = threading.Lock()
DICTATION_LOCK = threading.Lock()
MEDIA = {
    "/media/robot.png": ROOT / "between_us_project_backup/assets/robot.png",
    "/media/portrait.png": ROOT / "ChatGPT Image 11 Dec 2026, 19_28_19.png",
}
for clip in json.loads((HERE / "animations.json").read_text()).values():
    for filename in (clip.get("file"), clip.get("fallback")):
        if filename and re.fullmatch(r"[a-zA-Z0-9_-]+\.mp4", filename):
            MEDIA["/media/" + filename] = ROOT / filename


def byte_range(value, size):
    match = re.fullmatch(r"bytes=(\d*)-(\d*)", value)
    if not match or not any(match.groups()):
        raise ValueError()
    left, right = match.groups()
    start = int(left) if left else max(0, size - int(right))
    end = min(size - 1, int(right)) if left and right else size - 1
    if start > end:
        raise ValueError()
    return start, end


def init_worker():
    # Let the launcher coordinate a clean shutdown on Control-C.
    signal.signal(signal.SIGINT, signal.SIG_IGN)


class LocalServer(ThreadingHTTPServer):
    daemon_threads = True
    pool = None

    def voice_worker(self):
        if self.pool is None:
            self.pool = ProcessPoolExecutor(max_workers=1, initializer=init_worker,
                                            mp_context=multiprocessing.get_context("spawn"))
        return self.pool

    def speak(self, text):
        # A native audio failure must not take down the chat process.
        with AUDIO_LOCK:
            try:
                return self.voice_worker().submit(speech.render, text).result(timeout=90)
            except BrokenProcessPool:
                self.pool.shutdown(wait=False)
                self.pool = None
                raise

    def server_close(self):
        super().server_close()
        if self.pool:
            self.pool.shutdown(wait=False, cancel_futures=True)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def finish_headers(self, status, kind, length, **extra):
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(length))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; "
                         "frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'")
        for key, value in extra.items():
            self.send_header(key, value)
        self.end_headers()

    def send(self, status, kind, data):
        self.finish_headers(status, kind, len(data))
        if self.command != "HEAD":
            self.wfile.write(data)

    def result(self, status, **fields):
        self.send(status, "application/json", json.dumps(fields).encode())

    def allowed(self):
        return self.headers.get("Host") == urlsplit(ORIGIN).netloc

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        if not self.allowed():
            return self.result(403, error="Use the address shown in the launcher.")
        path = urlsplit(self.path).path
        if path == "/api/transcribe":
            return self.result(200, available=dictation.available())
        if path in ("/", "/index.html"):
            file = DIST / "index.html"
        elif re.fullmatch(r"/assets/[\w.-]+\.(?:css|js|woff2)", path):
            file = DIST / path[1:]
        else:
            file = MEDIA.get(path)
        if not file or file.is_symlink() or not file.is_file():
            return self.result(404, error="File unavailable.")
        try:
            if file.suffix != ".mp4":
                kind = mimetypes.guess_type(file.name)[0] or "application/octet-stream"
                return self.send(200, kind, file.read_bytes())
            # Native Safari playback requests small byte ranges before seeking.
            size = file.stat().st_size
            start, end = 0, size - 1
            extra = {"Accept-Ranges": "bytes"}
            if "Range" in self.headers:
                try:
                    start, end = byte_range(self.headers["Range"], size)
                except ValueError:
                    return self.finish_headers(416, "video/mp4", 0, **{"Content-Range": f"bytes */{size}"})
                extra["Content-Range"] = f"bytes {start}-{end}/{size}"
            self.finish_headers(206 if "Range" in self.headers else 200, "video/mp4", end-start+1, **extra)
            if self.command != "HEAD":
                with file.open("rb") as source:
                    source.seek(start)
                    remaining = end - start + 1
                    while remaining and (part := source.read(min(65536, remaining))):
                        self.wfile.write(part)
                        remaining -= len(part)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def dictate(self):
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 8000 <= size <= dictation.MAX_BYTES or size % 2:
                raise ValueError()
            with DICTATION_LOCK:
                words = dictation.transcribe(self.rfile.read(size))
            if not words:
                raise ValueError()
        except ValueError:
            return self.result(400, error="No clear speech detected. Try again or type.")
        except (OSError, subprocess.SubprocessError):
            return self.result(503, error="Local dictation is unavailable. You can still type.")
        self.result(200, text=words)

    def do_POST(self):
        is_audio = self.path == "/api/transcribe"
        expected = "application/octet-stream" if is_audio else "application/json"
        if (not self.allowed() or self.headers.get("Origin") != ORIGIN
                or self.headers.get_content_type() != expected):
            return self.result(403, error="Use the local Between Us page.")
        if is_audio:
            try:
                return self.dictate()
            except (BrokenPipeError, ConnectionResetError):
                return
        if self.path not in ("/api/chat", "/api/speech"):
            return self.result(404, error="Unknown request.")
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 112000:
                raise ValueError()
            body = json.loads(self.rfile.read(size))
            if not isinstance(body, dict):
                raise ValueError()
            if self.path == "/api/chat":
                messages = conversation.turns(body)
            elif not conversation.valid_words(body.get("text")):
                raise ValueError()
        except (ValueError, RecursionError):
            return self.result(400, error="Please send a message up to 2,000 characters long.")
        try:
            if self.path == "/api/speech":
                try:
                    if not speech.installed():
                        raise FileNotFoundError()
                    data = self.server.speak(body["text"])
                except Exception:
                    return self.result(503, error="Voice is unavailable. You can keep chatting by text.")
                return self.send(200, "audio/wav", data)
            try:
                with CHAT_LOCK:
                    answer = conversation.answer(messages)
            except OSError:
                return self.result(503, error="Check that LM Studio is running on port 1234 with Gemma 4 E2B MLX 4-bit loaded.")
            except (ValueError, TypeError, KeyError, IndexError, AttributeError):
                return self.result(502, error="I couldn’t finish that reply. Please try again.")
            self.result(200, **answer)
        except (BrokenPipeError, ConnectionResetError):
            pass


if __name__ == "__main__":
    if not (DIST / "index.html").is_file():
        raise SystemExit("Build the companion first with pnpm install and pnpm build.")
    try:
        server = LocalServer((HOST, PORT), Handler)
    except OSError as exc:
        raise SystemExit(f"Could not open {ORIGIN}. Check for a running copy.\n{exc}")
    with server:
        if speech.installed():
            server.voice_worker().submit(speech.warmup)
        print(f"Between Us • {ORIGIN}/\nPress Control-C to stop.", flush=True)
        if os.environ.get("BETWEEN_US_OPEN") == "1":
            webbrowser.open(ORIGIN + "/")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
