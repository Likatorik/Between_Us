# What can run on this Mac

The Mac can handle the interface, a small local memory database, response scoring and voice playback. Running the fine-tuned chat model here is also a realistic target once the matching weights and an Apple-compatible loader are available. The saved Kaggle notebook needs adaptation before a local launch.

## Measured on 11 December 2026

| Resource | Observation | Practical meaning |
| --- | --- | --- |
| Processor | MacBook Air, Apple M2, eight CPU cores, four performance and four efficiency | Suitable for Python development, a single-user UI, small database operations and CPU embedding inference. |
| GPU | Built-in eight-core Apple M2 GPU with Metal support | Apple-compatible software can accelerate generation. The saved NVIDIA CUDA path needs a different runtime on this machine. |
| Memory | 16 GB unified memory shared by macOS, CPU and GPU | `memory_pressure -Q` reported 55% system-wide free by its pressure measure. In a nearby snapshot `vm_stat` showed about 133 MiB of immediately free pages. macOS can reclaim cached pages. Neither value is a fixed model allowance. |
| Storage | The Data volume reported 228 GiB total and 51 GiB available | Enough space for the current 631 MiB project and small experiments. Account for model caches, temporary conversion copies and video assets before choosing a download. |
| Environment | macOS 26.7.3, ARM64. The default Python 3.13 interpreter did not expose Gradio, ChromaDB, Sentence Transformers, PyTorch, Transformers, PEFT, bitsandbytes, Unsloth or MLX LM. The macOS `say` utility is present. | A dedicated Python environment would be needed for a local app. Other Python environments could exist. No model or GPU speed test was run. |

Measurements came from `system_profiler`, `sw_vers`, `df -h .`, `vm_stat`, `memory_pressure -Q` and local package discovery. Storage and available memory change as apps run.

## Workload choices

| Workload | Best starting location | What is needed |
| --- | --- | --- |
| Saved-response review and dataset work | Mac now | Existing CSVs, Numbers workbooks and the prepared review sheet. No inference involved. |
| Gradio, avatar display and memory editor | Mac after installing dependencies | Use project-relative paths for the robot and avatars, bind to loopback and set `share=False`. Start with a fixed fictional reply to test the interface independently of the model. |
| MiniLM embeddings and Chroma retrieval | Mac after obtaining the encoder | MiniLM converts short texts to numerical vectors for similarity search. Run it on CPU first. Point Chroma's persistent client at a fresh local directory. A chat model is unnecessary for testing search. [Sentence Transformers runtimes](https://www.sbert.net/docs/sentence_transformer/usage/efficiency.html) · [Chroma local client](https://cookbook.chromadb.dev/core/clients/) |
| Llama 3.2 1B and Qwen3-1.7B inference | Mac feasible after a compatibility step, or Kaggle with the original loader | Use one model at a time and a short conversation initially. Validate a compatible base and adapter together. One route is loading the correct unquantised base plus PEFT adapter in a compatible environment, merging, then converting a copy for an Apple runtime. Check tokenizer, chat template and a fixed prompt against Kaggle. An arbitrary quantised download can lose the Between Us behaviour if the adapter is omitted. [MLX LM](https://github.com/ml-explore/mlx-lm) · [PEFT checkpoint format](https://huggingface.co/docs/peft/developer_guides/checkpoint) |
| Supervised tuning with LoRA / QLoRA | Kaggle for reproducing the NVIDIA experiments | The saved workflows use Unsloth, bitsandbytes and CUDA. A small Apple-native LoRA trial is possible through MLX with a separate setup. Start that port only after establishing a response-quality baseline. [MLX LM training support](https://github.com/ml-explore/mlx-lm) |
| Voice output and input | Mac | Start with a downloaded macOS system voice and `say` to play saved text. Later, local transcription using whisper.cpp and a small compatible speech model is feasible. Record transcription quality and delay separately from the language model. [whisper.cpp on Apple silicon](https://github.com/ggml-org/whisper.cpp) |
| Quantised Wan 2.2 animation | Plan locally. For a first generation, favour a compatible GPU environment with verified memory and available quota. | Choose the specific **TI2V-5B** model for a short text-to-video or image-to-video trial. The developers place their standard offloaded single-GPU 720p recipe at **24 GB of GPU memory**. A community 4-bit GGUF generator is about 3.4 GB on disk. The encoder, video decoder, working buffers and frames also consume memory. A 16 GB M2 run is unverified and a Kaggle GPU allocation can also be too small. [Official Wan 2.2 recipes](https://github.com/Wan-Video/Wan2.2) · [QuantStack 5B conversion](https://huggingface.co/QuantStack/Wan2.2-TI2V-5B-GGUF) |

Remote inference is optional for the chat architecture. Keeping local memory while calling a hosted model would send any memory included in its prompt to that service. For the proposed work, use saved replies or fictional inputs. A local-only Gradio launch also avoids the public share link used in the demo notebook.
