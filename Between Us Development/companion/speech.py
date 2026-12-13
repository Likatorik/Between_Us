"""Libra MLX runs in a dedicated worker. No model download or audio files during chat."""
from functools import lru_cache
from io import BytesIO
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MODEL_PATH = ROOT / ".local/libra"
VOICE = "nina"


def installed():
    return all((MODEL_PATH / file).is_file() for file in
               ("model.safetensors", "codec.safetensors", "tokenizer.json", "config.json"))


@lru_cache(maxsize=1)
def engine():
    if not installed():
        raise FileNotFoundError("Libra is not installed")
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
    os.environ["TOKENIZERS_PARALLELISM"] = "false"
    from libra_tts import LibraTTS
    return LibraTTS(model=str(MODEL_PATH), backend="mlx")


def warmup():
    # Do not return the MLX model through the process pool.
    engine()


def render(words, voice=VOICE):
    model = engine()
    import numpy as np
    import soundfile as sf
    audio = model.synthesize(words, voice=voice, style="warm", seed=0)
    if not audio.size or not np.isfinite(audio).all() or np.max(np.abs(audio)) < .001:
        raise ValueError("No usable audio")
    out = BytesIO()
    sf.write(out, audio, model.sample_rate, format="WAV", subtype="PCM_16")
    return out.getvalue()


if __name__ == "__main__":
    import time
    import wave
    samples = ROOT / "Voice samples"
    samples.mkdir(exist_ok=True)
    phrase = "I'm glad you told me. What part of that conversation has stayed with you?"
    for name in ("nina", "sofia"):
        start = time.monotonic()
        data = render(phrase, name)
        target = samples / f"{name.title()} - warm.wav"
        target.write_bytes(data)
        with wave.open(str(target), "rb") as wav:
            print(f"{name} • {wav.getframerate()} Hz • {wav.getnframes() / wav.getframerate():.2f}s"
                  f" audio in {time.monotonic()-start:.2f}s", flush=True)
