# Open-weight VLMs as (a) a zero-shot "second opinion" classifier and (b) an auto-labelling assistant for Adani waste photos

Scope note: research date 3 Dec 2026. The session used 16 tool calls. Sources fetched or searched in this session are marked as such. Some licence and release facts come from Hugging Face (HF) model cards I know but did **not re-open in this session**. These carry the tag **[card, not re-fetched]**, and the report writer should spot-check them before quoting them as final. Numbers marked **ESTIMATE** are my reasoning, not measurements.

Deployment context (from the brief): one category per photo from 34 fixed codes, with operator confirmation. The server has a 28-core CPU, no GPU, a 6 s backend timeout and a current latency of about 240 ms with CircularNet/RF-DETR. CircularNet does not cover 14 categories: inerts/RDF/mixed, floor sweepings, COVID/PPE, food, horticulture, other wet, sanitary pads/diapers, other sanitary, paint drums, pesticide/chemical cans, expired medicines, broken mercury thermometers, needles/syringes, other special-care.

---

## 1. Candidates, and which are best value for this task

### Takeaway
The strongest value options are **Qwen3-VL (2B/4B/8B, Apache-2.0, released Oct 2025)** and the newer **Qwen3.5 small models (0.8B/2B/4B/9B, Apache-2.0, released Feb–Mar 2026)** for classification and grounding. **Gemma 4 (E2B/E4B/12B/26B-A4B/31B, reportedly Apache-2.0, Apr 2026)** is a second family worth benchmarking. **Florence-2 (MIT)** or **Molmo (Apache-2.0)** can supply cheap boxes or points. **InternVL3/3.5** is a strong Apache/MIT alternative, but its licence must be checked per size because of the LLM backbone it inherits. Exclude **Aya Vision** (non-commercial). Treat **Qwen2.5-VL-3B** (research-only) and **MiniCPM-V 4.5** (registration plus caps) as unsuitable or encumbered.

