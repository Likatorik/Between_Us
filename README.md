# Between Us

Between Us is a local research prototype for reflecting on relationships. Someone might leave a conversation wondering whether a friend was upset. The companion can help them notice what happened, what they felt and what they still do not know. The person keeps ownership of what it means and what to do next.

The research question is whether a conversational model can support that kind of reflection while still responding naturally to good news, everyday questions and corrections. A second question is how voice, timing and facial expressions affect that experience. The [development report](DEVELOPMENT_REPORT.md) records engineering checks with fictional examples. Whether people feel understood remains an open question.

## Open the configured Mac prototype

1. In LM Studio, start the local server on port 1234. Load the existing **Gemma 4 E2B Instruct MLX 4-bit** instance with identifier `google/gemma-4-e2b`. Keep its current configuration.
2. Double-click [Start Between Us.command](Start%20Between%20Us.command) at the project root. It opens [the local app](http://127.0.0.1:8766/). Leave the Terminal window open. Press Control-C there to stop.
3. Choose **Let's talk**. Type a message or select the lavender microphone to dictate in English. Select **Stop recording** when finished. Review and edit the draft before sending. Enter sends it and Shift-Enter adds a line.
4. **Voice on** enables automatic playback. **Stop speech** cancels preparation or playback. **Replay response** reads the latest reply on demand, even with automatic speech off. **New conversation** clears the tab’s conversation, draft and audio and keeps the chat open. Reloading returns to the welcome screen.

Automatic speech starts enabled. Turn it off before sharing sensitive details. A concern response switches it off until explicitly re-enabled. A browser may require a click on Replay to start audio. The separate older studio, if present in a research checkout, has its own launcher on port 8765.

## How it works

The [companion source](Between%20Us%20Development/companion) has three boundaries.

| Component | Responsibility |
| --- | --- |
| React 19, Tailwind CSS 4 and Vite | Render the conversation and fixed portrait, keep session turns in memory, and handle playback. DM Sans is bundled locally. |
| Python loopback server | Serve a built interface and allowlisted media, validate chat history, call LM Studio and run local speech in a separate process. |
| Independent animation controller | Convert conversation and audio events into named states. The video renderer can be replaced by a 3D renderer without changing model requests. |

### Language and safety

The app checks the local model identifier, MLX runtime and 4-bit quantisation before inference. The tested instance used 8,192 context tokens. The app does not load, unload or reconfigure models. It keeps the original temperature 0.3, top-p 0.9, 256 generated tokens, reasoning off and non-streaming requests with `store: false`.

[LM Studio structured output](https://lmstudio.ai/docs/developer/openai-compat/structured-output) provides a reply and a restricted reaction in one local `/v1/chat/completions` request. The [reflection prompt](Between%20Us%20Development/companion/prompts/reflection.txt) encourages Gemma to explore a specific uncertainty and build on the newest detail. The [previous prompt](Between%20Us%20Development/companion/prompts/before-refinements.txt) is saved for comparison.

Gemma can put a follow-up in a separate field or leave it empty. The server checks the wording and avoids appending a second question. Recognised safety and direct recall requests use separate instructions without that field. Only validated conversational words enter the transcript and speech request. Recent history includes up to six prior exchanges, dropping older pairs above a 6,400-byte content budget. Refreshing clears the session. No memory store or retrieval service is connected.

The [safety rules](Between%20Us%20Development/companion/safety.py) add focused instructions for some English disclosures. When the model misses essential support or cannot respond in those cases, the app can show predefined **Safety guidance**. This design draws on [NHS domestic abuse guidance](https://www.nhs.uk/live-well/getting-help-for-domestic-violence/). It can miss danger or misread a situation. This prototype cannot assess risk, provide professional care or summon help. In immediate danger, contact local emergency services if safe to do so.

### Local voice

[Libra TTS](https://huggingface.co/Ekam/Libra-TTS) runs on Apple Silicon through MLX. [VoXtream3](https://huggingface.co/herimor/voxtream3) also documents a CPU path using a voice prompt. Libra provided built-in voices and an Apple-native backend, so only Libra was installed. The selected voice is Nina with the warm style and seed 0. The worker prepares a 24 kHz PCM WAV from the actual reply. The browser holds the latest recording for replay. No system voice or remote speech provider is used. Text remains available if audio fails.

### Optional microphone

Dictation starts only on a click. Allow microphone access for this local page when prompted. A recording indicator replaces the privacy line. Stop manually or let recording finish after 30 seconds. Switching away from the tab or starting a new conversation cancels dictation. The microphone is disabled while a reply or its audio is being prepared and during playback. Typing remains available if access is denied or recognition fails.

The browser sends one in-memory mono recording to the loopback server. [pywhispercpp](https://github.com/absadiki/pywhispercpp) runs an English [whisper.cpp model](https://huggingface.co/ggerganov/whisper.cpp/tree/main) on the CPU in a short-lived process. The app writes no microphone recordings to disk. Recognised text joins the editable draft, up to 2,000 characters total. Nothing goes to Gemma until you send the message.

### Expression and playback

[animations.json](Between%20Us%20Development/companion/animations.json) maps states to original, individually replaceable MP4s. The server supports byte ranges. The renderer preloads muted, inline videos, keeps the previous frame until the next clip starts, and respects reduced motion.

| State | Local file | Trigger |
| --- | --- | --- |
| Rest | `neutral.mp4`, then `idle.mp4` | Initial view, audio end, interruption or error |
| Listening → thinking | `listening.mp4`, `thinking.mp4` | Send, then a longer wait |
| Empathy or concern | `empathy.mp4` | Brief reaction, shared because there is no separate concern clip |
| Happiness | `smiling.mp4` | Clearly positive news |
| Talking | `talking_v2.mp4`, then `speaking.mp4` | Audio `playing`, looped until playback stops |

A missing clip falls back to rest, then the static portrait. The supplied `happy.mp4` remains an unused alternative. The clips convey timing and expression. Mouth movements are prerecorded and do not follow individual phonemes.

## Set up another Mac

Tested on an Apple M2 Mac with 16 GB of unified memory, Python 3.13, Node 24 and pnpm 11. Use a standard Apple Silicon Node distribution for native build dependencies. The initial installation needs internet access to fetch packages and Libra files. Chat, voice and animation then run locally.

From the repository root, build the interface once and after frontend or animation metadata changes.

```sh
cd "Between Us Development/companion"
pnpm install --frozen-lockfile
pnpm build
cd ../..
```

For optional voice, create an isolated environment. The setup downloads the pinned model and codec, tokenizer, frontend data and licence into the ignored `.local/` directory. The default launcher detects this environment.

```sh
python3.13 -m venv .local/voice
.local/voice/bin/python -m pip install -r "Between Us Development/companion/voice-requirements.txt"
.local/voice/bin/python "Between Us Development/companion/setup_voice.py"
```

For optional English dictation, use the same environment after the voice setup above. The setup verifies the checksum of the roughly 60 MB quantised model in `.local/dictation/`. The configured development Mac already has these files.

```sh
.local/voice/bin/python -m pip install --only-binary=:all: -r "Between Us Development/companion/dictation-requirements.txt"
.local/voice/bin/python "Between Us Development/companion/setup_dictation.py"
```

Place approved media at these local paths. The code-only distribution deliberately omits private artwork, recordings, model weights, backups and research data. Chat works without artwork.

- Place the MP4s from the table at the repository root. The original set is square with a white background.
- Put the robot logo at `between_us_project_backup/assets/robot.png`.
- The fallback uses the left half of a side-by-side portrait sheet at `ChatGPT Image 11 Dec 2026, 19_28_19.png`.

With the matching Gemma instance loaded in LM Studio, launch from the root.

```sh
./"Start Between Us.command"
```

To generate two short review WAVs locally, run `.local/voice/bin/python "Between Us Development/companion/speech.py"`. This writes Nina and Sofia samples to `Voice samples/`. The running app never writes chat audio there.

## Tests and privacy

From `Between Us Development/companion`, run `python3 -m unittest discover -s tests -v`. With Chrome and Playwright available, the built app running and local assets in place, run `node tests/browser.cjs` for the fictional live scenarios and `node tests/fallbacks.cjs` for injected failures. With dictation installed and the Nina sample generated, run `node tests/dictation.cjs` to supply a synthetic microphone stream and test the talking backup. The browser checks write local evidence under `.local/checks/refinements/`. Set `BETWEEN_US_PORT` for both launcher and tests to use a different local port.

The app listens on IPv4 loopback and uses no cloud inference, external fonts or analytics. Its server disables request logging and returns no-store headers. It does not control browser history, operating system diagnostics or LM Studio’s own logs. Use fictional material for demonstrations. The app is intended for one local user.

## Earlier work and next questions

Earlier notebooks explored supervised fine-tuning (SFT), LoRA adapters on Llama 3.2 1B, and QLoRA work on Qwen3-1.7B. The saved comparisons show that learning a reflective response pattern can lead to unnecessary analysis. The complete successful training procedures were not all recovered. These adapters are separate from the current Gemma prototype.

A previous Gradio experiment used Sentence Transformers with MiniLM and ChromaDB for retrieval-augmented generation (RAG). People could inspect and edit saved notes. In one recorded trial, the system retrieved a corrected plan and the model still repeated the outdated version. Retrieval quality and faithful use of evidence need separate evaluation.

Future work includes independent reviews of conversational quality and safeguarding, comparing silent and spoken interactions, testing a more expressive renderer, and exploring an explicitly opt-in Memory Garden with correction, deletion and retrieval checks. None of the earlier personal memories are loaded by this app.
