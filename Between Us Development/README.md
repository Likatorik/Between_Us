# Between Us development workspace

Between Us helps a person reflect on their own experiences. A good reply stays close to what they shared, leaves other people's intentions open, and gives them room to decide what matters.

**Start with the [blind review of 15 saved Llama reply pairs](experiments/01-reflection/blind-review.md).** It opens as a document. Read each pair, record which reply better supports reflection, then reveal which model wrote it. You can do this on the Mac with the models switched off.

| Document | What you can use it for |
| --- | --- |
| [Project inventory and backup gaps](docs/backup-inventory.md) | Find a notebook, adapter, dataset or asset and see what would be needed to restore the prototype. |
| [Mac and runtime options](docs/mac-and-runtime.md) | Decide where to run the interface, memory search, model, voice and animation. |
| [Development roadmap](docs/roadmap.md) | Run the next three experiments in order, with costs and decision criteria. |
| [Experiment log](experiments/log.md) | See which runs already have evidence and record new results. |
| [Original file manifest](docs/original-files.tsv) | Look up every original path, file size and SHA-256 fingerprint. |

## Where future work belongs

| Directory | Intended contents |
| --- | --- |
| `src/` and `notebooks/` | App code and working copies of notebooks when development resumes. |
| `data/fixtures/` and `data/local/` | Fictional test cases in the first directory. Local memory exports and rebuilt databases in the second. |
| `models/` | Approved local model files and a record of their versions. |
| `assets/images/`, `assets/animation/`, `assets/audio/` | Assets made for new experiments. |
| `experiments/01-reflection/`, `02-retrieval/`, `03-voice/` | Inputs, scores and observations from each planned trial. |
| `docs/` | The inventory, machine assessment and roadmap. |

The original materials live one directory above this workspace. Paths in the inventory refer to that original folder. New working directories start empty except where a document is linked above. The inventory was taken on 11 December 2026.
