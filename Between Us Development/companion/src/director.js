import clips from '../animations.json';

// The renderer receives just a state. A future 3D rig can use the same contract.
export function createDirector(render) {
  let timer;
  function show(state) {
    clearTimeout(timer);
    render(state);
  }
  const rest = () => show('rest');
  return {
    rest,
    listen() {
      show('listening');
      timer = setTimeout(() => show('thinking'), clips.listening.duration);
    },
    react(cue) {
      const state = ['happy', 'empathy', 'concern'].includes(cue) ? cue : 'rest';
      show(state);
      const duration = clips[state].duration || 0;
      if (duration) timer = setTimeout(rest, duration);
      return duration;
    },
    speaking() { show('talking'); },
    dispose() { clearTimeout(timer); },
  };
}
