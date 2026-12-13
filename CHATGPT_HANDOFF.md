# Between Us research handoff

## Current handoff · 13 December 2026

Choose **Let's talk** on the robot welcome screen. To dictate, click the microphone, grant access, speak in English and stop. Edit before sending. The recorder stops at 30 seconds and never sends a chat message automatically. If a launcher from before these changes is still running, finish that session and stop it with Control-C before launching the updated version on the same port. Reloading a page alone does not replace the Python process.

The [prompts folder](Between%20Us%20Development/companion/prompts) preserves the previous system text and the adopted revision. `conversation.py` adds separate instructions for a first turn, new details, direct recall and safety. See the [comparison](DEVELOPMENT_REPORT.md) before changing these. Leave Nina and the inference parameters intact. Keep both `talking_v2.mp4` and its backup `speaking.mp4` in the project root. The optional microphone uses a CPU decoder and an ignored model under `.local/dictation/`. Test it with the physical microphone before a live demonstration.

Use [Start Between Us.command](Start%20Between%20Us.command) at the root. The current app lives in [companion](Between%20Us%20Development/companion). [Setup and operation](README.md) and [measured results](DEVELOPMENT_REPORT.md) describe the tested configuration. Start the local LM Studio server on 1234 with `google/gemma-4-e2b` already loaded as MLX 4-bit. Keep the current model and settings.

**For a demonstration** · Try a fictional misunderstanding, add a correction and ask what you were worried about. Toggle voice before sending if privacy matters. Safety-related replies can disable automatic voice until it is enabled again. Listen to the local Nina and Sofia WAVs in `Voice samples/` when available. Nina is selected. Voice preference is still a human judgement.

**For development** · The server and frontend share `animations.json`. Rebuild with `pnpm build` after changing it or the React source and restart the launcher. The session history ends at the tab. Keep Memory Garden and RAG separate until retrieval and correction behaviour have been evaluated.

**Limits** · Review naturalness and safeguarding with independent human reviewers. A predefined safety response is labelled in the transcript. The browser checks use Chrome and fictional messages. They do not establish suitability for real crises or validate other browsers.
