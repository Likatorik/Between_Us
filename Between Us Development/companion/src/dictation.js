import processor from './capture.worklet.js?url&no-inline';

const rate = 16000;
const limit = 30;
const unavailable = 'Local dictation is unavailable. You can still type.';

export function createDictation(report, insert) {
  let current;

  function release(job) {
    clearTimeout(job.timer);
    job.stream?.getTracks().forEach(track => track.stop());
    job.node?.port.close();
    job.node?.disconnect();
    job.source?.disconnect();
    job.context?.close().catch(() => {});
    job.samples = null;
  }

  function cancel(note = '') {
    const job = current;
    current = null;
    if (job) {
      job.abort.abort();
      release(job);
    }
    report({ phase: 'idle', note });
  }

  async function finish() {
    const job = current;
    if (!job || !job.samples) return;
    const pcm = job.samples.subarray(0, job.length);
    release(job);
    report({ phase: 'transcribing', note: 'Transcribing on this Mac…' });
    try {
      const response = await fetch('/api/transcribe', {
        method: 'POST', signal: job.abort.signal,
        headers: { 'Content-Type': 'application/octet-stream' },
        body: pcm,
      });
      const data = await response.json();
      if (job !== current) return;
      if (!response.ok || !data.text) return cancel(data.error || unavailable);
      current = null;
      report({ phase: 'idle', note: '' });
      insert(data.text);
    } catch {
      if (job === current) cancel(unavailable);
    } finally {
      pcm.fill(0);
    }
  }

  async function start() {
    if (current) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) return cancel(unavailable);
    const job = { abort: new AbortController(), length: 0 };
    current = job;
    report({ phase: 'requesting', note: 'Requesting microphone access…' });
    try {
      job.context = new AudioContext({sampleRate: rate});
      const resumed = job.context.resume();
      const [status] = await Promise.all([
        fetch('/api/transcribe', { signal: job.abort.signal }).then(response => response.json()),
        resumed,
        job.context.audioWorklet.addModule(processor),
      ]);
      if (job !== current) return;
      if (!status.available || job.context.sampleRate !== rate) return cancel(unavailable);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
      if (current !== job) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      job.stream = stream;
      job.source = job.context.createMediaStreamSource(stream);
      job.node = new AudioWorkletNode(job.context, 'between-us-capture');
      job.samples = new Int16Array(rate * limit);
      job.node.port.onmessage = ({data}) => {
        if (current !== job || !job.samples) return;
        const part = data.subarray(0, job.samples.length - job.length);
        job.samples.set(part, job.length);
        job.length += part.length;
        if (job.length === job.samples.length) finish();
      };
      stream.getAudioTracks()[0].onended = () => { if (current === job) finish(); };
      job.source.connect(job.node).connect(job.context.destination);
      job.timer = setTimeout(finish, limit * 1000);
      report({ phase: 'recording', note: 'Recording · Tap stop when ready · 30s max' });
    } catch (error) {
      if (current !== job) return;
      cancel(error.name === 'NotAllowedError'
        ? 'Microphone access denied. Allow it in your browser or type instead.'
        : 'Couldn’t start the microphone. You can still type.');
    }
  }

  return { start, finish, cancel, active: () => Boolean(current) };
}
