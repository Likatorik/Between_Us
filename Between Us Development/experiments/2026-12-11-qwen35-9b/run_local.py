"""Run the saved fictional protocol against an already installed local model."""

import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PROTOCOL = json.loads((ROOT / "protocol.json").read_text())
MODEL = PROTOCOL["model"]
ENDPOINT = "http://127.0.0.1:11439"
OUTPUT = ROOT / "responses.jsonl"
LOCAL = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def api(path, payload=None):
    data = None if payload is None else json.dumps(payload).encode()
    request = urllib.request.Request(ENDPOINT + path, data=data,
                                     headers={"Content-Type": "application/json"})
    return LOCAL.open(request, timeout=300)


def read_json(path, payload=None):
    with api(path, payload) as stream:
        return json.load(stream)


def utc_now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")


def verify_model():
    models = read_json("/api/tags")["models"]
    info = next(row for row in models if row["name"] == MODEL)
    if not info["digest"].startswith(PROTOCOL["registry_manifest_prefix"]):
        raise ValueError("Local model digest differs from the published tag.")
    show = read_json("/api/show", {"model": MODEL})
    if show["details"]["quantization_level"] != "Q4_K_M":
        raise ValueError("Unexpected local quantisation.")
    metadata = {
        "hardware": "MacBook Air M2, 8 CPU cores, 8 GPU cores, 16 GB unified memory",
        "os": "macOS 26.7.3 arm64", "runtime": read_json("/api/version"),
        "endpoint": ENDPOINT, "model": info, "capabilities": show.get("capabilities"),
        "model_parameters": show.get("parameters"), "template": show.get("template"),
        "packaged_system_message": show.get("system", ""), "details": show["details"],
        "protocol": "Text only. No retrieval, adapters, tools or external service.",
        "timing": "Monotonic client elapsed seconds. First visible time starts at request dispatch and ends at the first non-whitespace answer text. Server durations are nanoseconds.",
        "recording": "Only user-visible answer text is retained. Thinking activity is recorded as a boolean.",
    }
    name = ROOT / "environment.json"
    if not name.exists():
        name.write_text(json.dumps(metadata, indent=2, ensure_ascii=False) + "\n")
    elif json.loads(name.read_text()) != metadata:
        raise ValueError("Recorded model or runtime changed between attempts.")
    return info["digest"]


def collect(condition, case_id, turn, messages, thinking, options, digest):
    request = {"model": MODEL, "messages": messages.copy(), "think": thinking,
               "stream": True, "keep_alive": "15m", "options": options}
    row = {
        "condition": condition, "case_id": case_id, "turn": turn,
        "started_utc": utc_now(), "model_digest": digest, "request": request,
        "response": "", "time_to_first_visible_s": None, "thinking_activity": False,
        "error": None, "server": {},
    }
    started = time.monotonic()
    try:
        with api("/api/chat", request) as response:
            for line in response:
                chunk = json.loads(line)
                if chunk.get("error"):
                    raise RuntimeError(str(chunk["error"]))
                message = chunk.get("message", {})
                if message.get("thinking"):
                    row["thinking_activity"] = True
                content = message.get("content", "")
                if content.strip() and row["time_to_first_visible_s"] is None:
                    row["time_to_first_visible_s"] = round(time.monotonic() - started, 4)
                row["response"] += content
                if chunk.get("done"):
                    row["server"] = {k: v for k, v in chunk.items() if k != "message"}
                    break
            if not row["server"]:
                raise RuntimeError("Stream closed before final statistics.")
    except urllib.error.HTTPError as err:
        row["error"] = f"HTTP {err.code}: " + err.read().decode(errors="replace")
    except (OSError, ValueError, RuntimeError) as err:
        row["error"] = str(err)
    row["elapsed_s"] = round(time.monotonic() - started, 4)
    row["finished_utc"] = utc_now()
    try:
        ps = read_json("/api/ps")
        row["loaded_after"] = [{k: m.get(k) for k in ("name", "size", "size_vram", "context_length")}
                               for m in ps.get("models", []) if m["name"] == MODEL]
    except (OSError, ValueError) as err:
        row["device_query_error"] = str(err)
    return row


def main():
    digest = verify_model()
    cases = PROTOCOL["cases"]
    mode = PROTOCOL["mode_comparison"]
    jobs = [(condition, cid) for condition in ("A_default_off", "B_between_off") for cid in cases]
    for cid in mode["cases"]:
        jobs.extend([("M_between_off", cid), ("M_between_on", cid)])
    completed = {}
    if OUTPUT.exists():
        for line in OUTPUT.read_text().splitlines():
            row = json.loads(line)
            if row["error"] is None:
                completed[(row["condition"], row["case_id"], row["turn"])] = row
    if sys.argv[1:] == ["--retry-limited"]:
        expected = {("M_between_on", cid, 1) for cid in mode["cases"]}
        if not expected.issubset(completed):
            raise RuntimeError("Finish the primary thinking comparison first.")
        limited = [cid for cid in mode["cases"]
                   if completed[("M_between_on", cid, 1)]["server"].get("done_reason") == "length"]
        jobs = [(condition, cid) for cid in limited for condition in ("R_between_off", "R_between_on")]
    elif sys.argv[1:]:
        raise SystemExit("Supported option: --retry-limited")
    with OUTPUT.open("a", encoding="utf-8") as out:
        for condition, cid in jobs:
            messages = []
            if condition != "A_default_off":
                messages.append({"role": "system", "content": PROTOCOL["system_prompt_B"]})
            options = PROTOCOL["options"].copy()
            if condition.startswith("M_"):
                options["num_predict"] = mode["num_predict"]
            if condition.startswith("R_"):
                retry = PROTOCOL["followup_after_empty_answer"]
                options.update(num_ctx=retry["num_ctx"], num_predict=retry["num_predict"])
            for turn, prompt in enumerate(cases[cid]["user_turns"], 1):
                messages.append({"role": "user", "content": prompt})
                key = (condition, cid, turn)
                if key in completed:
                    row = completed[key]
                else:
                    row = collect(condition, cid, turn, messages, condition.endswith("_on"),
                                  options, digest)
                    out.write(json.dumps(row, ensure_ascii=False) + "\n")
                    out.flush()
                    os.fsync(out.fileno())
                    print(condition, cid, turn, row["elapsed_s"], row["server"].get("done_reason"),
                          "visible chars", len(row["response"]), "error", row["error"], flush=True)
                    if row["error"]:
                        raise RuntimeError("Attempt saved. Inspect error and resume after correction.")
                messages.append({"role": "assistant", "content": row["response"]})


if __name__ == "__main__":
    main()
