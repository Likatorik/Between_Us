"""Optional one-time setup for offline English dictation on the development Mac."""
import hashlib
import os
from pathlib import Path

LOCAL = Path(__file__).resolve().parents[2] / ".local"
FILENAME = "ggml-base.en-q5_1.bin"
SHA256 = "4baf70dd0d7c4247ba2b81fafd9c01005ac77c2f9ef064e00dcf195d0e2fdd2f"
MODEL = LOCAL / "dictation" / FILENAME

if __name__ == "__main__":
    os.environ["HF_HOME"] = str(LOCAL / "hf")
    os.environ["HF_HUB_DISABLE_XET"] = "1"
    os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
    os.environ["HF_HUB_DOWNLOAD_TIMEOUT"] = "90"
    from huggingface_hub import hf_hub_download
    hf_hub_download("ggerganov/whisper.cpp", FILENAME, token=False, local_dir=MODEL.parent,
                    revision="5359861c739e955e79d9a303bcbc70fb988958b1")
    if hashlib.sha256(MODEL.read_bytes()).hexdigest() != SHA256:
        raise SystemExit("Whisper model checksum mismatch.")
    print("Verified the local English dictation model.")
