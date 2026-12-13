// The context resamples the requested stream to 16 kHz. No audio is played back.
class Capture extends AudioWorkletProcessor {
  process(inputs) {
    const samples = inputs[0]?.[0];
    if (samples) {
      const pcm = Int16Array.from(samples, sample => Math.max(-1, Math.min(1, sample)) * 32767);
      this.port.postMessage(pcm, [pcm.buffer]);
    }
    return true;
  }
}
registerProcessor('between-us-capture', Capture);
