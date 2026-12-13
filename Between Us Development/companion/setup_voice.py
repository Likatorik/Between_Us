"""Provision just Libra's Apple Silicon files. Never called while chatting."""
import os
from pathlib import Path

LOCAL = Path(__file__).resolve().parents[2] / ".local"
os.environ["HF_HOME"] = str(LOCAL / "hf")
os.environ["HF_HUB_DISABLE_XET"] = "1"
os.environ["HF_HUB_DOWNLOAD_TIMEOUT"] = "90"
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"

if __name__ == "__main__":
    from huggingface_hub import snapshot_download
    snapshot_download(
        "Ekam/Libra-TTS", revision="a29b9e64155bffd08966f180502ca412cb358c92",
        local_dir=LOCAL / "libra", token=False,
        allow_patterns=["LICENSE", "config.json", "tokenizer.json", "frontend/*",
                        "model.safetensors", "codec.safetensors"],
    )
