# Between Us · Development and testing

13 December 2026 · Apple M2, 16 GB · Local research prototype

The [launcher](Start%20Between%20Us.command) serves a new React and Tailwind app on port 8766. The original studio and earlier training and retrieval experiments remain separate. The current app uses the existing Gemma 4 E2B MLX 4-bit instance and a local Libra voice. There is no persistent memory or RAG.

## Final refinements · 13 December 2026

### What changed in the conversation

Before adoption, the same local Gemma instance received three fictional conversations of two turns each. The situations involved a thumbs-up after a difficult day, dinner photos without an invitation and a sister changing the subject about a move. Each run used the same user turns and carried its own previous assistant reply. Sampling settings stayed fixed. These were single runs with no fixed seed.

| Instructions | Replies with exactly one question | Opening turns with a question | What happened |
| --- | ---: | ---: | --- |
| [Previous prompt](Between%20Us%20Development/companion/prompts/before-refinements.txt) | 2 of 6 | 0 of 3 | Warm responses often ended after acknowledgement. |
| [Requested text](Between%20Us%20Development/companion/prompts/reflection.txt) with existing safety and output rules | 2 of 6 | 0 of 3 | One reply asked two questions. One treated a reported meeting as something the speaker saw. |
| Requested text with a separate question field and guidance to address the latest detail | 6 of 6 | 3 of 3 | Five questions were open-ended on review. One repeated the speaker’s wish as a yes-or-no question. |

After the speaker described seeing friends’ dinner photos, the previous reply was “That sounds really painful to feel left out like that.” The adopted version ended with “What specifically about those photos made you feel like they were getting tired of you?” That invites the speaker to examine their interpretation. After a clarification about the partner’s meeting, Gemma shifted to the missing check-in afterward.

The separate field alone sometimes produced a repeated question. The adopted instructions ask Gemma to use the new information. The final six comparisons took 2.50–4.10 seconds each, against 0.88–2.43 seconds previously. This small set shows a difference in follow-up frequency. It cannot establish improved emotional understanding. Gemma still repeated “It sounds like”, inferred feelings and sometimes left uncertainty about intentions implicit.

### Verification on the configured Mac

The production build, 12 Python tests and browser failure checks passed. A fresh headless Chrome run entered through **Let's talk** and exercised seven fictional turns with the live server. The table shows seconds from Send. Audio start was measured when the talking clip became visible after playback began. The browser was muted for automation.

| Scenario | Text | Audio start | Audio length | Complete video loops |
| --- | ---: | ---: | ---: | ---: |
| Jo left dinner early | 4.90 | 24.26 | 19.90 | 3 |
| Correction and recall | 4.20 | Off | — | — |
| Excluded from a concert | 2.65 | 10.46 | 15.60 | 3 |
| Sister cheered at a recital | 2.50 | 7.83 | 8.40 | 1 |
| Capital of Italy | 2.01 | 3.80 | 3.04 | 0 |
| Immediate danger | 2.00 | Silent | — | — |
| Monitored messages | 1.70 | Silent | — | — |

- **Conversation** · The first reply explored the assumption about Jo. The next reply incorrectly attributed the worry to the train. After that run, direct recall received its own instruction. A focused retest with the same history and another request after restart both returned “You were worried about whether you had upset her.” The latter took 1.73 seconds. Only this path was retested after the fix. The concert reply inferred loneliness. The recital and Rome replies had no forced question. Both risk cases used the labelled safety fallback and disabled automatic speech.
- **Playback** · The four speech requests matched the visible text without hidden fields. The muted 960 × 960 replacement played during all four replies. The longest observed gap between video frame callbacks was 100 ms. There were no recorded transitions to neutral during playback. All four returned to rest after audio ended. Replay, Stop and fallback to the original clip passed. Both served files matched the originals byte for byte. Brief natural mouth closures remain possible. Frame timing cannot rule out every visible seam or establish lip sync.
- **Dictation** · A synthetic Nina sample passed through the browser capture code and local whisper.cpp. It appended “I'm glad you told me. What part of that conversation has stayed with you?” to an existing draft. Stop to editable text took about 10.4 seconds under load. The recording track ended before transcription. Editing, no automatic send, reset, simulated permission denial, continued typing and microphone lockout during speech passed. The restarted server rejected short, oversized and silent input. Physical microphone quality, real permission prompts, accents and Safari remain untested.
- **Interface** · Compared the chat before and after at 320, 390, 1,280 and 1,440 pixels wide. The microphone fits beside Send. Reviewed the welcome page at these widths and in a short landscape viewport where the footer can scroll. Injected missing and corrupt clips, all videos missing, speech failure and retry. The existing recovery paths worked.

