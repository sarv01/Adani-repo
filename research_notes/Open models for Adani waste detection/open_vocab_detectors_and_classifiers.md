# Open-vocabulary / zero-shot vision models for the 14 waste categories CircularNet cannot recognise (state as of 3 Dec 2026)

Scope notes for the report writer:
- Licence facts marked "(GitHub API)" or "(HF API)" were read on 2026-12-03 from `api.github.com/repos/<repo>/license` (SPDX id + licence text) and `huggingface.co/api/models/<id>` (`cardData.license`). These are the licences declared by the publishers. They are not legal advice. Training-data licences (LAION, WebLI, SA-1B, Objects365 and others) were **not** assessed.
- CPU timings come from only two independent sources: the **OpenCV 5 DNN Benchmarks wiki** (Intel i9/i7, Apple M1/M5 and AMD, with ONNX Runtime 1.25.1; exact CPU models, thread counts and model variants are not stated) and **WasteBench** (Intel Xeon Silver 4314, batch 1, FP32). Everything else is vendor GPU numbers or qualitative claims, and is flagged as such.
- The target server is a 28-core CPU with no GPU, with ~240 ms per photo today and a 6 s timeout. Several facts below are judged against that budget.

---

## Q1. Open-vocabulary detectors and segmenters: licence (code and weights), CPU latency, ONNX export, zero-shot quality

### Takeaway
Only a few open-vocabulary detectors are both commercially usable and actually released as weights: **OWLv2 / OWL-ViT** (Apache-2.0), **original Grounding DINO** and **MM-Grounding-DINO** (Apache-2.0), **Florence-2** (MIT), and **SAM 3 / 3.1** (custom Meta "SAM License" that allows commercial use). **Grounding DINO 1.5/1.6 and DINO-X are API-only.** **T-Rex2** is non-commercial. **YOLO-World** is GPL-3.0 and **YOLOE** is AGPL-3.0. On real waste benchmarks, **OWLv2 is the strongest zero-shot open detector**. On CPU it takes about 1–1.7 s per image, Grounding DINO about 1.7–4.5 s, and the SAM 3 encoder alone about 6–20 s. OWLv2 and Grounding DINO therefore fit the 6 s timeout. SAM 3 does not, unless a GPU is added.

### Cited Findings

