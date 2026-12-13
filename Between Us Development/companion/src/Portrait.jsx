import React, { useEffect, useRef, useState } from 'react';
import clips from '../animations.json';

const files = [...new Set(Object.values(clips).flatMap(clip => [clip.file, clip.fallback]).filter(Boolean))];

export function Portrait({ state }) {
  const nodes = useRef(new Map());
  const [failed, setFailed] = useState(new Set());
  const [visible, setVisible] = useState('');
  const [still, setStill] = useState(false);
  const [missingPortrait, setMissingPortrait] = useState(false);

  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setStill(query.matches || document.hidden);
    change();
    query.addEventListener('change', change);
    document.addEventListener('visibilitychange', change);
    return () => {
      query.removeEventListener('change', change);
      document.removeEventListener('visibilitychange', change);
    };
  }, []);

  const clip = clips[state] ?? clips.rest;
  const file = [clip.file, clip.fallback, clips.rest.file, clips.rest.fallback]
    .find(name => name && !failed.has(name));
  function fail(name) {
    setFailed(previous => previous.has(name) ? previous : new Set([...previous, name]));
  }

  useEffect(() => {
    const node = nodes.current.get(file);
    if (still || !node) {
      setVisible('');
      return;
    }
    let active = true;
    node.muted = true;
    node.currentTime = 0;
    // Keep the last decoded frame until the next video actually starts.
    const deadline = setTimeout(() => { if (active) fail(file); }, 3500);
    node.play().then(() => {
      clearTimeout(deadline);
      if (active) setVisible(file);
    }).catch(error => {
      if (active && error.name !== 'AbortError') fail(file);
    });
    return () => {
      active = false;
      clearTimeout(deadline);
      node.pause();
    };
  }, [file, still]);

  return <div className="portrait" role="img" aria-label="Your Between Us companion" data-state={state}>
    {!missingPortrait && <div aria-hidden="true" className="still" data-show={!visible}>
      <img src="/media/portrait.png" alt="" onError={() => setMissingPortrait(true)} />
    </div>}
    {files.map(name => <video key={name} aria-hidden="true" tabIndex={-1}
      ref={node => { if (node) nodes.current.set(name, node); else nodes.current.delete(name); }}
      muted loop playsInline preload="auto" disablePictureInPicture disableRemotePlayback
      src={'/media/' + name} data-show={visible === name} onError={() => fail(name)} />)}
  </div>;
}
