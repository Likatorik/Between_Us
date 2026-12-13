# Between Us experiment log

## Reflective follow-ups and playback · 13 December 2026

Saved the prior system instructions before comparing the requested text on three fictional two-turn conversations. Changing the text alone left the opening turns without a question. Giving Gemma a separate field increased question frequency. Directing follow-ups toward the newest detail helped with a correction about a meeting. Kept those changes and added an exception for direct recall after a failed browser case. A focused retest correctly recalled the earlier worry. See the [comparison, limitations and timings](DEVELOPMENT_REPORT.md).

Kept Gemma and Libra Nina unchanged. During a 19.90-second reply the replacement talking clip looped three times without a transition to rest. Removing it in the test browser activated the original speaking clip. A synthetic Nina utterance passed through the optional local whisper.cpp decoder into an editable draft. The test used no physical microphone. The welcome screen and chat were checked at desktop and phone widths.

## Gemma, Libra and prerecorded expression · 13 December 2026

**Question** · Can the existing Gemma instance hold a short conversation while a local voice and character respond to what was said?

**Method** · Keep Gemma 4 E2B Instruct MLX 4-bit and the original sampling limits. Use LM Studio JSON schema output, session-only turns, Libra on MLX and the unmodified 960 × 960 videos. Drive the production build in Chrome with fictional prompts. Compare the rendered text with the speech payload and check video changes against actual playback events. See [method, timings and limitations](DEVELOPMENT_REPORT.md).

**Findings** · Early replies sometimes stopped at paraphrasing. A correction once prompted an invented worry. Narrower instructions now ask for direct recall, and selected uncertainty cues request a separate question from Gemma. A direct test about an unanswered note distinguished a possible interpretation from the event. The first danger and monitoring replies omitted practical help. The original native endpoint also produced acknowledgement alone in a diagnostic check. Added local, labelled support where a recognised risk lacks essential help. No model changes or fine-tuning.

**Execution notes** · The first download transport stalled. Standard HTTPS completed the pinned Libra files and both weight digests matched. Two preliminary browser assertions missed the end of audio because the source was released and pause can precede ended. The harness now records events directly. An initial narrow-screen check left the latest message partly scrolled out after resizing. The transcript now follows the latest reply as it resizes.

**Interpretation** · The integration is demonstrable. Performance varies with reply length. The sample is small and the judgement of voice, conversational value and safety remains open. The next research step is human review on fresh fictional cases.