**Grounding DINO family (IDEA Research)**
- Original Grounding DINO: the code repo is **Apache-2.0** (created 2023-03-09; last push 2024-08-12, so effectively unmaintained) — [GitHub IDEA-Research/GroundingDINO](https://github.com/IDEA-Research/GroundingDINO) (GitHub API). The HF Transformers weights `IDEA-Research/grounding-dino-tiny` and `grounding-dino-base` are tagged **apache-2.0** — [HF grounding-dino-base](https://huggingface.co/IDEA-Research/grounding-dino-base) (HF API).
- **Grounding DINO 1.5 (Pro and Edge) is API-only.** The repo README tells users to "apply for the corresponding API Token" and says that "users can purchase additional API calls" (WeChat Pay). The Apache-2.0 licence on that repo covers only the API client/demo code — [GitHub Grounding-DINO-1.5-API](https://github.com/IDEA-Research/Grounding-DINO-1.5-API); paper [arXiv 2405.10300](https://arxiv.org/pdf/2405.10300).
- **DINO-X is API-only** (it is used through `dds-cloudapi-sdk` with an API token). Claimed zero-shot results for DINO-X Pro: 56.0 AP COCO, 59.8 AP LVIS-minival, 52.4 AP LVIS-val, and 63.3 / 56.5 AP on LVIS rare classes. The README also refers to a "Grounding DINO 1.6 Pro" model, which is also API-only — [GitHub DINO-X-API](https://github.com/IDEA-Research/DINO-X-API).
- **MM-Grounding-DINO** (OpenMMLab re-implementation): mmdetection is **Apache-2.0**, and the HF weights `openmmlab-community/mm_grounding_dino_tiny_o365v1_goldg` and `mm_grounding_dino_large_all` are tagged **apache-2.0** (uploaded 2025-05-30) — [mmdetection](https://github.com/open-mmlab/mmdetection), [HF mm_grounding_dino_large_all](https://huggingface.co/openmmlab-community/mm_grounding_dino_large_all) (GitHub/HF API). Zero-shot COCO: MM-GDINO-T reaches 50.4–50.6 AP (vs 48.4 for the original GDINO-T), MM-GDINO-B 52.5 and MM-GDINO-L 53.0 — [mmdetection MM-GDINO README](https://github.com/open-mmlab/mmdetection/blob/main/configs/mm_grounding_dino/README.md). Note: mmdetection's last push was 2024-08-21 (GitHub API).
- **CPU latency (Grounding DINO, variant not stated):** 1845 ms with OpenCV / 1862 ms with ONNX Runtime on an "Intel i9"; 4278 / 4459 ms on an "Intel i7"; 1690 / 2986 ms on "AMD" — [OpenCV 5 DNN Benchmarks wiki](https://github.com/opencv/opencv/wiki/OpenCV-5-DNN-Benchmarks) (last edited 5 Jun 2026). This also shows that an ONNX export of Grounding DINO exists and runs.
- An arXiv edge-inference benchmark reports Grounding DINO at 13,580 ms on ONNX Runtime vs 102,720 ms on OpenVINO, on unstated hardware. The search snippet did not say which device, so this is **unverified context** — [arXiv 2607.11356](https://arxiv.org/html/2607.11356v1).

**OWL-ViT / OWLv2 (Google)**
- Code is in `google-research/scenic`, which is **Apache-2.0** and still maintained (last push 2026-10-31). HF weights `google/owlv2-base-patch16-ensemble`, `owlv2-large-patch14-ensemble` and `owlvit-base-patch32` are all **apache-2.0** — [scenic](https://github.com/google-research/scenic), [HF owlv2-base-patch16-ensemble](https://huggingface.co/google/owlv2-base-patch16-ensemble) (GitHub/HF API). OWLv2 base has ~1.44 M downloads, which makes it the most-used open-vocabulary detector on HF (HF API).
- **CPU latency (OWLv2, variant not stated):** 1075 ms with OpenCV / 1543 ms with ONNX Runtime on Intel i9; 2762 / 3809 ms on Intel i7; 717 / 1723 ms on AMD — [OpenCV wiki](https://github.com/opencv/opencv/wiki/OpenCV-5-DNN-Benchmarks).
- **CPU latency (OWLv2-Base, Xeon Silver 4314, FP32, batch 1, median of 50 runs): 1649.3 ms (0.6 fps)**. For comparison on the same machine, RF-DETR-small takes 133.5 ms and YOLO26-s 44.7 ms. On an NVIDIA L4 GPU, OWLv2-Base takes 277 ms (about 24× YOLO26-s) — [WasteBench, arXiv 2611.39536](https://arxiv.org/html/2611.39536).
- **Best zero-shot detector on waste in two independent benchmarks** (numbers in Q4) — [WasteBench](https://arxiv.org/html/2611.39536); [Abid et al., arXiv 2508.18799](https://arxiv.org/html/2508.18799v1).

**YOLO-World (Tencent AILab-CVC)**
- The code repo is **GPL-3.0**, and the README says "For business licensing … contact yixiaoge@tencent.com". HF weights `wondervictor/YOLO-World` are tagged **gpl-3.0** — [GitHub YOLO-World](https://github.com/AILab-CVC/YOLO-World) (GitHub/HF API).
- Release history: v2 on 2024-02-29; ONNX demo/export on 2024-04-28; **YOLO-World-V2.1** (new weights plus image prompts) on 2025-02-08. The repo has not been pushed since 2025-02-26 — [YOLO-World README](https://github.com/AILab-CVC/YOLO-World).
- Ultralytics also ships a YOLO-World implementation. It falls under Ultralytics' **AGPL-3.0** — [ultralytics](https://github.com/ultralytics/ultralytics) (GitHub API).
- In a non-waste zero-shot benchmark (underground mines), YOLO-World "provided substantially higher inference throughput but lower detection accuracy" than Grounding DINO, which was strongest overall — [MDPI Sensors 26(17):5646](https://www.mdpi.com/1424-8220/26/17/5646) (search snippet only; not opened).
- On ZeroWaste, YOLO-World misclassified 65% of soft plastic as cardboard — [Abid et al.](https://arxiv.org/html/2508.18799v1).

**YOLOE (THU-MIG, arXiv 2503.07465, March 2025)**
- The code repo (built on Ultralytics) is **AGPL-3.0**, and the HF weights `jameslahm/yoloe` and `yoloe-v8l-seg` are **agpl-3.0** — [GitHub THU-MIG/yoloe](https://github.com/THU-MIG/yoloe) (GitHub/HF API).
- The README claims that YOLOE-v8-S beats YOLO-Worldv2-S by +3.5 AP on LVIS with 1.4× faster inference. FPS was measured on a T4 GPU, and **no CPU figures** are given. ONNX/CoreML export is documented (`pip install onnx coremltools onnxslim`) — [YOLOE README](https://github.com/THU-MIG/yoloe).
- YOLOE's text-prompt path downloads Apple's **MobileCLIP** text encoder (`mobileclip_blt.pt` from `docs-assets.developer.apple.com`) — [YOLOE README](https://github.com/THU-MIG/yoloe). The MobileCLIP weights are under Apple's research-only licence (see Q2).
- **Very poor zero-shot on waste**: mean mAP@0.5 of 0.005 with literal labels and 0.070 with concrete-noun prompts (Level 0, waste vs background) — [WasteBench](https://arxiv.org/html/2611.39536).

**Florence-2 (Microsoft, June 2024)**
- HF weights `microsoft/Florence-2-base`, `-large` and `-large-ft` are **MIT** (created 2024-06-15). Florence-2-base has ~21.9 M downloads — [HF Florence-2-large](https://huggingface.co/microsoft/Florence-2-large) (HF API).
- Roboflow: "if you run Florence-2 on a CPU device, expect inferences to take several seconds." This is qualitative and not a measured benchmark — [Roboflow blog](https://blog.roboflow.com/florence-2).
- Weak on waste. As a grounding detector, Florence-2-Base scored F1@0.5 = 0.172 at Level 0, against 0.452 for OWLv2-Base and 0.313 for Grounding DINO-Tiny. It also outputs **no confidence scores** — [WasteBench](https://arxiv.org/html/2611.39536).

**SAM 3 / SAM 3.1 (Meta, "Segment Anything with Concepts")**
- Weights went on HF on 2025-11-07, and the licence is dated 19 Nov 2025. The paper is [arXiv 2511.16719](https://arxiv.org/html/2511.16719v2). **SAM 3.1** ("Object Multiplex", faster multi-object tracking, new checkpoints) followed on **2026-03-27** — [GitHub facebookresearch/sam3](https://github.com/facebookresearch/sam3).
- **Licence = "SAM License" (custom; not OSI).** It grants a "non-exclusive, worldwide, non-transferable and royalty-free limited license … to use, reproduce, distribute, copy, create derivative works of, and make modifications". It covers code **and** weights (the "SAM Materials" include "trained model weights"). Restrictions:
  - compliance with Trade Controls;
  - no ITAR, "military or warfare purposes, nuclear industries or applications, espionage" or weapons;
  - "will not involve or encourage others to reverse engineer, decompile or discover the underlying components";
  - redistribution must carry the same licence.

  **Commercial use is not prohibited** — [SAM3 LICENSE](https://github.com/facebookresearch/sam3/blob/main/LICENSE) (GitHub API). HF access is **gated with manual approval** — [HF facebook/sam3](https://huggingface.co/facebook/sam3) (HF API).
- **848 M parameters** (detector and tracker share one vision encoder). The `model.safetensors` file is **3.44 GB** — [sam3 README](https://github.com/facebookresearch/sam3); HF API file listing.
- The only official speed figure is GPU: "30 ms for a single image with 100+ detected objects" on an **H200** — [SAM 3 paper](https://arxiv.org/html/2511.16719v1).
- **CPU (SAM3 image encoder only, ONNX):** 7753 ms with OpenCV / 6194 ms with ONNX Runtime on Intel i9; **20,133 / 15,859 ms on Intel i7**; 7620 ms with OpenCV on AMD — [OpenCV wiki](https://github.com/opencv/opencv/wiki/OpenCV-5-DNN-Benchmarks). For comparison, the SAM2 encoder takes ~2.3 s on the i9.
- The SA-Co/Gold, Silver and VEval benchmarks were released on HF and Roboflow — [sam3 README](https://github.com/facebookresearch/sam3).

**T-Rex / T-Rex2 (IDEA Research)**
- The repo is under the **"IDEA License 1.0"**, which grants use "solely for your non-commercial research purposes". It adds: "If you intend to use the Software Products for any commercial purposes, you must request a license from IDEA" — [GitHub IDEA-Research/T-Rex LICENSE](https://github.com/IDEA-Research/T-Rex) (GitHub API). The DINO-X-API README lists T-Rex among the models served through the cloud API — [DINO-X-API](https://github.com/IDEA-Research/DINO-X-API).

**APE (shenyunhang/APE)**
- The code repo is **Apache-2.0** (created 2023-08; last push 2024-05-08) — [GitHub shenyunhang/APE](https://github.com/shenyunhang/APE) (GitHub API).

**Grounded-SAM-2 (IDEA, combines GDINO + SAM 2)**
- The code repo is **Apache-2.0** — [GitHub Grounded-SAM-2](https://github.com/IDEA-Research/Grounded-SAM-2) (GitHub API).

### Inferences
- **Practical zero-shot detector for production on CPU today: OWLv2-Base.** It is Apache-2.0 end to end and had the best published waste zero-shot results. It runs in ~1.0–1.7 s per image on a modern x86 CPU, which is about 4–7× today's 240 ms budget but well inside the 6 s timeout. **MM-Grounding-DINO-T** (Apache-2.0) is the second candidate. Expect ~1.7–2 s on a fast CPU and up to ~4.5 s on a slower one, which is close to the timeout.
- **SAM 3 is legally usable commercially, but it is not CPU-viable for synchronous 6 s calls.** The encoder alone takes 6–20 s on CPU. It is a strong candidate for **offline auto-labelling** of the 14 new categories, using text prompts such as "syringe" or "blister pack", to bootstrap a fine-tuning dataset on a rented GPU. Under its licence, its outputs (masks) are not restricted. Legal should still check the "nuclear industries" clause against any Adani nuclear-adjacent sites, and the no-reverse-engineering clause.
- **Avoid for commercial self-hosting:**
  - **YOLO-World** (GPL-3.0). GPL obligations are usually triggered by *distribution*, so internal server-side use may be workable, but this needs legal review.
  - **YOLOE / Ultralytics YOLO-World** (AGPL-3.0, whose network-use clause applies to a server reached by the app).
  - **T-Rex2** (non-commercial).
  - **DINO-X / GDINO 1.5/1.6** (API-only; data leaves the company and is charged per call).
- YOLOE's text encoder comes from Apple's research-only MobileCLIP. That adds a second licence issue on top of AGPL, even if text embeddings are precomputed.
- With "one category per photo" as the requirement, a detector's per-box scores still have to be combined into an image label (for example, the top-scoring box per prompt above a threshold). This is how the TrashNet OWL study did it (Q4).

### Gaps
- No primary CPU latency was found for **Florence-2** (only "several seconds"), **YOLO-World / YOLOE on CPU**, **APE**, **MM-GDINO** or **OWLv2-Large**. No OpenVINO numbers were found for any of the open-vocabulary detectors except the unverified Grounding DINO figure. These should be benchmarked on the actual 28-core server.
- APE and Grounded-SAM-2 **weight** licences were not checked; only the code licence was. APE's zero-shot quality on uncommon objects and its CPU cost were not researched (no tool budget left).
- Whether T-Rex2 weights were ever publicly released could not be confirmed. The repo licence is non-commercial in any case.
- No official ONNX export for SAM 3 from Meta was confirmed. The OpenCV wiki entry shows that a third-party ONNX encoder exists.
- No zero-shot evaluation of SAM 3 or MM-GDINO on any waste dataset was found.

---

## Q2. Zero-shot image classifiers and embedding models (CLIP family, DINOv2/v3): licences, CPU speed, size

### Takeaway
Commercially safe and strong options: **SigLIP / SigLIP 2** (Apache-2.0, multilingual in v2), **Perception Encoder PE-Core** (Apache-2.0 code and weights), **OpenCLIP LAION/DataComp** weights (MIT), **EVA-CLIP** (MIT/Apache-tagged), and **DINOv2** (Apache-2.0). **DINOv3** permits commercial use under a custom Meta licence and is gated. **Not commercial: MobileCLIP / MobileCLIP2** (Apple AMLR, research only) and **MetaCLIP / MetaCLIP 2** (CC-BY-NC-4.0). Base-size encoders run in **~15–90 ms per image on CPU**, so a CLIP-style classifier fits easily next to the 240 ms CircularNet call.

### Cited Findings
- **OpenCLIP**: the code is **MIT** — [mlfoundations/open_clip LICENSE](https://github.com/mlfoundations/open_clip) (GitHub API). HF weights `laion/CLIP-ViT-B-32-laion2B-s34B-b79K` and `laion/CLIP-ViT-L-14-DataComp.XL-s13B-b90K` are tagged **MIT** — [HF laion/CLIP-ViT-L-14-DataComp.XL](https://huggingface.co/laion/CLIP-ViT-L-14-DataComp.XL-s13B-b90K) (HF API).
- **OpenCLIP zero-shot results** (OpenCLIP results CSV: params, ImageNet-1k zero-shot top-1, 38-dataset average):

  | Model / weights | Params | ImageNet-1k | 38-dataset avg |
  |---|---|---|---|
  | ViT-L-14 datacomp_xl_s13b_b90k | 427.6 M | 79.21% | 0.6627 |
  | ViT-B-16 dfn2b | 149.6 M | 76.24% | — |
  | ViT-B-16 datacomp_xl | 149.6 M | 73.49% | — |
  | ViT-B-32 datacomp_xl | 151.3 M | 69.17% | — |
  | ViT-L-14 openai | — | 75.54% | — |

  Source: [open_clip docs/openclip_results.csv](https://github.com/mlfoundations/open_clip/blob/main/docs/openclip_results.csv).
- **SigLIP / SigLIP 2 (Google)**: the `big_vision` code is **Apache-2.0** — [big_vision](https://github.com/google-research/big_vision) (GitHub API). HF weights `google/siglip-so400m-patch14-384`, `siglip2-so400m-patch14-384` and `siglip2-base-patch16-224` (released 2025-02-17), and timm `ViT-SO400M-14-SigLIP2-378`, are all **apache-2.0** — [HF siglip2-base-patch16-224](https://huggingface.co/google/siglip2-base-patch16-224) (HF API). The SigLIP 2 paper is titled "SigLIP 2: **Multilingual** Vision-Language Encoders with Improved Semantic Understanding, Localization, and Dense Features" — [HF model card citation](https://huggingface.co/google/siglip2-base-patch16-224).
- **SigLIP CPU latency (variant not stated): 23.7 ms with OpenCV / 26.3 ms with ONNX Runtime on Intel i9; 91 / 73 ms on Intel i7; 31 / 73 ms on AMD** — [OpenCV wiki](https://github.com/opencv/opencv/wiki/OpenCV-5-DNN-Benchmarks).
- **Perception Encoder (Meta FAIR, released 17 Apr 2025; T and S sizes added 11 Jul 2025)**: README badges say **Code Licence Apache-2.0** and **Model Licence Apache-2.0**. HF `facebook/PE-Core-L14-336`, `PE-Core-B16-224` and `PE-Core-S16-384` are tagged **apache-2.0** — [GitHub perception_models](https://github.com/facebookresearch/perception_models) (GitHub/HF API).
  - Zero-shot results (first metric column of the README table, which appears to be ImageNet-1k zero-shot; the column header was not captured): PE-Core-T16-384 62.1, S16-384 72.7, **B16-224 78.4**, **L14-336 83.5**, G14-448 85.4 — [perception_models README](https://github.com/facebookresearch/perception_models).
  - The related **PerceptionLM (PLM)** models are under the "FAIR Research License", which is different and non-commercial — [same README](https://github.com/facebookresearch/perception_models).
  - RF-DETR's smallest models (Atto/Femto/Pico) use a PE-Core-T backbone — [RF-DETR README](https://github.com/roboflow/rf-detr).
- **EVA-CLIP (BAAI)**: the code repo `baaivision/EVA` is **MIT** (GitHub API). HF `BAAI/EVA-CLIP-8B` is tagged **apache-2.0** and `QuanSun/EVA-CLIP` **mit** — [HF BAAI/EVA-CLIP-8B](https://huggingface.co/BAAI/EVA-CLIP-8B) (HF API). The repo has not been pushed since 2024-08-01.
- **MobileCLIP / MobileCLIP2 (Apple)**: the code repo is **MIT** (GitHub API). The **weights** (`apple/MobileCLIP2-S0`, `-B`, `MobileCLIP-S2`, and the timm copy `timm/MobileCLIP2-S0-OpenCLIP`) are tagged **apple-amlr** (HF API). The AMLR licence text limits use "exclusively for Research Purposes … 'Research Purposes' does not include any commercial exploitation, product development or use in any commercial product or service." Model derivatives are bound by the same limit — [HF apple/MobileCLIP2-S2 LICENSE](https://huggingface.co/apple/MobileCLIP2-S2/blob/main/LICENSE). MobileCLIP2 was released August 2025 (HF createdAt).
- **MetaCLIP / MetaCLIP 2 (Meta)**: the repo LICENSE is **Attribution-NonCommercial 4.0 (CC-BY-NC-4.0)**. HF `facebook/metaclip-2-worldwide-huge-quickgelu` (2025-07-31) and `metaclip-2-mt5-worldwide-s16` (2025-11-12) are tagged **cc-by-nc-4.0** — [GitHub MetaCLIP](https://github.com/facebookresearch/MetaCLIP), [HF metaclip-2-worldwide-huge-quickgelu](https://huggingface.co/facebook/metaclip-2-worldwide-huge-quickgelu) (GitHub/HF API).
- **DINOv2**: the repo is **Apache-2.0**, and HF `facebook/dinov2-base` is **apache-2.0** — [GitHub dinov2](https://github.com/facebookresearch/dinov2) (GitHub/HF API).
- **DINOv3** (repo created Aug 2025; licence dated 19 Aug 2025): custom **"DINOv3 License"** with the same structure as the SAM License. It grants a "non-exclusive, worldwide, non-transferable and royalty-free limited license … to use, reproduce, distribute, copy, create derivative works of, and make modifications". It covers "trained model weights". Restrictions: Trade Controls; no ITAR, military, **nuclear**, espionage or weapons use; no reverse engineering. **No non-commercial clause** — [DINOv3 LICENSE.md](https://github.com/facebookresearch/dinov3/blob/main/LICENSE.md) (GitHub API). HF weights are **gated (manual)** — [HF dinov3-vitb16-pretrain-lvd1689m](https://huggingface.co/facebook/dinov3-vitb16-pretrain-lvd1689m). Available sizes: ViT-S/16, S+/16, B/16, L/16, H+/16 and 7B/16, plus ConvNeXt Tiny, Small, Base and Large (HF API listing).
- **DINOv2 / DINOv3 CPU latency (variants not stated):** DINOv2 takes 21 ms with OpenCV / 26.5 ms with ONNX Runtime on Intel i9 (40 / 72 ms on i7). DINOv3 takes 16 / 14.5 ms on i9 (35 / 28 ms on i7) — [OpenCV wiki](https://github.com/opencv/opencv/wiki/OpenCV-5-DNN-Benchmarks).

### Inferences
- **Recommended zero-shot classifier stack for "one category per photo":**
  - **SigLIP 2 (base or so400m)** or **PE-Core-B16/L14**, both Apache-2.0, as a zero-shot router over the 34 categories. Text embeddings for the prompts are computed once, so image-encoder cost (~25–90 ms on CPU for base sizes) is the only per-photo cost.
  - Later, a **linear probe / k-NN** on the same frozen embeddings, or on DINOv2 (Apache) or DINOv3 (commercial with restrictions), using site photos.
- **SigLIP 2 is the only Apache-licensed family that explicitly advertises multilingual text**, which is relevant if Hindi prompts are wanted. MetaCLIP 2 is multilingual too, but CC-BY-NC.
- **Watch for licence traps:** MobileCLIP/MobileCLIP2 look attractive for CPU speed but are research-only. Their use inside YOLOE (and some Ultralytics features) carries that restriction with it. Apple DFN-trained OpenCLIP weights (`dfn2b`) may carry Apple licences as well; this was not verified (see Gaps).
- **Size guidance** (FP32, approximate, from params × 4 bytes): ViT-B (~150 M params incl. text tower) ≈ 0.6 GB; ViT-L ≈ 1.7 GB. All are feasible on the server.

### Gaps
- The exact SigLIP, DINOv2 and DINOv3 variants and input resolutions in the OpenCV benchmark are unspecified, and no OpenVINO CPU numbers were found for SigLIP 2 or PE-Core.
- Licence tags on the Apple DFN-pretrained OpenCLIP weights (`ViT-B-16 dfn2b`) were not checked.
- How well SigLIP 2 handles **Hindi** prompts specifically was not found. Neither was any comparison of Hindi vs English prompts for waste.
- No PE-Core or SigLIP 2 ImageNet numbers were collected from a single matched table, so cross-family accuracy comparisons above are approximate.

---

## Q3. Closed-set detectors and segmenters for later fine-tuning: licences and CPU speed

### Takeaway
For self-hosted commercial fine-tuning, the clean options are **RF-DETR (N/S/M/L detection and all Seg sizes, Apache-2.0)**, **D-FINE**, **DEIM (v1)**, **RT-DETR/RT-DETRv2** and **LW-DETR**, all Apache-2.0. The restricted ones are:
- **Ultralytics YOLOv8/YOLO11/YOLO26** (AGPL-3.0; requires an Enterprise licence or open-sourcing the service);
- **RF-DETR Atto/Femto/Pico/XL/2XL** (Roboflow PML 1.0; commercial self-hosting needs the Enterprise add-on);
- **DEIMv2** (re-licensed to non-commercial in Aug 2026).

Measured CPU speed: RF-DETR-small ≈ 134 ms, YOLO26-s ≈ 45 ms, RT-DETR ≈ 100–120 ms (fast i9).

### Cited Findings
- **RF-DETR (Roboflow)**:
  - Licence split: "The `rfdetr` package, RF-DETR Nano, Small, Medium and Large detection, every RF-DETR-Seg size (Nano through 2XLarge), and RF-DETR Keypoint are released under the Apache 2.0 license … including self-hosted deployments." `pip install "rfdetr[plus]"` adds Atto, Femto, Pico, XL and 2XL under **PML 1.0**, where "commercial self-hosting requires the Enterprise add-on" — [RF-DETR README](https://github.com/roboflow/rf-detr) (repo licence Apache-2.0 per GitHub API).
  - The backbone is DINOv2 (PE-Core-T for Atto/Femto/Pico) — [README](https://github.com/roboflow/rf-detr).
  - **RF-DETR-Seg sizes** (README table; latency hardware not captured, presumably GPU): Seg-N 40.3 AP (33.6 M params, 312 px, 3.4 ms); Seg-S 43.1; Seg-M 45.3; Seg-L 47.1; Seg-XL 48.8; Seg-2XL 49.9 COCO mask AP — [README](https://github.com/roboflow/rf-detr).
  - Export: ONNX, OpenVINO (with `OpenVINOInference`, `INFERENCE_NUM_THREADS` config), TensorRT, CoreML, TFLite, ExecuTorch. **Static INT8 PTQ for ONNX and OpenVINO** (NNCF) arrived in v1.12.0 (2026-11-05). The latest release is v1.12.1 (2026-11-12) — [RF-DETR CHANGELOG](https://github.com/roboflow/rf-detr/blob/develop/CHANGELOG.md).
  - **CPU: RF-DETR-small 133.5 ms** (Xeon Silver 4314, FP32, batch 1) — [WasteBench](https://arxiv.org/html/2611.39536).
- **Ultralytics (YOLOv8, YOLO11, YOLO26, plus its YOLO-World/YOLOE implementations)**: **AGPL-3.0** — [ultralytics](https://github.com/ultralytics/ultralytics) (GitHub API). Roboflow's summary (a competitor, so possibly biased): "using them in a commercial product or service, including one users reach over a network, means open-sourcing your application code under AGPL-3.0 or buying a commercial license" — [RF-DETR README licence note](https://github.com/roboflow/rf-detr).
- **YOLO CPU speed (OpenCV wiki, Intel i9, OpenCV / ONNX Runtime):**

  | Model | Latency |
  |---|---|
  | YOLO26n | 9.9 / 9.6 ms |
  | YOLO26n-seg | 17 / 15.9 ms |
  | YOLO26m-seg | 110 / 105 ms |
  | YOLOv8 | 12.4 / 13.0 ms |

  Source: [OpenCV wiki](https://github.com/opencv/opencv/wiki/OpenCV-5-DNN-Benchmarks). WasteBench measured YOLO26-s at 44.7 ms on a Xeon Silver 4314 — [WasteBench](https://arxiv.org/html/2611.39536).
- **D-FINE**: the repo is **Apache-2.0**, and HF `ustc-community/dfine-small-coco` is **apache-2.0** — [GitHub Peterande/D-FINE](https://github.com/Peterande/D-FINE) (GitHub/HF API).
- **DEIM (v1)**: the LICENSE says "DEIM is licensed under the Apache License" (Apache-2.0 text) — [GitHub Intellindust-AI-Lab/DEIM](https://github.com/Intellindust-AI-Lab/DEIM) (GitHub API).
- **DEIMv2**: the current LICENSE.md ("DEIMv2 License", © 2026) grants rights "solely for Non-Commercial Purposes … No rights are granted for Commercial Use". This explicitly covers model weights, SaaS, APIs and production deployment, with commercial licences available from shenxi@intellindust.com. It also notes that DEIMv2 incorporates **DINOv3** materials under their own licence. The licence file was changed in a commit dated **2026-08-24** ("docs: update license information") — [GitHub DEIMv2](https://github.com/Intellindust-AI-Lab/DEIMv2) (GitHub API licence text + commit history).
- **RT-DETR / RT-DETRv2**: `lyuwenyu/RT-DETR` is **Apache-2.0**, and HF `PekingU/rtdetr_v2_r18vd` is **apache-2.0** — [GitHub RT-DETR](https://github.com/lyuwenyu/RT-DETR) (GitHub/HF API). CPU: 118.6 ms with OpenCV / 99.9 ms with ONNX Runtime on Intel i9 and 313 / 244 ms on i7 (variant not stated) — [OpenCV wiki](https://github.com/opencv/opencv/wiki/OpenCV-5-DNN-Benchmarks).
- **LW-DETR**: **Apache-2.0** (no push since 2025-02) — [GitHub Atten4Vis/LW-DETR](https://github.com/Atten4Vis/LW-DETR) (GitHub API).
- **Fine-tuning payoff on waste**:
  - On ZeroWaste-f, fine-tuned detectors reach up to **51.6 mAP** (DETA Swin-L, Co-DETR Swin-L, Grounding DINO Swin-B). RT-DETR-L reaches 35.1 and YOLO11-L 34.0. Zero-shot was ≤13.5 — [Abid et al.](https://arxiv.org/html/2508.18799v1).
  - In WasteBench, **100 target images** let YOLO26-s recover **85–93% of in-domain accuracy** at Level 0 (77–81% at Level 1) — [WasteBench](https://arxiv.org/html/2611.39536).

### Inferences
- Since CircularNet is already RF-DETR-Seg, the most natural path for the 14 categories is a **fine-tuned RF-DETR-Seg (N/S/M) on Apache-2.0 weights**, exported to ONNX/OpenVINO INT8. That could be a separate head or an expanded 64-class model. This stays commercially clean and close to the current ~240 ms.
- Ultralytics YOLO26 is the fastest on CPU, but the AGPL "network use" clause applies to a server the app calls. Budget for an Ultralytics Enterprise licence if YOLO is preferred.
- **Do not adopt DEIMv2**, even though it was originally released openly. Anyone who pulled it before Aug 2026 should check which licence version they hold.
- The evidence shows that roughly 100 labelled site photos per category gives most of the in-domain accuracy. The SAM 3 or OWLv2 auto-labelling plus human review loop (Q1) is the cheapest way to get there.

### Gaps
- No CPU benchmarks were found for D-FINE, DEIM or LW-DETR specifically. RF-DETR's README latency column hardware was not captured.
- The earlier DEIMv2 licence (before 2026-08-24) was not retrieved, so it is unknown whether older copies remain Apache-2.0.
- The terms and pricing of Roboflow PML 1.0 and the Ultralytics Enterprise licence were not researched.

---

## Q4. Published results of CLIP / SigLIP / open-vocabulary detectors on waste datasets (zero-shot vs linear-probe / fine-tuned)

### Takeaway
Zero-shot works moderately well for **coarse whole-image material classification**: OpenCLIP ViT-L/14-336 reaches 76% on 6-class TrashNet. It is **weak for detection in cluttered waste scenes**: OWLv2 reaches 13.5 mAP on ZeroWaste even with LLM-tuned prompts, against 51.6 fine-tuned. A cheap **linear probe on frozen CLIP features raises TrashNet from ~72% to ~89%**, close to full fine-tuning. **No published zero-shot study** was found for the specific Indian-municipal categories: sanitary waste, sharps, medicines, PPE, garden waste or floor sweepings.

### Cited Findings
- **Mewada et al., "Zero-Shot Learning for Sustainable Municipal Waste Classification", *Recycling* 10(4):144, 21 Jul 2025 (MDPI, peer-reviewed)** — [MDPI](https://www.mdpi.com/2313-4321/10/4/144)
  - TrashNet, 2,527 images, 6 classes.
  - OpenCLIP zero-shot accuracy: RN50 62.29%, ViT-B/32 71.15%, ViT-L/14 74.40%, **ViT-L/14-336 76.30%**.
  - OWL-ViT used as an image classifier: OWLv1 28.29%; OWLv2 41.52% → 64.20%, rising as prompts went from a bare label to specific item descriptions (e.g. "crushed aluminum soda can").
  - The **"trash" (miscellaneous) class was worst**: 16.06% for ViT-L/14-336 and 0% for RN50. Glass was often predicted as plastic, and metal as plastic or glass.
- **UBKc/clip-atik-siniflandirma (GitHub, single author, NOT peer-reviewed)**: on TrashNet, CLIP ViT-B/32 zero-shot reached **71.77%**. **CLIP + logistic regression (linear probe) reached 89.45%**, against 89.97% for a fine-tuned YOLOv8n-cls. Turkish prompts collapsed to ~24% — [GitHub UBKc/clip-atik-siniflandirma](https://github.com/UBKc/clip-atik-siniflandirma) (search snippet; the author's profile gives a slightly different 88.92% linear-probe figure).
- **Abid, Muhammad & Khan, "Robust and Label-Efficient Deep Waste Detection", arXiv 2508.18799 (Aug 2025; the repo says BMVC 2025)** — [arXiv](https://arxiv.org/html/2508.18799v1), [code](https://github.com/h-abid97/robust-waste-detection)
  - ZeroWaste-f test mAP: OWLv2 ViT-L went from **7.3 with class-name prompts to 13.5 with GPT-4o-optimised prompts**; Grounding DINO Swin-B went from 7.0 to 12.4.
  - Fine-tuned: Grounding DINO Swin-B / DETA Swin-L / Co-DETR Swin-L **51.6**, RT-DETR-L 35.1, YOLO11-L 34.0.
  - Small-object AP of fine-tuned models was only 4.8–16.6.
- **WasteBench, arXiv 2611.39536 (29 Nov 2026; submitted to *Waste Management*)** — [arXiv](https://arxiv.org/html/2611.39536)
  - Six datasets: SortWaste, ZeroWaste-f, WaRP-D, TACO, UAVVaste and IWHR-Floater.
  - Zero-shot mean mAP@0.5:

    | Model | Level 0 (waste vs background) | Level 1 (5 materials) |
    |---|---|---|
    | OWLv2-Base | **0.424** | **0.193** |
    | Grounding DINO-Tiny | 0.299 | 0.130 |
    | YOLOE (literal labels / concrete-noun prompts) | 0.005 / 0.070 | 0.019 / 0.049 |
    | YOLO26-s fine-tuned in-domain (comparison) | 0.692 | 0.416 |

  - VLM F1@0.5 at Level 0: OWLv2-B 0.452, GDINO-T 0.313, Qwen3-VL-2B 0.249, Florence-2-B 0.172.
  - SAM 3, YOLO-World and CLIP were **not** evaluated.
- **Health-care waste (Nepal), arXiv 2508.07450 (2025)**: supervised only, with no zero-shot. YOLOv5-s reached 95.06% and EfficientNet-B0 93.22% on combined Medical Waste Dataset 4.0 plus a pharmaceutical/biomedical dataset. Classes include gloves, masks and syringes — [arXiv 2508.07450](https://arxiv.org/pdf/2508.07450) (search snippet).
- **Fraunhofer, "Evaluation of vision–language models for waste classification"**: according to the search snippet, GPT-4o was strongest zero-shot on TrashNet, and Tip-Adapter few-shot on CLIP consistently beat the zero-shot template ensemble. **Exact numbers could not be retrieved** (fetch timed out) — [Fraunhofer publica](https://publica-rest.fraunhofer.de/server/api/core/bitstreams/4367c274-e326-413e-b00c-d57bfc6b11b7/content).
- **Funk et al., EECSS 2025 (MVML 113)**: CLIP features plus a nearest-neighbour few-shot classifier ("VLM-NN") on TrashNet and a custom MultiWaste dataset. The numbers were not retrieved — [EECSS 2025 MVML_113](https://avestia.com/EECSS2025_Proceedings/files/paper/MVML/MVML_113.pdf) (search snippet only).
- Roboflow Universe hosts several small community medical-waste datasets (gloves, masks, syringes, 4–17 classes). They are not benchmarks — e.g. [Roboflow medical-waste](https://universe.roboflow.com/periysami/medical-waste).

### Inferences
- Expect whole-photo zero-shot accuracy in roughly the **60–80% range** for visually distinctive categories (garden leaves and branches, food waste, masks and gloves, blister packs, paint drums). Expect much lower accuracy for **catch-all classes** ("other wet waste", "other sanitary", "other special-care", "inerts/RDF/mixed"), by analogy with TrashNet's "trash" class at 0–16%. Those catch-alls should be handled by rules (low max-similarity → "mixed/other") or by few-shot training, not by prompts.
- The **linear-probe gain of about +17 points** on TrashNet suggests that collecting even **tens of labelled site photos per category** and training a logistic regression on frozen SigLIP 2 or PE-Core embeddings will likely beat any zero-shot setup. It costs almost nothing in CPU time.

### Gaps
- No published zero-shot or linear-probe results were found for **SigLIP / SigLIP 2, PE-Core, DINOv2/v3 or EVA-CLIP on any waste dataset**. Nor were any found for sanitary pads and diapers, sharps and needles, expired medicines, mercury thermometers, paint or pesticide containers, or Indian municipal waste photos.
- The Fraunhofer and EECSS numbers could not be verified.
- No study was found that compares zero-shot classifiers against detectors on phone photos of mixed piles. The available results are on TrashNet (single object, plain background) or on conveyor and litter datasets.

---

## Q5. Known weaknesses (small objects, clutter, calibration) and prompt-engineering tricks

### Takeaway
Open-vocabulary models degrade sharply on **small objects** and **dense clutter**, and on **deformable, transparent or reflective** items. They are also **very sensitive to prompt wording**. Descriptive, concrete, LLM-generated prompts give large gains: about +6 mAP on ZeroWaste, and up to 14× for YOLOE. Non-English prompts can collapse accuracy on English-trained CLIPs. Several models give no usable confidence scores.

### Cited Findings
- **Small objects**: recall rises with object size on 5 of 6 WasteBench datasets. On TACO, the smallest size tercile reaches **0.257 recall vs 0.713** for the largest — [WasteBench](https://arxiv.org/html/2611.39536). Fine-tuned ZeroWaste models get only 4.8–16.6 small-object AP — [Abid et al.](https://arxiv.org/html/2508.18799v1).
- **Clutter and density**: recall falls with scene density on 5 of 6 datasets — [WasteBench](https://arxiv.org/html/2611.39536). On ZeroWaste, "occluded items remain challenging" for OWLv2 and Grounding DINO, and frames often hold more than 15 objects — [Abid et al.](https://arxiv.org/html/2508.18799v1).
- **Material confusions**: metal has over 50% misclassification. Soft plastic is confused with cardboard (YOLO-World: 65%). Paper and conveyor textures are mislabelled as cardboard at 60–83% rates — [Abid et al.](https://arxiv.org/html/2508.18799v1). On TrashNet, glass is predicted as plastic, and metal as plastic or glass — [Mewada et al.](https://www.mdpi.com/2313-4321/10/4/144).
- **Prompt engineering**:
  - GPT-4o iteratively enriched class prompts with material and context cues (e.g. "flexible plastic bag"), tuned on a validation set. This gave +6.2 mAP for OWLv2 and +5.4 for Grounding DINO — [Abid et al.](https://arxiv.org/html/2508.18799v1).
  - YOLOE improved from 0.005 to 0.070 mAP@0.5 when literal taxonomy labels were replaced with concrete nouns such as "plastic bottle" and "cardboard box" — [WasteBench](https://arxiv.org/html/2611.39536).
  - OWLv2 TrashNet accuracy rose from 41.5% to 64.2% as prompts moved from bare labels to specific item descriptions — [Mewada et al.](https://www.mdpi.com/2313-4321/10/4/144).
- **Language**: Turkish prompts on CLIP ViT-B/32 dropped TrashNet accuracy to ~24% — [UBKc GitHub](https://github.com/UBKc/clip-atik-siniflandirma) (not peer-reviewed). SigLIP 2 is explicitly multilingual — [SigLIP 2 model card](https://huggingface.co/google/siglip2-base-patch16-224). MetaCLIP 2 is multilingual but CC-BY-NC — [HF](https://huggingface.co/facebook/metaclip-2-worldwide-huge-quickgelu).
- **Scores and calibration**: VLM-style detectors (Florence-2, Qwen3-VL) "give no confidence scores", so WasteBench could only report F1 for them — [WasteBench](https://arxiv.org/html/2611.39536). YOLOE's README advises setting "a smaller confidence threshold" if objects are missed, which implies that thresholds have to be tuned per prompt — [YOLOE README](https://github.com/THU-MIG/yoloe).
- **SAM 3** adds a "presence token" to better separate prompts that are present from those that are absent (it uses negative phrases during training). This is relevant to false positives on prompts with no matching object — [sam3 README](https://github.com/facebookresearch/sam3).
- **RF-DETR test-time augmentation** (shift and zoom, added in recent releases) produces "confidence scores that change less when objects move by a few pixels" — [RF-DETR CHANGELOG](https://github.com/roboflow/rf-detr/blob/develop/CHANGELOG.md).

### Inferences
- **Needles and syringes, thermometers, and single tablets** are small, thin and often transparent or reflective. They are the worst case for all of these models. Ask operators to photograph them **close-up and singly**, and consider image tiling, which multiplies CPU time.
- **Prompt recipe** for the 14 categories:
  - Write several concrete English noun phrases per category. Examples: "used sanitary pad", "soiled diaper", "disposable face mask", "nitrile glove", "PPE coverall", "hypodermic syringe with needle", "blister pack of tablets", "medicine bottle", "paint bucket", "pesticide can", "pile of dry leaves and twigs", "food scraps", "floor sweepings dust and debris", "construction rubble".
  - Average the text embeddings per category (a prompt ensemble).
  - Use LLM-expanded descriptions tuned on a small validation set.
  - Keep "other/mixed" categories as a fallback triggered by low similarity, not as a prompt.
- **Hindi prompts**: only consider them with SigLIP 2 (Apache, multilingual), and validate against English. Do not use them on OpenAI or LAION CLIP, given the collapse seen with Turkish.
- **Calibration**: CLIP/SigLIP similarities and OWL/GDINO box scores are not probabilities. Fit per-class thresholds, or temperature/Platt scaling, on a labelled site validation set before letting the app auto-accept a label. Low-confidence photos should route to manual selection.

### Gaps
- No primary source was found that quantifies CLIP calibration error on waste, or that measures prompt-ensemble gains for SigLIP 2 or PE on waste.
- No evidence was found on Hindi or other Indic-language prompts for any vision-language model on waste.

---

## Q6. Shortlist against the deployment constraints (commercial, self-hosted in India, 28-core CPU, ≤6 s, one label per photo)

### Takeaway
Best near-term fit:
- A **SigLIP 2 or PE-Core zero-shot classifier** (Apache-2.0, ~25–90 ms CPU) as a router for the 14 missing categories, run alongside CircularNet.
- Optionally, **OWLv2-Base** (Apache-2.0, ~1–1.7 s CPU) when boxes are wanted for those categories.

Use **SAM 3** (commercial OK, 6–20 s CPU encoder) only offline for auto-labelling. Then fine-tune **Apache-licensed RF-DETR-Seg** for the long-term production model.

### Cited Findings (summary table; sources as cited in Q1–Q3)

| Model | Code licence | Weights licence | Commercial self-host? | CPU evidence | ONNX/OpenVINO | Waste zero-shot evidence |
|---|---|---|---|---|---|---|
| OWLv2 (B/L) | Apache-2.0 ([scenic](https://github.com/google-research/scenic)) | Apache-2.0 ([HF](https://huggingface.co/google/owlv2-base-patch16-ensemble)) | Yes | 0.7–1.7 s (i9/AMD/Xeon); 2.8–3.8 s (i7) ([OpenCV wiki](https://github.com/opencv/opencv/wiki/OpenCV-5-DNN-Benchmarks), [WasteBench](https://arxiv.org/html/2611.39536)) | ONNX yes (OpenCV wiki) | Best open-vocabulary detector: 0.424 / 0.193 mAP50 (WasteBench); 13.5 mAP on ZeroWaste |
| Grounding DINO (orig.) | Apache-2.0 | Apache-2.0 (HF) | Yes | 1.7–4.5 s ([OpenCV wiki](https://github.com/opencv/opencv/wiki/OpenCV-5-DNN-Benchmarks)) | ONNX yes | 0.299 / 0.130 (T); 12.4 mAP on ZeroWaste (B) |
| MM-Grounding-DINO | Apache-2.0 | Apache-2.0 (HF) | Yes | not found | not verified | none found |
| Grounding DINO 1.5/1.6, DINO-X | client only | **API-only** | No (cloud API) | n/a | n/a | none found |
| T-Rex2 | IDEA License 1.0 | **non-commercial** | No | n/a | n/a | none |
| YOLO-World v1/v2/v2.1 | **GPL-3.0** | **GPL-3.0** | Legal review needed | not found | ONNX yes | weak on ZeroWaste (soft plastic → cardboard 65%) |
| YOLOE | **AGPL-3.0** | **AGPL-3.0** (+ Apple research-only MobileCLIP text encoder) | No (without licence) | not found (T4 GPU FPS only) | ONNX yes | 0.005–0.070 mAP50 (WasteBench) |
| Florence-2 B/L | MIT | MIT | Yes | "several seconds" (qualitative) | not verified | F1 0.172 (WasteBench) |
| SAM 3 / 3.1 | SAM License | SAM License (gated) | Yes, with restrictions (trade/military/nuclear, no reverse engineering) | encoder 6.2–7.8 s (i9), 16–20 s (i7) | third-party ONNX encoder exists | none found |
| APE | Apache-2.0 | not checked | Unknown | not found | not verified | none |
| OpenCLIP LAION/DataComp | MIT | MIT | Yes | not found directly (similar to SigLIP) | yes (common) | TrashNet 71–76% zero-shot |
| SigLIP / SigLIP 2 | Apache-2.0 | Apache-2.0 | Yes | 24–91 ms | ONNX yes | none found |
| PE-Core T/S/B/L/G | Apache-2.0 | Apache-2.0 | Yes | not found | not verified | none found |
| EVA-CLIP | MIT | MIT / Apache-2.0 tags | Yes (tags differ by repo) | not found | not verified | none found |
| MobileCLIP / MobileCLIP2 | MIT | **Apple AMLR, research-only** | **No** | not found | — | none |
| MetaCLIP / MetaCLIP 2 | CC-BY-NC-4.0 | **CC-BY-NC-4.0** | **No** | — | — | none |
| DINOv2 | Apache-2.0 | Apache-2.0 | Yes | 21–72 ms | ONNX yes | none |
| DINOv3 | DINOv3 License | DINOv3 License (gated) | Yes, with restrictions (as SAM) | 14–35 ms | ONNX yes | none |
| RF-DETR N/S/M/L + all Seg | Apache-2.0 | Apache-2.0 | Yes | S: 133.5 ms (Xeon 4314) | ONNX, OpenVINO, INT8 PTQ | fine-tuned only |
| RF-DETR A/F/P/XL/2XL | Apache-2.0 | **PML 1.0** | Enterprise add-on | — | same | — |
| Ultralytics YOLOv8/11/26 | **AGPL-3.0** | **AGPL-3.0** | Enterprise licence | 26-s 44.7 ms; 26n-seg ~16 ms | ONNX, OpenVINO | fine-tuned only |
| D-FINE | Apache-2.0 | Apache-2.0 (HF) | Yes | not found | not verified | — |
| DEIM v1 | Apache-2.0 | (assumed same; not checked) | Likely yes | not found | — | — |
| DEIMv2 | **Non-commercial** (since 2026-08-24) | **Non-commercial** | **No** | — | — | — |
| RT-DETR / v2 | Apache-2.0 | Apache-2.0 (HF) | Yes | ~100–120 ms (i9), 244–313 ms (i7) | ONNX yes | 35.1 mAP fine-tuned on ZeroWaste |
| LW-DETR | Apache-2.0 | not checked | Likely yes | not found | — | — |

### Inferences
- **Phase (a), zero-shot now.** Add a SigLIP 2 (or PE-Core-B/L) image-level classifier with prompt ensembles for the 14 categories. Run it in parallel with CircularNet, which adds well under 100 ms. If boxes are needed, run OWLv2-Base only when the classifier routes a photo to one of the 14 categories, so the ~1–1.7 s cost is paid only on those photos and stays under 6 s.
- **Phase (b), few-shot and fine-tune.**
  1. Collect site photos.
  2. Auto-label them with SAM 3 text prompts (offline, on a GPU) or OWLv2.
  3. Have humans review the labels.
  4. Train a linear probe on frozen SigLIP 2 / PE / DINOv2 embeddings for the image label.
  5. Fine-tune RF-DETR-Seg (Apache sizes) for boxes and masks.
  6. Export to OpenVINO INT8 for CPU.
- The licences that **flip from usable to unusable on small details** are:
  - DEIMv2 (re-licensed in 2026);
  - RF-DETR sizes split between Apache and PML;
  - MobileCLIP hidden inside YOLOE;
  - MetaCLIP 2 (NC), despite Meta's other models being commercial-friendly;
  - SAM 3 and DINOv3 being custom licences with field-of-use bans (a "nuclear industries" clause), not OSI licences.

  Each of these needs a line in the legal review.

### Gaps
- The 28-core server's own CPU model, AVX-512/AMX support and OpenVINO speed-ups are unknown. Every CPU figure above is from other hardware and should be re-benchmarked locally (OWLv2-B, MM-GDINO-T, SigLIP2-B/so400m, PE-Core-B/L, RF-DETR-Seg-N/S INT8).
- The weight licences of APE, LW-DETR and DEIM v1 were not individually checked.
