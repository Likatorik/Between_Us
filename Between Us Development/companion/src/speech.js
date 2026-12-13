// Only the latest WAV lives in this tab. Cancel both late fetches and pending play().
export function createSpeech(director, report) {
  let current;
  let cached;
  function stop() {
    if (current) {
      const { audio, abort } = current;
      current = null;
      abort.abort();
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      director.rest();
    }
    report('idle');
  }

  function forget() {
    stop();
    if (cached) URL.revokeObjectURL(cached.url);
    cached = null;
  }

  async function play(words, reactionMs = 0) {
    stop();
    const audio = new Audio();
    const abort = new AbortController();
    const job = { audio, abort };
    current = job;
    report('loading');
    const finish = (status) => {
      if (current !== job) return;
      stop();
      report(status);
    };
    audio.onplaying = () => {
      if (current !== job) return;
      director.speaking();
      report('speaking');
    };
    audio.onwaiting = audio.onpause = () => {
      if (current !== job || audio.ended) return;
      director.rest();
      report('loading');
    };
    audio.onended = () => finish('idle');
    audio.onerror = () => finish('failed');

    try {
      if (cached?.words !== words) {
        const delay = new Promise(resolve => setTimeout(resolve, reactionMs));
        const response = await fetch('/api/speech', {
          method: 'POST', signal: abort.signal, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: words }),
        });
        if (!response.ok || !response.headers.get('Content-Type')?.startsWith('audio/wav')) {
          throw new Error('Speech unavailable');
        }
        const blob = await response.blob();
        await delay;
        if (current !== job) return;
        if (cached) URL.revokeObjectURL(cached.url);
        cached = { words, url: URL.createObjectURL(blob) };
      }
      audio.src = cached.url;
      await audio.play();
    } catch (error) {
      finish(error.name === 'NotAllowedError' ? 'blocked' : 'failed');
    }
  }
  return { play, stop, forget };
}
