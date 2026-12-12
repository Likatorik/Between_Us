#!/usr/bin/env python3
"""Serve the existing avatar studio and a single-turn Qwen chat on this Mac."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlsplit
from urllib.request import Request, ProxyHandler, build_opener


STUDIO = Path(__file__).resolve().parent
PROJECT = STUDIO.parent.parent
PORT = 8765
URL = f"http://127.0.0.1:{PORT}"
OLLAMA = "http://127.0.0.1:11439"
MODEL = "qwen3.5:9b-q4_K_M"
PROTOCOL = STUDIO.parent / "experiments/2026-12-11-qwen35-9b/protocol.json"
LOCAL = build_opener(ProxyHandler({}))
MODEL_LOCK = threading.Lock()

# Publish only the files the studio uses. The backup directory stays private.
ASSETS = {"/" + name: STUDIO / name for name in
          ("avatar.css", "avatar.js", "studio.js", "chat.css", "chat.js", "layouts.css")}
for name in ("ChatGPT Image 11 Dec 2026, 19_28_32.png",
             "ChatGPT Image 11 Dec 2026, 19_28_19.png",
             "between_us_project_backup/assets/robot.png",
             "between_us_project_backup/assets/avatars/lavender.png"):
    ASSETS["/" + name] = PROJECT / name
TYPES = {".css": "text/css", ".js": "text/javascript", ".png": "image/png"}


class Demo(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_bytes(self, status, content_type, data):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; style-src 'self' 'unsafe-inline'; "
                         "frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        self.end_headers()
        self.wfile.write(data)

    def send_json(self, status, **fields):
        self.send_bytes(status, "application/json", json.dumps(fields).encode())

    def local_host(self):
        if self.headers.get("Host") != urlsplit(URL).netloc:
            self.send_json(403, error="Open the local address printed by the launcher.")
            return False
        return True

    def do_GET(self):
        if not self.local_host():
            return
        path = unquote(urlsplit(self.path).path)
        if path in ("/", "/index.html", "/chat-panel.html"):
            self.send_bytes(200, "text/html; charset=utf-8", (STUDIO / "index.html").read_bytes())
        elif path in ASSETS and ASSETS[path].is_file():
            asset = ASSETS[path]
            self.send_bytes(200, TYPES[asset.suffix], asset.read_bytes())
        else:
            self.send_json(404, error="File unavailable.")

    def do_POST(self):
        if not self.local_host():
            return
        if self.path != "/api/chat":
            self.send_json(404, error="Unknown request.")
            return
        if self.headers.get("Origin") != URL or self.headers.get_content_type() != "application/json":
            self.send_json(403, error="Send your message from the local demo page.")
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 32000:
                raise ValueError()
            body = json.loads(self.rfile.read(size))
            message = body.get("message") if isinstance(body, dict) else None
            if not isinstance(message, str) or not 0 < len(message.strip()) <= 2000:
                raise ValueError()
        except (ValueError, UnicodeError):
            self.send_json(400, error="Enter a message of up to 2,000 characters.")
            return
        if not MODEL_LOCK.acquire(blocking=False):
            self.send_json(429, error="Qwen is answering another message. Please try again shortly.")
            return
        try:
            protocol = self.server.protocol
            request = Request(OLLAMA + "/api/chat", headers={"Content-Type": "application/json"},
                              data=json.dumps({
                                  "model": MODEL, "think": False, "stream": False,
                                  "options": protocol["options"],
                                  "messages": [{"role": "system", "content": protocol["system_prompt_B"]},
                                               {"role": "user", "content": message.strip()}]
                              }).encode())
            with LOCAL.open(request, timeout=120) as result:
                reply = json.load(result)["message"]["content"].strip()
            if not reply:
                raise ValueError("empty reply")
        except HTTPError as error:
            detail = ("The installed Qwen model was not found by Ollama." if error.code == 404
                      else "Ollama could not generate a reply. Try Send again.")
            self.send_json(503, error=detail)
        except (URLError, OSError):
            self.send_json(503, error="Local Ollama did not respond. Try again, or restart the demo launcher.")
        except (ValueError, KeyError, TypeError, AttributeError):
            self.send_json(502, error="Qwen returned no readable reply. Try Send again.")
        else:
            self.send_json(200, reply=reply)
        finally:
            MODEL_LOCK.release()


def ollama_ready():
    try:
        with LOCAL.open(OLLAMA + "/api/version", timeout=1) as result:
            return bool(json.load(result).get("version"))
    except (OSError, ValueError):
        return False


def main():
    protocol = json.loads(PROTOCOL.read_text(encoding="utf-8"))
    if protocol["model"] != MODEL or not protocol["system_prompt_B"].strip():
        raise SystemExit("The saved Between Us protocol does not match this demo.")
    try:
        server = ThreadingHTTPServer(("127.0.0.1", PORT), Demo)
    except OSError as error:
        raise SystemExit(f"Cannot open the demo port. If already running, open {URL}/\n{error}")
    process = None
    try:
        server.protocol = protocol
        if not ollama_ready():
            candidates = [Path.home() / "Applications/Ollama.app/Contents/Resources/ollama",
                          Path("/Applications/Ollama.app/Contents/Resources/ollama")]
            cli = shutil.which("ollama") or next((str(p) for p in candidates if p.is_file()), None)
            if cli:
                env = dict(os.environ, OLLAMA_HOST=urlsplit(OLLAMA).netloc, OLLAMA_NO_CLOUD="1",
                           OLLAMA_NUM_PARALLEL="1")
                process = subprocess.Popen([cli, "serve"], env=env, stdout=subprocess.DEVNULL,
                                           stderr=subprocess.DEVNULL)
                for _ in range(50):
                    if ollama_ready() or process.poll() is not None:
                        break
                    time.sleep(0.1)
        if not ollama_ready():
            print("Local Ollama is unavailable. The avatar studio can still open.")
        print(f"Between Us is ready. Open {URL}/ in Safari.\nPress Control-C here to stop.", flush=True)
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
        if process is not None and process.poll() is None:
            process.terminate()
            process.wait(timeout=15)


if __name__ == "__main__":
    main()
