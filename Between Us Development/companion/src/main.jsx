import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/dm-sans';
import './style.css';
import { createDirector } from './director';
import { Portrait } from './Portrait';
import { createSpeech } from './speech';
import { createDictation } from './dictation';
import { Introduction } from './Introduction';

const glyphs = {
  voice: <><path d="M11 4.5 5.8 9H3v6h2.8l5.2 4.5z"/><path d="M15 8a5.5 5.5 0 0 1 0 8m3-11a9.4 9.4 0 0 1 0 14"/></>,
  muted: <><path d="M11 4.5 5.8 9H3v6h2.8l5.2 4.5z"/><path d="m16 10 5 5m0-5-5 5"/></>,
  microphone: <><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  send: <path d="M12 19V5m-6 6 6-6 6 6"/>,
  stop: <rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor" stroke="none"/>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></>,
  replay: <><path d="M3.6 10a8.5 8.5 0 1 1 1.6 7M3.6 4.5V10H9"/></>,
};
function Icon({ name, size = 20 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{glyphs[name]}</svg>;
}

function Welcome() {
  return <div className="welcome">
    <svg width="68" height="48" className="mb-5" viewBox="0 0 68 48" fill="none" aria-hidden="true">
      <path d="M31 41C23 35 8 25 10 14c2-10 15-10 21 1 5-10 17-11 19-3 3 11-15 24-22 27" stroke="#ac87d6" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M56 20q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8Z" fill="#c8a2eb"/>
      <path d="M5 25q1 4 4 5-3 1-4 5-1-4-4-5 3-1 4-5Z" fill="#e0c9f7"/>
    </svg>
    <h2 className="font-medium">What’s on your mind?</h2>
    <p>Take your time. We can start anywhere.</p>
  </div>;
}

function App() {
  const [state, setState] = useState('rest');
  const [voice, setVoice] = useState(true);
  const [audio, setAudio] = useState('idle');
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [brand, setBrand] = useState(true);
  const [director] = useState(() => createDirector(setState));
  const [speech] = useState(() => createSpeech(director, setAudio));
  const request = useRef(null);
  const transcript = useRef(null);
  const input = useRef(null);
  const voiceEnabled = useRef(true);
  const playing = audio === 'speaking' || audio === 'loading';
  const [mic, setMic] = useState({ phase: 'idle', note: '' });
  const [dictation] = useState(() => createDictation(setMic, text => {
    setDraft(previous => [previous.trimEnd(), text].filter(Boolean).join(' ').slice(0, 2000));
    input.current?.focus();
  }));
  const dictating = mic.phase !== 'idle';
  const recording = mic.phase === 'recording';
  const micLabel = recording ? 'Stop recording' : dictating ? 'Cancel dictation' : 'Dictate message';
  const latest = messages.at(-1);
  const empty = !messages.length;

  useEffect(() => {
    const hide = () => { if (document.hidden && dictation.active()) dictation.cancel(); };
    const leave = () => {
      dictation.cancel();
      request.current?.abort();
      speech.forget();
      director.dispose();
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', leave);
    return () => {
      leave();
      window.removeEventListener('pagehide', leave);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [speech, director, dictation]);

  useLayoutEffect(() => {
    const list = transcript.current;
    if (!list) return;
    function revealLatest() {
      const last = list.lastElementChild;
      list.scrollTop = list.scrollHeight - Math.max(last?.offsetHeight || 0, list.clientHeight);
    }
    revealLatest();
    const resize = new ResizeObserver(revealLatest);
    resize.observe(list);
    return () => resize.disconnect();
  }, [messages, pending, error]);

  useLayoutEffect(() => {
    const field = input.current;
    function fit() {
      field.style.height = 'auto';
      field.style.height = field.scrollHeight + 'px';
    }
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [draft]);

  function toggleVoice() {
    voiceEnabled.current = !voiceEnabled.current;
    setVoice(voiceEnabled.current);
    if (!voiceEnabled.current) speech.stop();
  }

  function reset() {
    dictation.cancel();
    request.current?.abort();
    request.current = null;
    speech.forget();
    director.rest();
    setMessages([]);
    setDraft('');
    setPending(false);
    setError('');
    input.current.focus();
  }

  async function send(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || request.current || dictation.active()) return;
    if (mic.note) dictation.cancel();
    const controller = new AbortController();
    request.current = controller;
    speech.forget();
    director.listen();
    setPending(true);
    setError('');
    setMessages([...messages, { role: 'user', content: text }]);
    setDraft('');
    input.current.focus();
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: messages.slice(-12).map(({role, content}) => ({role, content})) }),
      });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) {
        setError(data.error || 'Please try again.');
        director.rest();
        return;
      }
      setMessages(previous => [...previous, { role: 'assistant', content: data.reply, support: data.support }]);
      const duration = director.react(data.reaction);
      if (data.reaction === 'concern') {
        voiceEnabled.current = false;
        setVoice(false);
      } else if (voiceEnabled.current) {
        speech.play(data.reply, duration);
      }
    } catch {
      if (!controller.signal.aborted) {
        director.rest();
        setError('Couldn’t reach the local app. Check the launcher and try again.');
      }
    } finally {
      if (request.current === controller) {
        setPending(false);
        request.current = null;
      }
    }
  }

  function restore() {
    setDraft(latest.content);
    setMessages(messages.slice(0, -1));
    setError('');
    input.current.focus();
  }

  return <div className="app mx-auto grid h-dvh">
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        {brand && <img className="logo" src="/media/robot.png" alt="" onError={() => setBrand(false)} />}
        <h1>Between Us</h1>
      </div>
      <div className="controls flex items-center">
        <button type="button" className="voice control" aria-pressed={voice} aria-label="Voice"
          title={voice ? 'Turn automatic speech off' : 'Turn automatic speech on'} onClick={toggleVoice}>
          <Icon name={voice ? 'voice' : 'muted'} size={21}/>
          <span>Voice {voice ? 'on' : 'off'}</span>
        </button>
        <button type="button" className="new control" aria-label="New conversation" onClick={reset}>
          <Icon name="plus"/><span>New <span className="long">conversation</span><span className="short">chat</span></span>
        </button>
      </div>
    </header>

    <main className="grid min-h-0 items-center">
      <div className="stage flex items-center justify-center">
        <Portrait state={state}/>
      </div>
      <section aria-label="Our conversation" className={'conversation flex min-h-0 min-w-0 flex-col ' + (empty ? 'empty' : '')}>
        {empty ? <Welcome/> : <>
          <h2 className="eyebrow">Our conversation</h2>
          <div className="transcript min-h-0 overflow-y-auto overscroll-contain" role="log" aria-live="polite"
            aria-label="Messages" ref={transcript} tabIndex="0">
            {messages.map(({ role, content, support }, i) =>
              <div key={i} className={'message ' + role}>
                <span className="sr-only">{role === 'user' ? 'You' : 'Between Us'}</span>
                {support && <small className="mb-1 block text-sm text-[#76568f]">Safety guidance</small>}
                <p dir="auto" className="whitespace-pre-wrap">{content}</p>
              </div>)}
            {pending && <div role="status" className="dots flex gap-1.5 py-3" aria-label="Writing a reply">
              <i/><i/><i/>
            </div>}
          </div>
          <div className="action flex flex-wrap items-center gap-2" aria-live="polite">
            {error ? <><span role="alert">{error}</span><button type="button" onClick={restore}>Edit and retry</button></> :
              latest.role === 'assistant' && <>
                {playing ? <button type="button" onClick={speech.stop}><Icon name="stop" size={18}/>Stop speech</button> :
                  <button type="button" disabled={dictating} onClick={() => speech.play(latest.content)}>
                    <Icon name="replay" size={17}/>Replay response
                  </button>}
                {audio === 'loading' && <span>Preparing voice…</span>}
                {audio === 'failed' && <span>Voice unavailable. You can still chat.</span>}
                {audio === 'blocked' && <span>Tap replay to hear this reply.</span>}
              </>}
          </div>
        </>}

        <form className="composer flex shrink-0 items-end" onSubmit={send}>
          <textarea aria-label="Your message" rows={1} maxLength={2000} autoComplete="off" ref={input}
            placeholder={empty ? 'Share a thought…' : 'Share what’s on your mind…'}
            value={draft} onChange={e => {
              if (mic.note && !dictating) dictation.cancel();
              setDraft(e.target.value);
            }} readOnly={pending || !!error}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
            }}/>
          <button type="button" className="mic" data-active={dictating} aria-label={micLabel}
            title={playing ? 'Stop speech before dictating' : micLabel}
            disabled={playing || pending || !!error || (!dictating && draft.length >= 2000)}
            onClick={() => {
              if (recording) dictation.finish();
              else if (dictating) dictation.cancel();
              else dictation.start();
            }}>
            <Icon name={dictating ? 'stop' : 'microphone'} size={21}/>
          </button>
          <button type="submit" aria-label="Send message" disabled={!draft.trim() || pending || !!error || dictating}
            className="send grid shrink-0 place-items-center rounded-full">
            <Icon name="send" size={24}/>
          </button>
        </form>
        {mic.note ? <p className="mic-note" role="status" data-recording={recording}>{mic.note}</p> :
          <p className="privacy flex items-center justify-center gap-1.5"><Icon name="lock" size={14}/>This chat stays on this device</p>}
      </section>
    </main>
  </div>;
}

function Entry() {
  const [started, setStarted] = useState(false);
  return started ? <App/> : <Introduction onBegin={() => setStarted(true)}/>;
}

createRoot(document.getElementById('root')).render(<Entry/>);
