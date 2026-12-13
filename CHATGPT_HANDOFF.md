# Between Us research handoff

## Current handoff · 13 December 2026

Use [Start Between Us.command](Start%20Between%20Us.command) at the root. The current app lives in [companion](Between%20Us%20Development/companion). [Setup and operation](README.md) and [measured results](DEVELOPMENT_REPORT.md) describe the tested configuration. Start the local LM Studio server on 1234 with `google/gemma-4-e2b` already loaded as MLX 4-bit. Keep the current model and settings.

**For a demonstration** · Try a fictional misunderstanding, add a correction and ask what you were worried about. Toggle voice before sending if privacy matters. Safety-related replies can disable automatic voice until it is enabled again. Listen to the local Nina and Sofia WAVs in `Voice samples/` when available. Nina is selected. Voice preference is still a human judgement.

**For development** · The server and frontend share `animations.json`. Rebuild with `pnpm build` after changing it or the React source and restart the launcher. The session history ends at the tab. Keep Memory Garden and RAG separate until retrieval and correction behaviour have been evaluated.

**Limits** · Review naturalness and safeguarding with independent human reviewers. A predefined safety response is labelled in the transcript. The browser checks use Chrome and fictional messages. They do not establish suitability for real crises or validate other browsers.
