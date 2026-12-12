# Between Us experiment log

Status at 11 December 2026. “Completed” here means there is a saved output, a resulting artifact or an account in the experiment report. The evidence column identifies which. No training or inference was repeated during this inventory.

## Completed experiments

| Experiment | Evidence available in the backup | Result or remaining question |
| --- | --- | --- |
| Llama 3.2 1B supervised fine-tuning | Experiment report, section 1. Two distinct local LoRA weight files, a 60-example training CSV, 15 saved baseline/tuned pairs and a successful v2 adapter load in the RAG notebook. | The trained artifacts and replies survive. A successful custom training notebook and the exact recipe for each version are still needed to repeat training. The combined CSV contains replies but no blind preference scores. |
| Qwen3-1.7B baseline | Seven executed cells in the Qwen baseline notebook, including five scenarios, a two-turn conversation and a changed prompt. | There is direct evidence of baseline text generation and a follow-up test. This provides a separate starting point from the Llama data. |
| Qwen3-1.7B fine-tuning | Experiment report, section 2, local Qwen adapter, 120-row review CSV and 20 original/tuned evaluation pairs. | The report records an example where the tuned reply manufactured an unhelpful uncertainty around a positive memory (p. 10). The exact training split and run cannot be reconstructed from the zero-byte training notebook. |
| MiniLM + Chroma memory retrieval with Llama | RAG notebook, saved load/retrieval outputs and report pp. 12–16. Memory-on/off comparisons and a more explicit memory prompt were explored. | The report describes controlled examples where retrieval found the relevant material and the answer made little use of it. There is no scored held-out retrieval benchmark in the supplied files. |
| Qwen3.5-2B with and without retrieval | Later executed model load and chat cells in the RAG notebook, report pp. 17–19. | The report describes a case where retrieved context helped the model recognise exclusion, while the reply still inferred feelings or motives the user had not supplied. This result is specific to the examples reviewed. |
| MentalChat-16K comparison | Executed model-load and prompt-test cells in the RAG notebook, report pp. 20–21. | The author's review found that specialised training still allowed speculation on the test examples. No broad model ranking follows from these trials. |
| Gradio chat, saved memory management and export | The later RAG notebook records UI launches, conversation history handling, save/view/edit/delete code, a memory display and an eight-record export. The ZIP matches the extracted files. | A working session is documented. The separate v1 UI export stops at login. The final notebook includes a scripted response for one exact prompt and cells that toggle it. Exclude that path from any model evaluation. A fresh-environment restore remains open. |
| Expressive characters and prototype presentation | User-reported exploration, robot and avatar PNGs, two interface images, three dated image assets and three demo recordings. | Visual assets are archived. The files inventoried do not establish the generation workflow, a quantised Wan run, or a voice experiment. |

The [inventory](../docs/backup-inventory.md) names the source files and distinguishes the two saved Qwen model families. The [runtime assessment](../docs/mac-and-runtime.md) covers the Mac and Kaggle setup.

## Proposed experiments

| Priority | Question | Status | Evidence to save |
| --- | --- | --- | --- |
| 1 | Does a targeted prompt change improve reflective replies with the same Llama v2 adapter? | Proposed. The [blinded historical review](01-reflection/blind-review.md) is ready to score. | Historical preferences and error counts, then the two prompt versions, ten fresh paired outputs, settings, blind scores and examples of regressions. |
| 2 | Can the retriever reject unrelated memories and retain the right edited details? | Proposed. | Labelled fictional fixtures, IDs, distances, thresholds, baseline/candidate counts, restart checks and exact IDs inserted into prompts and shown in the UI. |
| 3 | Does reading replies aloud improve their clarity and tone? | Proposed. | System voice, ten case IDs, delay, calmness and clarity scores, and awkward wording. |
| Later | Can a quantised Wan 2.2 TI2V-5B workflow produce a stable short character loop within an agreed budget? | Proposed. | Non-personal input or text prompt, configuration, compute and storage budget, render time, peak memory and observed motion defects. |
| Later | Can local speech-to-text preserve meaning and names in a short spoken reflection? | Proposed. | Fictional reference transcripts, transcriptions, timing and meaning-changing errors. |

The historical report also suggests a hosted model comparison. There is no corresponding completed run identified here. The next three experiments have local or free-compute routes.

## Record a new result

Copy this table below a new dated heading when a run begins. The [roadmap](../docs/roadmap.md) gives the controls and proposed decision criteria.

| Field | Entry |
| --- | --- |
| Date, experiment and status | |
| Question and single change being tested | |
| Baseline and candidate versions, model revision, prompt, settings and seed | |
| Input set, memory snapshot, machine and package versions | |
| Success criteria set before the run | |
| Results with denominators, failures, timing and cash cost | |
| Links to inputs and outputs | |
| Decision and next action | |
