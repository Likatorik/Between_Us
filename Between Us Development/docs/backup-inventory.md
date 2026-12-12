# Project inventory and recovery notes

The original folder contained 58 project files and four Finder metadata files, about 631 MiB in total. The [file manifest](original-files.tsv) records relative paths, byte sizes and SHA-256 fingerprints. These distinguish different versions even when their filenames or sizes match.

## Notebooks

| File | What it contains | What the saved copy establishes |
| --- | --- | --- |
| [RAG and memory notebook](../../between-us-experiment-3-rag-memory.ipynb) | 110 cells covering MiniLM and Chroma, multiple model trials, chat history, Gradio, memory management, a scripted demonstration and final export. | Best starting point for reconstructing the app. It has saved outputs for model loading, retrieval, chat and backup. Cells redefine functions and were run out of order. Some earlier cells contain errors. |
| [Chat interface v1](../../between-us-chat-interface-v1.ipynb) | Early Gradio interface, Llama adapter loading, avatar drawing and Kaggle image paths. | The saved execution stops at a Hugging Face login prompt that could not accept input. The later RAG notebook records interface work beyond this copy. |
| [Llama training notebook](../../between-us-kaggle-llama-3-2-1b-3b-conversation.ipynb) | Unsloth training template. The active model selection is Llama 3.2 **1B** Instruct. The example dataset is `mlabonne/FineTome-100k`. | Trainer setup stopped because the quantised model had no trainable adapter attached. This export does not establish the recipe that produced either saved Between Us adapter. The 3B reference is one of the template options. |
| [Qwen baseline](../../between-us-qwen-baseline-experiment.ipynb) | Qwen3-1.7B, five scenarios, a two-turn follow-up and a revised conversation prompt. | All seven cells have execution counts and outputs. This is the baseline experiment. |

Three `.xpynb` files are zero bytes. The chat interface and Llama training placeholders each have a readable `.ipynb` counterpart. The Qwen QLoRA training placeholder has no matching notebook in the inspected folder.

## Models and data

