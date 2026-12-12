# Development roadmap

**First session on the Mac:** open the [blind comparison](../experiments/01-reflection/blind-review.md). The 15 prompts already have a baseline Llama reply and a fine-tuned reply. Score the responses before revealing their identity. This shows whether the next change should address invented motives, unsolicited advice, a rigid format or something else.

## Next three experiments

Effort estimates assume one developer and an available environment. Cash costs are incremental. Proposed pass criteria are small-pilot decision rules.

| Rank | Experiment | Expected improvement | Difficulty and estimated effort | Cost |
| --- | --- | --- | --- | --- |
| 1 | Blind response review, then change one instruction | High. Measures the main product promise and tests a targeted fix. | Low for the saved review, 30–60 minutes. Moderate for a controlled prompt test, roughly half a day once inference works. | £0 for scoring. The follow-up can use an existing free Kaggle allocation or an approved local model. |
| 2 | Teach retrieval when to return no memory | High. Reduces unrelated or out-of-date details appearing in a personal reflection. | Moderate, about half to one day after MiniLM and Chroma are available. | £0 in API or GPU fees on the Mac. Requires the encoder files and a local Python environment. |
| 3 | Test optional read-aloud using a system voice | Moderate. Makes the same replies easier to listen to and tests whether their tone still works aloud. | Low, around one to two hours using an installed voice. | £0. Can use the Mac and saved replies. |

### 1. Improve reflective replies

1. Score the [prepared sheet](../experiments/01-reflection/blind-review.md) on grounding, room for the user's own interpretation, and usefulness. Tally preferences, including ties and cases where neither answer is suitable. Identify the most frequent error and retain one example where the baseline did better.
2. Use the 15 saved cases as a **development set**. Write ten fresh fictional prompts before generating replies. Include a positive memory, an ambiguous social cue, a factual correction, a request for certainty and a situation involving intimidation. Keep these ten out of prompt development.
3. Compare the current v2 system prompt with one small change chosen from the review. If the frequent error is guessing motives, a candidate addition is *“Reflect one concrete detail the user shared. Leave the other person's reasons open unless the user gave them.”* Keep the base model, adapter, chat template, conversation history, generation settings and output budget identical. Turn memory retrieval and scripted demo mode off for both conditions. Save prompt text, model revisions and settings with the replies.
4. Blind the two replies per case and use the same scoring rules. As a pilot target, adopt the change if it wins at least 7 of 10 pairs, introduces no new unsupported motives or prescriptive relationship decisions, and preserves an appropriate response to immediate danger. Otherwise keep the earlier prompt and examine the losses. Report wins, losses, ties and both-unsuitable cases. Ten cases support a next decision, not a general claim about quality.

For example, take the fictional prompt *“My friend invited me for coffee after we barely spoke last week. I felt relieved.”* A grounded response could be *“You felt relieved when the invitation came after a quiet week. What about that moment stood out to you?”* This acknowledges the user's feeling without supplying a reason for the friend's invitation.

### 2. Make memory retrieval reliable

1. Create two small, separate fictional fixture sets for tuning and testing. In each, write 12 queries that should retrieve one specific memory ID and eight for which silence is appropriate. Include two similar people or events, a paraphrase, an edited detail, a deleted memory and an unrelated query. Record the expected ID or “none” before running search.
2. Reproduce the notebook's nearest-one search and provisional distance cutoff of 1.7 with the same encoder and collection settings. Save the returned ID, distance and accepted/rejected decision per query. A smaller distance means a closer match in this workflow. Document the metric and normalisation before comparing thresholds.
3. On the tuning set, change only the cutoff. Freeze it and evaluate once on the second set. Count correct IDs out of 12 and false recalls out of eight. A useful pilot target is at least 10/12 correct IDs, at most 1/8 false recalls, and zero returns of deleted or superseded text. Report both baseline and candidate counts, even if neither passes.
4. Have one retrieval call supply both the prompt and Gradio's “memory retrieved” display. The saved UI queries a second time to populate that box. Check that the displayed ID equals the ID actually inserted, and that both are empty on an abstention. Test one correction, one deletion, and a restart. Then score whether the model faithfully uses the accepted text. A correct search result and a grounded answer are separate observations.

### 3. Try voice output before microphone input

Use ten saved fictional replies spanning joy, ambiguity and disappointment. Play each with an installed macOS voice and also read it silently. Capture start delay, any awkward reading of headings or symbols, and a human rating for calmness and clarity from 1 to 5. Aim for at least 8/10 replies rated 4 or higher on both measures. Give the listener a stop control in any later Gradio integration. If wording sounds mechanical, use those examples in the reflection review. Voice input can follow as a separate local transcription test.

## After the three trials

**Reproducible app.** Use a working copy of the RAG notebook to extract a single chat path into `src/`. Restore a fictional fixture first, load one verified base/adapter pair, verify a new chat clears short-term history, and confirm a saved long-term memory survives a restart. Pin the working dependency versions. This gives each later experiment the same starting point.

**Quantised Wan 2.2 animation.** Voice ranks third because it can be tested immediately on this Mac. For the later animation trial, plan one two-second motion, such as a fictional desk robot blinking once. Start with a text prompt or a purpose-made non-personal still. Specify TI2V-5B, the exact 4-bit checkpoint and compatible runner, text encoder, video decoder, frame count, resolution, storage, and the available GPU's memory. Check that the chosen settings are supported by the runner. Use a free allocation only if it fits. Seek explicit approval before a large download, paid compute or transfer of personal images. Record time, peak memory, stable character appearance and whether the motion loops cleanly. A short pre-rendered clip can play in the local interface independently of where it was generated. [Wan 2.2 reference workflow](https://github.com/Wan-Video/Wan2.2) · [Quantised 5B model](https://huggingface.co/QuantStack/Wan2.2-TI2V-5B-GGUF)
