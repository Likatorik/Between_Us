"""One local utterance per process. PCM and transcript pass through pipes only."""
from importlib.util import find_spec
from pathlib import Path
import subprocess
import sys

from setup_dictation import MODEL

MAX_BYTES = 30 * 16000 * 2


def available():
    return MODEL.is_file() and find_spec("pywhispercpp") is not None


def transcribe(pcm):
    if not available():
        raise FileNotFoundError()
    if len(pcm) < 8000 or len(pcm) > MAX_BYTES or len(pcm) % 2:
        raise ValueError()
    # Exit releases the native decoder's buffers as well as the recording.
    result = subprocess.run([sys.executable, "-B", str(Path(__file__).resolve())],
                            input=pcm, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                            timeout=45, check=True)
    return result.stdout.decode("utf-8").strip()


if __name__ == "__main__":
    import numpy as np
    from pywhispercpp.model import Model

    audio = np.frombuffer(sys.stdin.buffer.read(MAX_BYTES), dtype="<i2").astype(np.float32) / 32768
    if not available() or not audio.size or np.max(np.abs(audio)) < 0.008:
        sys.exit(0)
    model = Model(str(MODEL), language="en", n_threads=4, no_context=True, context_params={"use_gpu": False},
                  print_progress=False, print_realtime=False, print_timestamps=False,
                  redirect_whispercpp_logs_to=None)
    words = " ".join(s.text.strip() for s in model.transcribe(audio) if s.text.strip())
    sys.stdout.buffer.write(words.encode("utf-8"))