An adapter stores what fine-tuning changed. Its matching base model supplies the rest of the network. A tokenizer and chat template tell the model how to read and format a conversation. [PEFT checkpoint format](https://huggingface.co/docs/peft/developer_guides/checkpoint)

| Local evidence | Model or contents |
| --- | --- |
| `between_us_lora/` and `between_us_lora_v2/` | Two distinct rank-16 LoRA adapters for `unsloth/Llama-3.2-1B-Instruct-bnb-4bit`. Both weights files are 45,118,424 bytes and have different hashes. Each directory also has the adapter configuration, tokenizer files, chat template and model card. The RAG notebook identifies the hosted v2 adapter as `lika11999977/between-us-llama-3.2-1b-lora-v2`. |
| `between_us_qwen_qlora_v1_backup/` and its ZIP | A rank-16 adapter for `Qwen/Qwen3-1.7B` with a 69,782,384-byte weights file, configuration, tokenizer, template and model card. The six archived files match their extracted copies. |
| Other references in the RAG notebook | `sentence-transformers/all-MiniLM-L6-v2` for memory search, `Qwen/Qwen3.5-2B` and `khazarai/MentalChat-16K` for separate response trials. The saved Qwen3-1.7B adapter belongs to a different base from Qwen3.5-2B. |
| Llama data | `between_us_training_dataset.csv` has 60 examples. `between_us_eval_v2_review.csv` has 15 prompts, objectives and sensitivity flags. `between_us_comparison_v2.csv` has 15 complete baseline/tuned reply pairs. All prompts match the evaluation file, with zero exact training-prompt matches after normalising case and whitespace. Similar situations may still occur across the sets. |
| Llama results backup | The two CSVs under `between_us_v2_backup/` contain the same 15 baseline replies and 15 tuned replies as their respective columns in the combined comparison. |
| Qwen data | `between_us_qwen_120_editable_review.csv` has 120 rows across 40 threads. Its approval and suggested-edit fields are empty. `between_us_qwen_eval_comparison.csv` contains 20 complete original/tuned pairs. The final reviewed training split and generation settings cannot be reconstructed from these CSVs alone. |
| Numbers workbooks | `between_us_evaluation_dataset.numbers`, `between_us_comparison_v2_Llama.numbers`, `between_us_qwen_120_TRAINIG_TESTING_Qwen.numbers`, `between_us_qwen_eval_comparison.numbers`. All four packages passed an archive integrity check. Row counts above come from the CSVs. |

## Memory snapshots and restore order

| Snapshot | Contents |
| --- | --- |
| `between_us_memories.json` in the original root | Five records with an ID, text and empty metadata. |
| `between_us_project_backup/memories/between_us_memories.json` | Eight records with the same fields. The compact ZIP contains an identical copy. The final notebook backup output reports eight records. |

The five IDs in the smaller snapshot all occur in the larger one. Four have different text and one is identical. The larger snapshot also has three additional IDs. For a reconstruction of the **final exported demo**, start with a copy of the eight-record file and an empty database. Keep the five-record file as an earlier comparison point. Importing both sequentially could replace later wording.

The notebook names the database directory `./between_us_memory` and the collection `between_us_memories`. Neither export includes computed vectors, timestamps or a history of edits. To rebuild, use the same MiniLM encoder to embed the eight texts, keep the original IDs, and insert by ID so a second import updates the same records. Omit the optional metadata argument where all metadata objects are empty. Check the eight IDs and texts against the source after import and after a restart. This restore has yet to be run on the Mac.

## Images, recordings and documentation

- The compact project ZIP contains seven files. These are the eight-record JSON, `assets/robot.png`, four avatar PNGs named lavender, peach, pink and sage, and `README.txt`. Its integrity check passed and every file matched the extracted version.
- The root has two interface PNGs and three PNGs named `ChatGPT Image 11 Dec 2026…`. The one ending in `19_28_42.png`, the compact backup's robot, and the prototype folder's robot are byte-identical. The other two dated images have separate entries in the manifest.
- `Between Us - AI Prototype/` contains the robot and three demo recordings, `Demo_first_draft.mov`, `Demo_For_Federico.mov` and `FOR MIT- first draft recording .mov`. Their presence documents presentation assets. The inventory did not evaluate their content.
- `Documentation of my experiments.pdf` is a 25-page experiment report. It describes Llama and Qwen tuning, memory retrieval and use, and the MentalChat comparison. The compact archive has restore notes and each adapter has a README. Several sections of the model cards are templates.

## What a fresh restore still needs

| Priority | Gap in this folder | Recovery route |
| --- | --- | --- |
| First | Executable Qwen QLoRA training notebook and the successful custom Llama training runs, with exact datasets, splits, prompts, hyperparameters and seeds. | Export the successful Kaggle notebook versions and their input/output manifests when accessible. Preserve new exports alongside the original files. The existing adapter weights can still be used for inference with a compatible base. |
| First | A clean, repeatable app entry point and full pinned environment. The RAG notebook reuses live objects, hard-codes Kaggle paths, includes several Gradio launches with public sharing, and has a scripted reply switch. | Build a working copy with one setup, one retriever, one model loader and one local Gradio launch. Record versions from a known working run. Saved outputs give partial clues, including ChromaDB 1.5.9, Gradio 6.30.0 and bitsandbytes 0.50.2. Verify with a fresh kernel and fictional data. |
| For model inference | Full Llama and Qwen base weights, the MiniLM encoder, the alternate comparison models, and tested Mac-compatible model exports. Adapter configs leave the base revision unspecified. | Record exact repository revisions and access requirements. Select one base/adapter pair and agree on the download size before acquiring weights. The archive already includes tokenizer and adapter files. |
| For exact memory replay | The live Chroma index, embedding revision, and a tested snapshot restore. Current exports have no per-record timestamps. | Rebuild a fresh local index from a copy of the eight-record snapshot. Record the encoder revision, distance metric and collection settings. Verify edited and deleted records across a restart. |
| For character, video and voice work | Images and demo videos are present. No dedicated character-generation workflow, quantised Wan checkpoint, animation settings or voice pipeline was identifiable in this folder. | Keep the original assets and document the workflow for each future media experiment, including model, settings and input rights. |

The compact ZIP is a portable memory-and-art bundle. The broader folder also preserves code, adapter weights, datasets, results, the report and recordings. The inventory covers files on disk here. Kaggle versions, private model repositories and other backups were outside this inspection.
