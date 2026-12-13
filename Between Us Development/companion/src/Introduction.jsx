import React, { useState } from 'react';
import './introduction.css';

export function Introduction({ onBegin }) {
  const [logo, setLogo] = useState(true);
  return <div className="intro">
    <main className="intro-content">
      {logo && <div className="intro-mark">
        <img src="/media/robot.png" alt="" onError={() => setLogo(false)} />
        <svg aria-hidden="true" viewBox="0 0 220 150" fill="currentColor">
          <path d="M27 39q1 11 10 12-9 1-10 12-1-11-10-12 9-1 10-12M184 14q1 11 10 12-9 1-10 12-1-11-10-12 9-1 10-12" />
          <path opacity=".55" d="M198 38q.5 6 6 7-5.5 1-6 7-.5-6-6-7 5.5-1 6-7M40 22q.5 6 6 7-5.5 1-6 7-.5-6-6-7 5.5-1 6-7" />
        </svg>
      </div>}
      <h1>Between Us</h1>
      <p className="intro-subtitle">A little space for yourself.</p>
      <p className="intro-description">An AI companion designed to help you reflect on your relationships with yourself and your loved ones.</p>
      <p className="intro-support">Understand your emotions. Explore different perspectives. Find your own answers.</p>
      <button className="intro-button" type="button" onClick={onBegin}>Let's talk
        <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12h16m-6-6 6 6-6 6"/>
        </svg>
      </button>
    </main>
    <footer>This experimental AI companion is for self-reflection and is not a substitute for professional mental health support.</footer>
  </div>;
}
