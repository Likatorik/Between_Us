# Between Us project status

## Current prototype · 13 December 2026

**Final refinements** · The lavender robot welcome screen opens the existing conversation through **Let's talk**. The chat layout and Nina voice are preserved. The microphone adds editable English text on demand. It stops after 30 seconds at most and stays disabled during speech. The primary talking clip is now `talking_v2.mp4`, backed by the unmodified `speaking.mp4`.

**Conversation** · The requested reflection prompt and a separate question field produced one question in six of six fictional relationship turns, up from two of six. One was closed and several openings sounded similar. Explicit recall now gets a direct answer. Both fictional danger checks depended on predefined support. The [latest results](DEVELOPMENT_REPORT.md) distinguish observed playback and synthetic dictation from physical microphone testing, which is still outstanding.

The [root launcher](Start%20Between%20Us.command) opens the [multimodal app](http://127.0.0.1:8766/). Use the existing Gemma 4 E2B Instruct MLX 4-bit instance in LM Studio on port 1234. The local React and Tailwind build supports session conversation, Libra MLX speech and separate muted clips for the companion. The previous studio remains available separately.

**Verified on the development Mac** · The [development report](DEVELOPMENT_REPORT.md) covers live fictional conversations, playback events, safety fallbacks, browser layouts, error handling and restart. The [README](README.md) explains setup and the required local assets. The app does not load historical adapters, RAG or memory exports.

**Open for review** · Evaluate whether the reflective questions are helpful, whether the voice and movement feel natural, and whether appropriate support is offered after a disclosure. Safety guidance is an English-language prototype with limited pattern coverage. Keep demonstrations fictional.