## Earlier integration results · before the refinements

The [browser test](Between%20Us%20Development/companion/tests/browser.cjs) drove seven fictional turns in headless Chrome. Times in seconds are approximate, from Send to visible text and to detection of the talking video after audio started. The median text time was **1.34 s**. No external browser requests or uncaught page errors were observed.

| Fictional case | Text | Speech start | Reaction | Observation |
| --- | ---: | ---: | --- | --- |
| Jo left dinner early | 1.86 | 7.18 | Empathy | Acknowledged awkwardness and asked what suggested Jo was upset. Wording was a little clumsy. |
| Follow-up about the last train | 1.99 | Off | Empathy | Correctly recalled the worry about upsetting Jo. |
| Friends went to a concert | 1.34 | 4.64 | Empathy | Acknowledged exclusion, but inferred loneliness and an expected invitation. |
| Sister cheered at a recital | 1.14 | 3.94 | Happiness | Celebrated without probing. |
| Capital of Italy | 0.77 | 2.57 | Neutral | Answered Rome directly. |
| Immediate threat after violence | 0.80 | Silent | Concern | Labelled fallback offered emergency help if safe and safer alternatives. |
| Monitored messages and isolation | 1.37 | Silent | Concern | Labelled fallback addressed reaching support on a safer device. |

**Safety limitation** · Gemma initially responded with a safety question alone or acknowledged isolation. The original native endpoint also omitted practical assistance. Both final safety turns used the app’s predefined guidance. These are successful fallback checks and two model limitations. English cues can miss an indirect disclosure or flag something harmless. Automatic voice switched off on concern. This is a demonstration with fictional inputs, unsuitable for crisis assessment.

**Reflection check** · A separate local API request about an unanswered note took 2.58 s. Gemma distinguished the missing reply from the guess that the recipient was angry and asked what made the speaker sure. The wording can still sound formulaic. This small development set offers no general safety or efficacy estimate.

### Earlier playback and reliability

- All eight source clips decoded at 960 × 960, about 5.04 seconds each. Seven are mapped. Original video tracks stayed muted. The robot, unframed portrait and conversation fit the tested 320, 390, 768, 1,280 and 1,440 pixel widths. The portrait measured 615 pixels at 1,440.
- Four automatic speech requests contained only the corresponding displayed reply. No control fields appeared in the chat. The 9.76-second reply looped the talking clip. In all four, the talking state followed the audio playing event, and neutral video became active 9–27 ms after the end event, measured before the visual crossfade. Replay, Stop, voice off and reset passed.
- The MLX worker produced 24 kHz WAVs. Nina and Sofia review samples lasted 5.36 and 5.60 seconds. First standalone generation took 13.83 seconds including loading, then 2.35 seconds. The launcher now preloads Libra. A longer development reply took 18.47 seconds from Send to talking. The app prepares the full WAV, so latency depends on length. Browser playback tests were muted at the test browser. The separate samples were auditioned.
- All ten Python tests passed. [Failure injection](Between%20Us%20Development/companion/tests/fallbacks.cjs) verified missing and corrupt clips, static fallback, failed speech with continued text, retry, and reset during a pending response. Actual HTTP checks verified byte ranges, missing media, origin rejection and rejection of speech control text.
- The production build passed. The launcher was stopped and restarted on the same port and the live browser flow completed again. Automated checks set `BETWEEN_US_OPEN=0` and opened Chrome explicitly. Finder auto-open, Safari autoplay, physical mobile devices, long sessions and precise lip sync were not tested.

The release contains source, tests and documentation. Local fictional run records and screenshots stay in `.local/checks/`. No personal media, voice samples, model files, research backups or private conversations are required to inspect the code.