### Cited Findings
**2026 generation (newer than most of the brief's list)**
- Qwen3.5 was released Feb 2026 under Apache-2.0. Sizes per one listing: 0.8B, 2B, 4B, 9B, 27B dense; 35B-A3B, 122B-A10B, 397B-A17B MoE. Every size from 0.8B upward accepts images and video. — [Qwen Wikipedia / search summary](https://en.wikipedia.org/wiki/Qwen); [Best Local Vision Models 2026 (blog)](https://vdf.ai/blog/best-local-vision-models/)
- The four small dense Qwen3.5 models (0.8B, 2B, 4B, 9B) completed the family on 2 Mar 2026 and target on-device and edge use. The official HF cards for Qwen3.5-2B and -9B list `apache-2.0` and the `image-text-to-text` pipeline tag. The 9B card describes it as a "Causal Language Model with Vision Encoder". — [HF Qwen/Qwen3.5-2B](https://huggingface.co/Qwen/Qwen3.5-2B); [HF Qwen/Qwen3.5-9B](https://huggingface.co/Qwen/Qwen3.5-9B); [NYU Shanghai RITS summary](https://rits.shanghai.nyu.edu/ai/qwen-3-5-small-models-9b-parameters-that-beat-120b/)
- Secondary (unverified) claim: Qwen3.5-9B scores MMMU-Pro 70.1 and Qwen3.5-4B scores 66.3. — [VentureBeat](https://venturebeat.com/technology/alibabas-small-open-source-qwen3-5-9b-beats-openais-gpt-oss-120b-and-can-run)
- Gemma 4 was released 2 Apr 2026 according to Wikipedia; a blog gives 31 Mar 2026. Sizes are E2B, E4B, 26B-A4B and 31B, plus a 12B added 3 Jun 2026. Licence is **Apache-2.0**, a change from the Gemma 3 "Gemma Terms of Use". The technical report describes 2.3B–31B. — [Gemma Wikipedia](https://en.wikipedia.org/wiki/Gemma_(language_model)); [Gemma 4 Technical Report arXiv 2607.02770](https://arxiv.org/html/2607.02770); [codersera comparison blog](https://codersera.com/blog/gemma-4-vs-qwen-3-5-comparison-2026/)
- A curated "commercially exploitable licences" list also includes: Ministral 3B/8B/14B (vision, Apache-2.0); Phi-4-multimodal 5.6B (MIT); MiniCPM-V 4.6 1.2B (Apache-2.0, added Jun 2026); InternVL3 1B–78B (Apache-2.0); Nemotron 3 Nano Omni 30B-A3B (NVIDIA "Nemotron OML", commercial yes); LFM2.5-VL-450M (LFM Open v1.0, commercial only under US$10M revenue); and Mistral Medium 3.5 with Pixtral vision ("modified MIT" with a revenue cap). — [xigh/open-weight-models (GitHub)](https://github.com/xigh/open-weight-models). **Caution:** the same list also contains entries I could not verify anywhere else ("Qwen3.8-27B", "Muse-Glimmer-30B (Meta)"), so treat it as a pointer only.

**2025 generation (the brief's list)**
- Qwen3-VL-8B-Instruct: Apache-2.0; 256K native context, expandable to 1M; offers "stronger 2D grounding" and "3D grounding". Comes in dense and MoE variants "from edge to cloud". Over 100 community quantisations work with llama.cpp, Ollama and LM Studio. — [HF Qwen/Qwen3-VL-8B-Instruct](https://huggingface.co/Qwen/Qwen3-VL-8B-Instruct) (fetched)
- Qwen3-VL family sizes are 2B, 4B, 8B and 32B dense plus 30B-A3B and 235B-A22B MoE, released Sep–Oct 2025, all Apache-2.0. — [HF Qwen3-VL collection](https://huggingface.co/collections/Qwen/qwen3-vl) [card, not re-fetched]
- Qwen2.5-VL (Jan 2025) licences differ by size. **3B = Qwen Research License** (non-commercial: research or evaluation only). **7B = Apache-2.0**. **72B = Qwen License**, which allows free commercial use below 100M MAU and requires a separate licence above that. The 32B (Mar 2025) is Apache-2.0 [card, not re-fetched]. — [HF Qwen2.5-VL-3B LICENSE](https://huggingface.co/Qwen/Qwen2.5-VL-3B-Instruct/blob/main/LICENSE); [HF discussion on 3B licence](https://huggingface.co/Qwen/Qwen2.5-VL-3B-Instruct/discussions/12); [DeepLearning.AI The Batch](https://www.deeplearning.ai/the-batch/alibaba-debuts-qwen2-5-vl-a-powerful-family-of-open-vision-language-models/)
- InternVL: the code is MIT, but each variant inherits the licence of its LLM backbone (Qwen2.5, Qwen3, etc.). Another source lists InternVL3.5 as Apache-2.0, in sizes 1B to 241B-A28B including 8B, 14B, 38B and 30B-A3B. These sources conflict, so check per size: InternVL3-78B on a Qwen2.5-72B backbone would inherit the Qwen License, and any variant on Qwen2.5-3B would inherit the Research licence. — [Open-weight model comparison blog](https://ownyourmind.ai/resources/open-weight-model-comparison/); [dev.to self-host guide](https://dev.to/jovan_chan_9500711396d4e6/open-source-vision-language-models-2026-which-to-self-host-3b77)
- Llama 3.2 Vision 11B/90B and Llama 4 Scout/Maverick use the Llama Community License. The list excludes them because the multimodal licence carves out the EU. — [xigh/open-weight-models](https://github.com/xigh/open-weight-models)
- Moondream 3 (preview Sep 2025; 9B MoE, about 2B active) uses Business Source License 1.1 with an Additional Use Grant. It allows most commercial use but not selling a competing hosted API. Later 3.x releases are described as the "Moondream Model License" derived from BSL. Sources conflict on whether fine-tuning is permitted. — [Moondream – Artifacts Hub](https://artifactshub.ai/moondream); [Molmo2-4B vs Moondream 3 (orcarouter)](https://www.orcarouter.ai/blog/molmo2-4b-vs-moondream-3); [TeqVolt](https://teqvolt.com/open-source/moondream-3-9b-vision-model-runs-like-2b)
- MiniCPM-V 4.5 (Aug 2025, 8B): the code is Apache-2.0 but the **weights** use the MiniCPM model licence. Commercial use is free "after filling out a questionnaire for registration". One integration page adds caps: at most 5,000 edge devices and under 1M DAU, with anything larger needing OpenBMB authorisation. — [HF openbmb/MiniCPM-V-4_5-gguf](https://huggingface.co/openbmb/MiniCPM-V-4_5-gguf); [FiftyOne MiniCPM-V docs](https://docs.voxel51.com/plugins/plugins_ecosystem/minicpm_v.html)
- Molmo (Ai2) is Apache-2.0, has pointing output and fully open training data (PixMo). Molmo2-4B exists, with a third-party data caveat I did not verify. — [orcarouter comparison](https://www.orcarouter.ai/blog/molmo2-4b-vs-moondream-3)

### Inferences
- The task is scene-level classification over 34 codes. Several of the missing categories (mixed/inerts/RDF, floor sweepings, horticulture, food/other wet) describe a whole heap rather than an object, and this suits a VLM better than a detector. The other missing categories are small or rare objects (needles, thermometers, medicines, pads, PPE). VLMs may recognise these when the object is salient, but performance degrades sharply in clutter (see §5).
- Best value for a CPU-first, Apache-licensed deployment:
  - **Qwen3.5-2B/4B** or **Qwen3-VL-2B/4B** as the second-opinion classifier.
  - **Qwen3.5-9B / Qwen3-VL-8B / Gemma 4 E4B–12B** if a GPU is added.
  - **Florence-2-large** (MIT, 0.77B) or **Qwen3-VL/3.5** grounding, combined with Grounding-DINO/SAM, for pre-labelling.
- Larger models (32B+, Llama 4 Scout, Qwen2.5-VL-72B, InternVL 38B/78B) are hard to justify. They need a 48–80 GB GPU (or 24 GB at int4), and the evidence in §5 shows that model size does not fix rare-class or clutter failures.

### Gaps
- I did not open the Gemma 4, Qwen3.5 or InternVL3.5 LICENSE files themselves in this session. The Apache-2.0 status of Gemma 4 is reported consistently by Wikipedia and blogs but should be confirmed on the HF card.
- I found no 2026 head-to-head of Qwen3.5 vs Gemma 4 vs InternVL3.5 on fine-grained or waste classification.

---

## 2. Licence of weights per model (commercial use in India on own servers)

### Takeaway
Clean for commercial on-premises use: Qwen3-VL (all sizes), Qwen3.5 (all), Qwen2.5-VL-7B/32B, Gemma 4, Molmo, Florence-2, SmolVLM/SmolVLM2, Phi-4-multimodal, Pixtral-12B, Ministral, InternVL (check backbone). Usable with conditions: Gemma 3 / 3n / PaliGemma 2 (Gemma Terms of Use plus a prohibited-use policy), Llama 3.2 Vision / Llama 4 (community licence, 700M MAU threshold, attribution; the EU exclusion does not affect India), Qwen2.5-VL-72B (Qwen License, below 100M MAU), DeepSeek-VL2 (DeepSeek Model License), MiniCPM-V 4.x (registration and caps), Moondream 3 (BSL-derived). Not usable: Qwen2.5-VL-3B (Qwen Research License), Aya Vision (CC-BY-NC).

### Cited Findings (licence table)
| Model (release) | Sizes | Weights licence | Commercial? | Source |
|---|---|---|---|---|
| Qwen3.5 (Feb–Mar 2026) | 0.8/2/4/9/27B dense; 35B-A3B, 122B-A10B, 397B-A17B | Apache-2.0 | Yes | [HF Qwen3.5-2B](https://huggingface.co/Qwen/Qwen3.5-2B), [HF Qwen3.5-9B](https://huggingface.co/Qwen/Qwen3.5-9B) |
| Qwen3-VL (Sep–Oct 2025) | 2/4/8/32B; 30B-A3B; 235B-A22B | Apache-2.0 | Yes | [HF Qwen3-VL-8B](https://huggingface.co/Qwen/Qwen3-VL-8B-Instruct) (fetched; other sizes [card, not re-fetched]) |
| Qwen2.5-VL-3B (Jan 2025) | 3B | **Qwen Research License** | **No** | [HF LICENSE](https://huggingface.co/Qwen/Qwen2.5-VL-3B-Instruct/blob/main/LICENSE) |
| Qwen2.5-VL-7B / 32B | 7B / 32B | Apache-2.0 | Yes | [The Batch](https://www.deeplearning.ai/the-batch/alibaba-debuts-qwen2-5-vl-a-powerful-family-of-open-vision-language-models/); 32B [card, not re-fetched](https://huggingface.co/Qwen/Qwen2.5-VL-32B-Instruct) |
| Qwen2.5-VL-72B | 72B | Qwen License | Yes below 100M MAU | [The Batch](https://www.deeplearning.ai/the-batch/alibaba-debuts-qwen2-5-vl-a-powerful-family-of-open-vision-language-models/) |
| Gemma 4 (Apr 2026) | E2B/E4B/12B/26B-A4B/31B | Apache-2.0 (reported) | Yes | [Wikipedia](https://en.wikipedia.org/wiki/Gemma_(language_model)), [xigh list](https://github.com/xigh/open-weight-models) |
| Gemma 3 (Mar 2025), Gemma 3n (Jun 2025), PaliGemma 2 (Dec 2024) | 1/4/12/27B; E2B/E4B; 3/10/28B | Gemma Terms of Use plus Prohibited Use Policy. Terms must pass to downstream users, and Google reserves the right to restrict use that violates the terms. | Yes, with use restrictions | [ai.google.dev/gemma/terms](https://ai.google.dev/gemma/terms) [not re-fetched] |
| Llama 3.2 Vision (Sep 2024) | 11B/90B | Llama 3.2 Community License + AUP. Over 700M MAU needs a Meta licence; "Built with Llama" attribution; multimodal rights not granted to EU-domiciled entities. | Yes (India) | [xigh list (EU exclusion)](https://github.com/xigh/open-weight-models); licence [card, not re-fetched](https://huggingface.co/meta-llama/Llama-3.2-11B-Vision-Instruct) |
| Llama 4 Scout (Apr 2025) | 17B active / 109B MoE | Llama 4 Community License (same structure) | Yes (India) | [xigh list](https://github.com/xigh/open-weight-models) |
| Molmo / Molmo2 (Sep 2024 / late 2025) | 1B-MoE, 7B, 72B; Molmo2 4B/8B | Apache-2.0 | Yes | [orcarouter](https://www.orcarouter.ai/blog/molmo2-4b-vs-moondream-3) |
| Moondream 2 | 1.9B | Apache-2.0 | Yes | [card, not re-fetched](https://huggingface.co/vikhyatk/moondream2) |
| Moondream 3 (preview Sep 2025) | 9B MoE / 2B active | BSL 1.1 + Additional Use Grant / "Moondream Model License" | Yes, but no competing hosted API; fine-tuning terms disputed | [Artifacts Hub](https://artifactshub.ai/moondream) |
| SmolVLM / SmolVLM2 (Nov 2024 / Feb 2025) | 256M/500M/2.2B | Apache-2.0 | Yes | [card, not re-fetched](https://huggingface.co/HuggingFaceTB/SmolVLM2-2.2B-Instruct) |
| Phi-4-multimodal (Feb 2025) | 5.6B | MIT | Yes | [xigh list](https://github.com/xigh/open-weight-models) |
| MiniCPM-V 2.6 / 4.5 (Aug 2024 / Aug 2025) | 8B | MiniCPM Model License (registration questionnaire; caps of 5k devices / 1M DAU per a third party) | Conditional | [HF MiniCPM-V-4_5-gguf](https://huggingface.co/openbmb/MiniCPM-V-4_5-gguf), [FiftyOne](https://docs.voxel51.com/plugins/plugins_ecosystem/minicpm_v.html) |
| MiniCPM-V 4.6 (Jun 2026) | 1.2B | Apache-2.0 (per list) | Yes | [xigh list](https://github.com/xigh/open-weight-models) |
| Florence-2 (Jun 2024) | 0.23B / 0.77B | MIT | Yes | [card, not re-fetched](https://huggingface.co/microsoft/Florence-2-large) |
| Pixtral 12B (Sep 2024) | 12B | Apache-2.0 | Yes | [card, not re-fetched](https://huggingface.co/mistralai/Pixtral-12B-2409) |
| Ministral 3B/8B/14B (vision) | 3/8/14B | Apache-2.0 | Yes | [xigh list](https://github.com/xigh/open-weight-models) |
| DeepSeek-VL2 (Dec 2024) | Tiny 3B (1.0B active), Small 16B (2.8B), base 27B (4.5B) | DeepSeek Model License (commercial allowed, with use-based restrictions) | Yes, with AUP | [card, not re-fetched](https://huggingface.co/deepseek-ai/deepseek-vl2) |
| Aya Vision (Mar 2025) | 8B / 32B | CC-BY-NC-4.0 + Cohere AUP | **No** | [card, not re-fetched](https://huggingface.co/CohereLabs/aya-vision-8b) |
| InternVL3 / 3.5 (Apr / Aug 2025) | 1B–78B; 1B–241B-A28B | MIT/Apache code; weights inherit the backbone licence | Mostly yes; check per size | [ownyourmind](https://ownyourmind.ai/resources/open-weight-model-comparison/), [xigh list](https://github.com/xigh/open-weight-models) |
| LFM2.5-VL (Liquid) | 450M / 1.6B | LFM Open v1.0 | Only below US$10M revenue | [xigh list](https://github.com/xigh/open-weight-models) |

### Inferences
- Adani Group revenue is far above US$10M, so the LFM licences are effectively excluded for Adani. The MAU thresholds (Qwen 100M, Llama 700M) are irrelevant for an internal operator app.
- Under the Gemma 3 terms, Google can remotely restrict use and the Prohibited Use Policy flows down to users. This is a legal-review item rather than a blocker. Gemma 4's move to Apache-2.0 (if confirmed) removes it.
- If any model is fine-tuned, prefer Apache/MIT bases (Qwen3-VL/3.5, Gemma 4, Florence-2, Molmo). These avoid licence pass-through obligations on derivatives.

### Gaps
- I did not re-open the exact current LICENSE text of Gemma 4, DeepSeek-VL2, Aya Vision, Florence-2, SmolVLM2 or Pixtral in this session. The licence names above for these are from memory of the model cards and should be spot-checked.
- Indian-law-specific issues (e.g., the DPDP Act for photos showing workers' faces) are out of scope.

---

## 3. Hardware and realistic latency per image (CPU-only vs a modest GPU)

### Takeaway
On the current 28-core CPU, only roughly 1–4B models are plausible inside a 6 s budget, and even they are borderline. Expect about 2–8 s per image for a Q4/Q8 GGUF 2B–4B model (ESTIMATE). Expect 10–30+ s for 7–9B. The vision-encoder pass on CPU is the bottleneck. A single L4/A10-class GPU (24 GB) would bring a 7–9B VLM classification call (one short output) to sub-second–2 s (ESTIMATE, extrapolated from A6000/A100 measurements). **The VLM should run asynchronously (a second opinion after the detector answers), not in the 6 s synchronous path, unless a GPU is added.**

### Cited Findings
- Red Hat/Neural Magic measured unquantised Qwen2.5-VL-7B in vLLM 0.7.2, single stream, 480×360 image captioning: **A6000 about 3.1 s, A100 about 1.7 s, H100 about 1.2 s** per query. A 1680×2240 document prompt took 4.9 s on the A6000 and 2.8 s on the A100. — [HF RedHatAI/Qwen2.5-VL-7B-Instruct-FP8-Dynamic](https://huggingface.co/RedHatAI/Qwen2.5-VL-7B-Instruct-FP8-Dynamic)
- The FP8-dynamic and w4a16 checkpoints reach about 0.9 s single-stream on H100 for 640×480, up to 1.56× faster than BF16. — [HF RedHatAI/Qwen2.5-VL-7B-Instruct-quantized.w8a8](https://huggingface.co/RedHatAI/Qwen2.5-VL-7B-Instruct-quantized.w8a8)
- T4 (sm_75) does not support FP8 in vLLM but supports AWQ/GPTQ. — [vLLM forum](https://discuss.vllm.ai/t/speeding-up-vllm-inference-for-qwen2-5-vl/615)
- On T4, AWQ was **slower** than FP16 at batch 1 for Qwen2.5-7B text, because dequantisation overhead outweighs bandwidth savings. AWQ was about 1.8–2× faster on A100/H100. — [llm-inference-bench-qwen2.5-t4](https://github.com/YuvrajSinghBhadoria2/llm-inference-bench-qwen2.5-t4)
- A paper reports intermittent CUDA crashes running Qwen2.5-VL-3B on T4, attributed to FP16 overflow, and suggests BF16-capable GPUs (L4) avoid this. — [UVLM arXiv 2603.13893](https://arxiv.org/pdf/2603.13893)
- On one L4 (text-only Qwen2.5-7B), AWQ gave 1.8× more tokens/s than BF16 at 64 concurrent requests, and FP8 roughly halved p95 TTFT. — [vllm-serving-bench](https://github.com/Aman12x/vllm-serving-bench)
- CPU data points for llama.cpp vision:
  - Qwen2-VL on CPU: CLIP image encode about **32.5 s** (about 24 ms per patch), on unclear hardware (older build). — [zenn.dev](https://zenn.dev/syoyo/articles/ced4c9bfeefeb2)
  - A 2026 report on llama.cpp mtmd: 640×400 image produced 260 tokens, CPU encode **2.73 s**. The same report says the commonly quoted "10–30 s CPU encode" looked pessimistic. — [Strata issue #767](https://github.com/Niko1221/Strata/issues/767)
  - A llama.cpp bug where llama-server took **82 s per image slice** (BF16 encoder on CPU) while llama-cli was fast. — [llama.cpp issue #22582](https://github.com/ggml-org/llama.cpp/issues/22582)
  - Apple Silicon Metal, Qwen2.5-VL-7B: encode 480 ms, prefill 340 tok/s, decode 24 tok/s, 3.0 s wall clock (not CPU). — [Contra Collective](https://contracollective.com/blog/local-vision-llm-apple-silicon-mlx-qwen-vl-moondream-2026)

### Inferences (ESTIMATES, flagged)
- **CPU-only, 28 cores, llama.cpp GGUF, about 448–640 px image (~256–400 visual tokens) + 34-code prompt (~400 text tokens) + 1–5 output tokens:**
  - **1–2B (Qwen3.5-0.8B/2B, Qwen3-VL-2B, SmolVLM2-2.2B, Gemma 4 E2B):** about 1.5–5 s.
  - **4B (Qwen3.5-4B, Qwen3-VL-4B, Gemma 4 E4B):** about 3–8 s.
  - **7–9B:** about 8–25 s.
  - Florence-2-base/large: likely about 0.5–3 s per task on CPU (ESTIMATE; no benchmark found).
  - Keep the image resolution capped (Qwen `max_pixels`) because encoder cost scales with visual tokens. Make sure the vision encoder is not running in BF16 on CPU (see issue #22582).
- **Single 24 GB GPU (L4 / A10 / RTX 4090), vLLM, 7–9B in BF16 or FP8 (L4/4090 support FP8; A10 does not):**
  - Classification with a constrained single-token answer is dominated by prefill plus vision encoding. Expect about 0.3–1.5 s per image (ESTIMATE, scaled from the 1.7–3.1 s captioning figures above, which include generating many tokens).
  - The RTX 4090 is fastest per dollar, but data-centre warranty and licensing (GeForce driver EULA for datacentre use) need checking.
  - T4 (16 GB, no BF16/FP8) is the weakest choice: about 2–5 s for 7B (ESTIMATE) with FP16-overflow risk.
- **Sizing:**
  - 2–4B Q4 GGUF needs about 2–4 GB RAM.
  - 7–9B Q4 needs about 5–7 GB; at BF16 on GPU, about 16–20 GB VRAM including KV cache.
  - 32B needs a 48 GB GPU at FP8 or 24 GB at int4.
  - Llama 4 Scout (109B total) needs 80 GB-class hardware or int4 on 2×48 GB. Not proportionate for this task.

### Gaps
- No published per-image latency for Qwen3-VL/Qwen3.5/Gemma 4 on L4/A10/T4, and no clean llama.cpp CPU benchmark on a 28-core x86 server. **A one-day on-premises benchmark is required.** Measure llama.cpp `llama-mtmd-cli`/`llama-server` and ONNX Runtime/OpenVINO for Florence-2 and SmolVLM.
- No source for ONNX/OpenVINO CPU latency of Qwen-VL-class models was found in this session.

---

## 4. Structured output (one of 34 codes) and confidence/calibration

### Takeaway
Do not ask a small open VLM to pick from 34 options "all at once" in free text. The evidence shows a large accuracy collapse. Instead, use **constrained decoding** (vLLM structured outputs / `guided_choice`, llama.cpp GBNF/JSON-schema) plus **log-probability scoring over each code** (or Yes/No scoring per class description, or a hierarchical/iterative MCQ). This also gives a ranked top-k with scores that the operator UI can show. Calibrate those scores on a held-out labelled set.

### Cited Findings
- Zero-shot fine-grained classification study (arXiv 2510.03903, Oct 2025) on CUB, Dogs, Cars, Aircraft and Food-101, with class names:
  - Qwen2.5-VL-7B all-at-once: **15.2% CUB, 51.5% Food-101**.
  - The same model with iterative 5-option MCQA: **53.0% CUB, 67.1% Food-101**.
  - Yes/No logprob scoring: 53.8% CUB, 67.9% Food-101.
  - The paper blames "the cognitive burden of simultaneous multi-class comparison" and notes more formatting failures with all-at-once prompts. — [arXiv 2510.03903](https://arxiv.org/html/2510.03903v1)
- In the same study, Qwen2-VL-7B Yes/No scoring reached 86.8% on Stanford Cars. Qwen2.5-VL-32B all-at-once beat 7B all-at-once (Cars 62.2% vs 31.6%). GPT-4o all-at-once reached 70.5% CUB / 90.1% Food-101. — [arXiv 2510.03903](https://arxiv.org/html/2510.03903v1)
- Instruction adherence with MCQA was high: non-numeric answers were rare (2–43 per 3k–20k calls). — [arXiv 2510.03903](https://arxiv.org/html/2510.03903v1)
- Generative VLMs output boxes **without confidence scores**, so standard AP cannot be computed. This is a known limitation when using VLM output as labels. — [WADE arXiv 2608.22950](https://arxiv.org/html/2608.22950); [Roboflow100-VL arXiv 2505.20612](https://arxiv.org/html/2505.20612)
- Tooling support:
  - vLLM supports structured outputs (`guided_choice`, regex, JSON schema via xgrammar/outlines) and per-token `logprobs`. — [vLLM structured outputs docs](https://docs.vllm.ai/en/latest/features/structured_outputs.html) [not re-fetched]
  - llama.cpp supports GBNF grammars and JSON-schema-to-grammar in `llama-server`, plus `n_probs` for token probabilities. — [llama.cpp grammars README](https://github.com/ggml-org/llama.cpp/blob/master/grammars/README.md) [not re-fetched]

### Inferences
- **Recommended prompt design:**
  1. Ask a short stage-1 question for the coarse stream: dry recyclable / wet-organic / sanitary / domestic-hazardous / biomedical-special-care / inert-mixed.
  2. Ask stage 2 within that stream, at 4–10 options each.
  3. Constrain the output to the code tokens and read the softmax over option logprobs.

  This matches the MCQA finding and fits one forward pass per stage. With prefix caching, cost is about 2 prefill passes; image tokens are cached in vLLM.
- **Second-opinion logic:** flag disagreement when the VLM's top-1 differs from CircularNet, or when the VLM's margin (p1 − p2) is below a threshold tuned on site data. Show the operator the top 3 from both models.
- **Self-consistency** (multiple sampled answers or crops) is an alternative confidence method but multiplies latency. It is only practical on a GPU or in asynchronous batch.
- Use short, visually descriptive class descriptions rather than bare codes. The fine-grained study shows that class names and descriptions strongly affect accuracy.

### Gaps
- No study found that measures calibration (ECE) of Qwen3-VL/Qwen3.5/Gemma 4 option logprobs on classification tasks.
- No evidence for how well 34-way hierarchical prompting works on waste specifically. This must be tested on Adani photos.

---

## 5. Accuracy on fine-grained, unusual objects and waste; hallucination risks

### Takeaway
Small open VLMs are moderately good at coarse waste-type recognition on clean, single-object photos. They are weak on cluttered, multi-object waste scenes, rare or medical objects, and box localisation. Closed models (GPT-4o, Gemini) still lead. Fine-tuning a small VLM (QLoRA) strongly reduces hallucination. **Treat a zero-shot open VLM as a triage and second-opinion signal, not ground truth.**

### Cited Findings
- **Waste-specific:**
  - Fraunhofer MultiWaste study, 9-way zero-shot: GPT-4o about **0.93 accuracy**, slightly below a fine-tuned ViT and above LLaVA-OneVision (search-summary figure; full PDF not read). — [Fraunhofer publica](https://publica-rest.fraunhofer.de/server/api/core/bitstreams/935df0b0-8ea7-4f8c-b528-4f34703db334/content)
  - Waste-Bench (EMNLP 2025): GPT-4o struggles with cluttered scenes and irregularly shaped objects, and open-source Qwen-VL scored lower than GPT-4o overall (search summary; PDF could not be parsed in this session). — [ACL Anthology 2025.emnlp-main.1578](https://aclanthology.org/2025.emnlp-main.1578.pdf)
  - E-Waste-Bench (data-centre hardware, arXiv Nov 2026): zero-shot **Qwen3.5 66.2% top-1**, **Gemma 3 59.8%** (search summary). — [arXiv 2611.31703](https://arxiv.org/pdf/2611.31703)
- **WADE (floating-waste grounding, arXiv Aug 2026), zero-shot F1@0.5:**

  | Model | F1@0.5 | Note |
  |---|---|---|
  | Qwen3-VL-2B | 0.026 | |
  | Llama-3.2-11B-Vision | 0.007 | |
  | InternVL2-2B | 0.003 | |
  | GPT-4o-mini | 0.021 | |
  | Gemini-2.5-Flash | 0.117 | |
  | Qwen3-VL-2B after QLoRA fine-tuning | 0.216 | |

  - Image-level hallucination (CHAIRs): InternVL2-2B produced unsupported objects in 99.6% of images and Llama-3.2-11B in 98.4%. Fine-tuning cut Qwen3-VL-2B's CHAIRs from 0.68 to 0.09.
  - Qwen3-VL-2B predicted about 93% of the true object count but recalled only 2.5% of instances, which the authors attribute to localisation error rather than label confusion. — [WADE arXiv 2608.22950](https://arxiv.org/html/2608.22950)
- **Fine-grained general classification:** see §4. Open 7B models score 15–68% depending on prompting, against GPT-4o at 70–90% on CUB/Food-101. — [arXiv 2510.03903](https://arxiv.org/html/2510.03903v1)
- **Out-of-distribution detection (Roboflow100-VL, 100 datasets):**
  - Zero-shot mAP: Qwen2.5-VL-72B 5.6–7.6, Gemini 2.5 Pro 4.5–11.6, Grounding-DINO 15.7, OWLv2 13.6.
  - Fully supervised YOLOv8n reaches 55.4 and LW-DETR-m 59.8.
  - Grounding-DINO and Qwen2.5-VL score below 2% zero-shot on challenging medical datasets.
  - "Gradient-based fine-tuning beats in-context visual and multi-modal prompting for rare classes."
  - Qwen2.5-VL-72B is "considerably slower" than Grounding-DINO. — [Roboflow100-VL arXiv 2505.20612](https://arxiv.org/html/2505.20612)
- **Qwen2.5-VL technical report:** 43.1 mAP on ODinW-13. Roboflow100-VL notes this used a referential-grounding protocol, so it is not directly comparable to standard detection mAP. — [Qwen2.5-VL tech report arXiv 2502.13923](https://arxiv.org/pdf/2502.13923); [search summary of RF100-VL](https://arxiv.org/html/2505.20612)

### Inferences
- The categories where a VLM second opinion adds most value are those that a 50-class recyclables detector cannot express: food/horticulture/wet vs mixed vs inerts vs floor sweepings, and sanitary/PPE. These are scene-level judgements.
- For biomedical and special-care items (syringes, thermometers, medicines), expect low recall in cluttered heaps. Prompt the operator to take a close-up of the item. Do not trust a "no hazardous item" answer.
- Hallucination risk is asymmetric. VLMs tend to "see" plausible objects (CHAIR rates of 60–99% zero-shot on WADE). In the UI, a VLM suggestion should never auto-override; it should only flag.
- Fine-tuning a 2–4B VLM (QLoRA) on a few thousand operator-confirmed site photos is likely to give the biggest single accuracy gain. WADE shows about 8× F1 improvement and about 7× lower image-level hallucination for Qwen3-VL-2B. The confirmed-label stream from the app is exactly the data needed.

### Gaps
- No public benchmark covers Indian municipal or industrial-site waste with the 34-code (SWM Rules-style) taxonomy. No evaluation of open VLMs on sanitary or biomedical waste photos was found.
- Waste-Bench and the Fraunhofer numbers come from search summaries; I could not read the full PDFs in this session (no PDF text extractor was available).

---

## 6. Bounding-box / point output for auto-labelling, and published labelling workflows

### Takeaway
Several open models emit boxes or points:
- **Qwen2.5-VL** (JSON `bbox_2d`, absolute pixels) and **Qwen3-VL / Qwen3.5** (2D grounding; Qwen3-VL uses 0–1000 relative coordinates).
- **Florence-2** (`<OD>`, `<CAPTION_TO_PHRASE_GROUNDING>`, `<OPEN_VOCABULARY_DETECTION>`).
- **PaliGemma 2** (`detect` prompt with `<locXXXX>` tokens).
- **Molmo / Molmo2** (points).
- **Moondream** (`detect` / `point` skills).
- **DeepSeek-VL2** (`<|ref|>`/`<|det|>` grounding).

On unusual classes, open-vocabulary detectors (Grounding-DINO, OWLv2) still beat generalist VLMs at zero-shot boxes. VLM boxes also lack confidence scores. The robust pipeline is therefore: an open-vocabulary detector (or VLM grounding) proposes boxes, SAM refines masks if needed, a VLM verifies or relabels each crop into the taxonomy, and a human confirms. Then train RF-DETR on the result. Expect auto-label-only training to cost about 10–15 mAP points versus human labels, according to a non-peer-reviewed guide.

### Cited Findings
- Roboflow100-VL results:
  - Zero-shot all-dataset mAP: Grounding-DINO 15.7 > OWLv2 13.6 > Gemini 2.5 Pro 11.6 > Qwen2.5-VL-72B 5.6–7.6.
  - 10-shot fine-tuned Grounding-DINO: 33.6. Fully supervised LW-DETR-m: 59.8.
  - MLLMs underperform partly because they do not output per-box confidence or apply NMS. — [arXiv 2505.20612](https://arxiv.org/html/2505.20612)
- Auto-labelling study (arXiv 2506.02359, 2025): VLM-generated pseudo-labels used to train lightweight detectors are "absolutely viable" on VOC/COCO, with a cost-vs-mAP50 comparison. — [arXiv 2506.02359](https://arxiv.org/pdf/2506.02359)
- On KITTI with VLM pseudo-labels, a per-object co-teaching method improved mAP@0.5 from 31.12% (baseline YOLOv5m) to 46.61%. Adding 10% ground-truth labels raised it to 57.97%. — [arXiv 2511.09955](https://arxiv.org/pdf/2511.09955)
- Autodistill vs human labels: "expect 10–15% lower mAP@0.5 (typically 72–82% vs 85–92% with human labels)". Small-object mAP is notably worse. This is a third-party guide, not peer-reviewed. — [labelyourdata Autodistill guide](https://labelyourdata.com/articles/data-annotation/autodistill)
- Pseudo-labelling pipelines can inherit VLM biases, overfit to biased distributions, and produce noisy or redundant samples. — [arXiv 2505.24372](https://arxiv.org/html/2505.24372); [arXiv 2606.30875 (label pruning)](https://arxiv.org/pdf/2606.30875)
- After QLoRA fine-tuning, Qwen3-VL-2B grounding on floating waste reached F1@0.5 0.216 and R@0.75 0.104. Over three-quarters of instances were still missed. — [WADE arXiv 2608.22950](https://arxiv.org/html/2608.22950)
- Qwen3-VL advertises "stronger 2D grounding" and 3D grounding. — [HF Qwen3-VL-8B](https://huggingface.co/Qwen/Qwen3-VL-8B-Instruct)
- Qwen3.5 small models support "pixel-level grounding" for UI navigation (press claim). — [VentureBeat](https://venturebeat.com/technology/alibabas-small-open-source-qwen3-5-9b-beats-openais-gpt-oss-120b-and-can-run)
- Molmo offers pointing under Apache-2.0. — [orcarouter](https://www.orcarouter.ai/blog/molmo2-4b-vs-moondream-3)
- Autodistill (Roboflow, open source) wraps "base models" (Grounded-SAM / Grounding-DINO, OWLv2, Florence-2, PaliGemma, LLaVA/GPT-4V-style VLMs) to label folders of images via an ontology mapping prompts to class names. It then trains "target models" (YOLO, DETR-family). — [autodistill GitHub](https://github.com/autodistill/autodistill) [not re-fetched]

### Inferences
**Suggested pre-labelling pipeline for the 14 missing classes:**
1. Use Grounding-DINO / OWLv2 / Florence-2 `<OPEN_VOCABULARY_DETECTION>` with prompts such as "syringe", "face mask", "diaper", "paint drum", "pesticide can", "blister pack", "thermometer". Set a low threshold for high recall.
2. Optionally refine masks with SAM 2.
3. Crop each box and have Qwen3-VL/Qwen3.5-4B–9B **verify** it with a constrained choice among related codes plus "other/none", using logprob scores.
4. Route low-margin items to human annotators first (active learning).
5. Train RF-DETR, using operator-confirmed app photos as an ongoing label source.

**Further points:**
- For scene-level classes (mixed waste, floor sweepings, inerts/RDF, horticulture), boxes are ill-defined. Label them as image-level classes, or as a single "heap" box/segment. A VLM image-level label with operator confirmation is the natural fit here.
- Run auto-labelling as an offline batch job. Latency does not matter there, so even CPU-only overnight runs or a rented or temporary GPU (on premises) are acceptable. A GPU is more clearly justified for labelling throughput than for the 6 s live path.
- Budget human review of every auto-label for safety-critical classes (needles, mercury thermometers, medicines). Errors there carry regulatory and safety consequences.

### Gaps
- No published waste-domain study compares VLM auto-labels against human labels for downstream detector mAP.
- I did not fetch Roboflow's own "Auto Label" product documentation. Its underlying models and licence terms for self-hosting were not verified (it is a hosted service, which may conflict with the no-external-API constraint).
- No measured Florence-2 / PaliGemma 2 / Molmo results on waste grounding were found.
