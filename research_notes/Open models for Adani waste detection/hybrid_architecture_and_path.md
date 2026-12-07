# Hybrid architectures, calibration, few-shot adaptation, human-in-the-loop and distillation: the fastest path from poor zero-shot to production accuracy for Adani waste classification

Scope note: these notes were researched on 2026-12-03 within a limited tool budget (about 14 web calls). Items marked **[fetched]** were read from the primary source in this session. Items marked **[recalled, not re-fetched]** come from well-known papers that I did not re-open in this session. The arXiv IDs and headline claims are standard, but the report writer should treat their exact numbers as needing a quick check before quoting them as precise figures. Wilson confidence intervals in section 5 were computed in this session.

---

## 1. What accuracy gains come from moving zero-shot CLIP/SigLIP to a linear probe or few-shot method (5, 10, 50 images per class), especially on waste or domain-shifted data?

### Takeaway
On waste data, zero-shot CLIP is mediocre: about 72% on 6-class TrashNet, and only 7–12 mAP for open-vocabulary detectors on the cluttered ZeroWaste set. A simple logistic-regression probe on frozen CLIP features overtakes zero-shot at about 8–16 images per class and reaches about 85% at 32 per class and about 89% at ~300 per class, the same as a fine-tuned YOLO classifier. Training-free Tip-Adapter with 10 images per class adds about +8 macro-F1 points over zero-shot on household-waste datasets. The gains are largest on domain-shifted or specialised data (EuroSAT +33 to +45 points) and smallest on generic data (ImageNet +2 to +5 points).

### Cited Findings
**Waste-specific results**
- TrashNet (6 classes, 2,527 images, 1,769 train / 379 test), CLIP ViT-B/32 **[fetched]**:
  - Zero-shot with an English template ensemble: **71.77%**. A single English template: 71.24%. Turkish prompts: **24.01%** (prompt language and wording matter a lot).
  - CLIP features + logistic regression on all 1,769 training images: **89.45%**, against a fine-tuned YOLOv8n-cls at **89.97%** and HOG+SVM at 70.45%.
  - Few-shot logistic regression (mean ± SD over 10 draws): 1-shot 47.5±6.3%, 2-shot 58.2%, 4-shot 68.0%, **8-shot 72.9±3.8%, 16-shot 80.2±1.6%, 32-shot 85.3±1.2%**. The author notes "zero-shot outperforms few-shot up to about 8 images per class".
  - The "trash/other" class was weakest zero-shot (~15%: 8 of 20 called paper, 6 called plastic). Glass→plastic was the most common confusion for both CLIP and YOLO. Feature extraction took about 2 min on CPU.
  - Source: [UBKc/clip-atik-siniflandirma (GitHub)](https://github.com/UBKc/clip-atik-siniflandirma). This is a single-author repo, not peer reviewed. The author's profile page gives 88.92% for the probe, and the README explains the change by a re-tuned C value.
- "Evaluation of vision–language models for waste classification: Zero- and few-shot with a training-free Tip-Adapter" (ScienceDirect, 2026; Fraunhofer authors) **[search snippet only; full text timed out]**:
  - Covers four household-waste datasets.
  - Training-free Tip-Adapter with **10 labelled images per class raises macro-F1 by 8.1 points** over the zero-shot VLM baseline.
  - Prompt ensembles (templates + synonyms) strengthen zero-shot.
  - GPT-4o is strongest zero-shot on TrashNet and improves further with a few examples, "but at infeasible computational cost for industry-scale inference".
  - Source: [ScienceDirect S2772912526000084](https://www.sciencedirect.com/science/article/pii/S2772912526000084); [Fraunhofer preprint](https://publica-rest.fraunhofer.de/server/api/core/bitstreams/4367c274-e326-413e-b00c-d57bfc6b11b7/content).
- Construction and demolition plastics by resin type (Waste Management, July 2025): best VLM **70.15% zero-shot → 85.07% with multimodal few-shot** — [ScienceDirect S0956053X25002260](https://www.sciencedirect.com/science/article/pii/S0956053X25002260) **[search snippet only]**.
- "Enhancing waste recognition with vision-language models" (Waste Management 2025, CDU) exists — [PDF](https://researchers.cdu.edu.au/files/129250152/1-s2.0-S0956053X25003502-main.pdf) **[not read; listed for the writer]**.
- ZeroWaste, a real MRF conveyor dataset, BMVC 2025, Abid, Muhammad & Khan, "Robust and Label-Efficient Deep Waste Detection" **[fetched abstract + search snippet]**:
  - Zero-shot open-vocabulary detectors (Grounding DINO, OWLv2, YOLO-World) perform poorly with class-name prompts.
  - LLM-optimised prompts help: Grounding DINO went from **7.0 → 12.4 mAP**. Metal and soft plastic stayed hard.
  - Fine-tuned transformer detectors set a **51.6 mAP** baseline.
  - Ensemble-fused soft pseudo-labels on the unlabelled ZeroWaste-s subset gave gains that "surpass fully supervised training".
  - Source: [arXiv:2508.18799](https://arxiv.org/abs/2508.18799).

**General few-shot results (backbone papers)**
- Tip-Adapter (ECCV 2022), ImageNet, CLIP RN50, Table 2 **[fetched]**:
  - Zero-shot 60.33%.
  - Linear-probe CLIP: 22.17 / 31.90 / 41.20 / 49.52 / **56.13%** at 1/2/4/8/16 shots. It still trails zero-shot at 16 shots on ImageNet.
  - CoOp: 57.15 → **62.95%**.
  - Tip-Adapter (training-free): 60.70 → **62.03%**.
  - Tip-Adapter-F: 61.32 → **65.51%** at 16 shots.
  - Training cost, 16-shot ImageNet on one RTX 3090: linear probe 13 min, CoOp 200 epochs / **14 h 40 min**, Tip-Adapter 0, Tip-Adapter-F 20 epochs / 5 min.
  - On EuroSAT, a domain-shifted dataset, Tip-Adapter gains **+33.02 points** over zero-shot. Flowers102 gains +23.87.
  - Source: [arXiv:2207.09519](https://ar5iv.labs.arxiv.org/html/2207.09519).
- CoOp abstract: with 16 shots the average gain over hand-crafted prompts across 11 datasets is "around 15%", and the largest gain is over 45% (EuroSAT) — [arXiv:2109.01134](https://arxiv.org/abs/2109.01134) **[recalled, not re-fetched]**. CoCoOp later showed CoOp prompts overfit to seen classes and generalise worse to unseen ones — [arXiv:2203.05557](https://arxiv.org/abs/2203.05557) **[recalled]**.
- CLIP paper **[recalled, not re-fetched]** — [arXiv:2103.00020](https://arxiv.org/abs/2103.00020):
  - Zero-shot CLIP matches roughly a 4-shot linear probe on the same features, averaged across datasets.
  - Zero-shot is weak on specialised or abstract tasks (satellite, medical patches, counting).
  - A full linear probe on CLIP features beats zero-shot on most of the 27 datasets.
- DINOv2 **[recalled]** — [arXiv:2304.07193](https://arxiv.org/abs/2304.07193):
  - Frozen DINOv2 features with only a linear head (ViT-g/14) reach about 86% ImageNet top-1; k-NN is a few points lower.
  - The authors position frozen features as competitive with fine-tuning on fine-grained benchmarks.
  - DINOv2 has no text encoder, so it cannot do zero-shot. It suits k-NN or linear probes once labels exist.
- "Are foundation models for computer vision good conformal predictors?" — [arXiv:2412.06082](https://arxiv.org/html/2412.06082v3) **[fetched]**: 16-shot adaptation of CLIP (CoOp, CLAP, KgCoOp) roughly halves conformal set sizes in-distribution (LAC 5.29 → 2.07), but helps only marginally out of distribution.

### Inferences
- For this app's ~34 categories, expect a CLIP/SigLIP-family zero-shot baseline in the 55–75% top-1 range on clean photos. Indian site photos are mixed, dirty and wet, so the real figure will likely be lower.
- On waste data, the TrashNet curve suggests a linear or logistic probe on frozen embeddings needs about **10–20 images per class to beat zero-shot**, about **30–50 per class to reach ~85%**, and a few hundred per class to match a fine-tuned small CNN.
- Tip-Adapter (training-free cache) or a zero-shot-initialised linear probe ("ZSLP"/CLAP-style) closes the low-shot gap, so the model never does worse than zero-shot at 1–8 shots.
- Practical order:
  1. Zero-shot with prompt ensembles of Indian-context synonyms ("biomedical sharps", "used sanitary pad", "construction debris/inerts", "floor sweepings").
  2. Tip-Adapter-style cache built from the first 5–10 confirmed photos per class.
  3. Logistic regression on frozen SigLIP/DINOv2 embeddings once there are about 30+ per class. This trains in seconds on CPU.
  4. Optionally fine-tune a small classifier once there are hundreds per class.
- Prompt-tuning methods (CoOp) cost the most to train for the least gain over a simple probe, and they generalise worse to new classes. They are not worth it for a small team on CPU.

### Gaps
- I could not open the full Fraunhofer/ScienceDirect waste VLM paper (timeouts). Per-dataset zero-shot and few-shot tables, the models tested (whether SigLIP was included) and the shot sweep are unverified beyond "+8.1 macro-F1 at 10 shots".
- I found no published few-shot results on **Indian** waste photos or on the specific hazardous, biomedical and sanitary categories (sharps, medicines, sanitary waste, PPE).
- I found no head-to-head published SigLIP vs CLIP vs DINOv2 linear-probe comparison on waste data.

---

## 2. How have waste and recycling companies and research groups structured their models and data loops? Any published numbers?

### Takeaway
Commercial players (Greyparrot, CircularNet) use closed-set detection or segmentation trained on their own conveyor imagery, with fine-grained taxonomies (material × form × colour/grade). They grow the taxonomy as data from deployed units accumulates. They publish volume and accuracy claims, not methods. No vendor documents an open-vocabulary fallback. Academic work shows the same pattern: fine-tuning on in-domain data beats zero-shot by a wide margin, and pseudo-labelling unlabelled in-domain images adds more.

### Cited Findings
- **Google CircularNet** (TensorFlow Model Garden `waste_identification_ml`) **[fetched]**:
  - The README now says it "is built using RF-DETR, a vision transformer model that includes both object detection and instance segmentation", for "identification of recyclables on conveyor belts".
  - Labels combine **material type** (incl. resin: HDPE, PET, LDPE) and **material form** (cup, bottle, bag), e.g. "Plastics-PET_Bottle".
  - Weights ship as `CircularNet_Segmentation_Model_v1.zip` (ONNX). The full docs (camera selection, deployment, dashboard) live under `circularnet-docs/`.
  - The README does not state class count, training-data size or source, licence, or limitations.
  - Source: [tensorflow/models waste_identification_ml](https://github.com/tensorflow/models/tree/master/official/projects/waste_identification_ml).
  - An earlier README mirror described a Mask R-CNN/ResNet version — [gitea mirror](https://gitea.cncfstack.com/tensorflow/models/src/branch/master/official/projects/waste_identification_ml) — so the architecture changed over time.
- **Greyparrot**:
  - 2021 post claims "average recognition accuracy of 95%+", "over 50 material categories" and "100+ million images" across the UK, Europe, Asia and Africa — [Greyparrot 2021 blog](https://www.greyparrot.ai/resources/blog/2021-achievements) **[search snippet]**.
  - May 2023 post **[fetched]**:
    - The library grew from **49 to 67 categories**, including **38 plastic categories** split by polymer, colour, clear/coloured and food/non-food grade.
    - It adds object/use classes (e.g., coffee-cup lid, metallised film) plus batteries, WEEE, face masks and fabric.
    - "25 billion waste objects analysed". The dataset "grows with each monitoring unit installed". Construction and demolition classes were in development.
    - No precision/recall is given and the annotation process is not described.
    - Source: [Greyparrot blog](https://www.greyparrot.ai/resources/blog/waste-data-recognition).
  - Later secondary coverage reports >111 categories at ">95%" and "100 billion items" (Deepnest) — [dontwasteit.hu](https://dontwasteit.hu/en/greyparrots-deepnest-ai-analyzes-100-billion-waste-items-to-bridge-the-intelligence-gap/). This is secondary and vendor-sourced, and the category counts conflict between pages.
- **AMP Robotics, ZenRobotics, Recycleye**: I found no primary technical disclosure of dataset size, architecture or data-loop numbers in this session. Aggregator pages exist (e.g., [CB Insights](https://www.cbinsights.com/company/amp-robotics)) but carry no technical content.
- **Academic**:
  - ZeroWaste BMVC 2025: zero-shot OVD gives 7–12 mAP, a fine-tuned detector 51.6 mAP, and ensemble pseudo-labels on unlabelled in-domain data beat fully supervised training — [arXiv:2508.18799](https://arxiv.org/abs/2508.18799).
  - A Groningen MSc thesis compared YOLO-NAS, Grounding DINO, YOLO-World and SAM on solid waste. It found YOLO-World/Grounding DINO medium to high and SAM high (qualitative) — [RUG thesis](https://fse.studenttheses.ub.rug.nl/33537/1/mAI2024CharisisAS.pdf) **[search snippet]**.

### Inferences
- CircularNet's domain (dry recyclables on MRF belts, material×form taxonomy) differs on two axes from the Adani photos: scene (handheld or site photos, piles, bags, mixed waste) and taxonomy (34 regulatory categories, including wet, hazardous and biomedical waste). That explains the 63% "wrongly claims a supported category" rate on unsupported waste. A closed-set detector has no "none of the above" output and will map anything to its nearest known class.
- The industry pattern is a closed-set model + proprietary in-domain data + a taxonomy that grows over time. The Adani audit table (model suggestion vs operator choice) is exactly the data asset that gives vendors their advantage. The architecture should be designed so that those confirmations directly become training data.

### Gaps
- No published accuracy figure for CircularNet on any benchmark was found. Its class list (50 classes) and training-data description were not visible in the README fetched.
- No vendor discloses how it handles out-of-taxonomy items, label noise from operators, or retraining cadence.

---

## 3. Best practice for routing and fusion: when to trust the closed-set detector, when to defer to an open-vocabulary model, handling "mixed" photos, open-set rejection, and calibrated top-k suggestions for the operator UI

### Takeaway
The best-supported design is not a confidence-gated cascade on CircularNet's raw scores, because those scores did not separate right from wrong. Instead:
- Make an image-level classifier over **all 34 categories** (frozen SigLIP/CLIP embedding + zero-shot text prototypes, later a probe) the primary decision maker.
- Treat CircularNet's detections as an **auxiliary feature or evidence source** (e.g., "detector found ≥N PET bottles → boosts the plastic categories").
- Calibrate the fused score with temperature scaling on operator-confirmed data.
- Present a **conformal prediction set / top-k list** rather than a single answer.
- Add an explicit abstain or "other/unsure" path when the set is large or the max score is low.

### Cited Findings
**Calibration**
- Modern deep nets are overconfident. **Temperature scaling** (one scalar fit on a held-out set) is the simplest and most effective post-hoc calibration — [Guo et al. 2017, arXiv:1706.04599](https://arxiv.org/abs/1706.04599) **[recalled]**.
- On ImageNet with CLIP ViT-B **[fetched]**:
  - Temperature scaling at T=1.1 cut ECE from 2.70 to 1.63 (×10⁻²).
  - It made adaptive conformal sets larger (APS 9.50 → 11.11) and barely changed LAC (3.03 → 3.01) and RAPS (3.73 → 3.53).
  - Source: [arXiv:2412.06082](https://arxiv.org/html/2412.06082v3).

**Conformal prediction sets**
- At α=0.1 on ImageNet with CLIP ViT-B, all three methods hit 0.900 marginal coverage **[fetched]**:
  - LAC: average set size **3.03**.
  - RAPS: average set size **3.73**.
  - APS: average set size **9.50**, but the best class-conditional coverage.
  - Under domain shift, APS keeps coverage but its sets grow, while RAPS loses coverage.
  - Recommendation: APS where errors are costly, LAC/RAPS where small sets matter. ViT foundation models are more robust under shift than CNNs.
  - Source: [arXiv:2412.06082](https://arxiv.org/html/2412.06082v3).
- Split conformal prediction needs only an exchangeable labelled calibration set and gives a finite-sample guarantee that the true class is in the set with probability ≥1−α. Practical guidance is a calibration set of roughly 1,000 points so realised coverage stays close to the target — [Angelopoulos & Bates, "A Gentle Introduction to Conformal Prediction", arXiv:2107.07511](https://arxiv.org/abs/2107.07511) **[recalled; exact "~1,000" guidance should be verified]**. RAPS — [arXiv:2009.14193](https://arxiv.org/abs/2009.14193) **[recalled]**.
- Conformal for zero-shot CLIP **[search snippets]**:
  - A few-shot adapted model can break exchangeability between calibration and test scores. Conf-OT (transductive) is proposed — [arXiv:2505.24693](https://arxiv.org/abs/2505.24693v1).
  - Calibration sets can be bootstrapped from web images retrieved with the prompt text — [arXiv:2310.09926](https://arxiv.org/pdf/2310.09926.pdf).

**Selective classification and open-set rejection**
- Selective classification (abstain when confidence < threshold, chosen to guarantee a target risk at a given coverage) — [Geifman & El-Yaniv 2017, arXiv:1705.08500](https://arxiv.org/abs/1705.08500) **[recalled]**.
- The max-softmax-probability baseline for detecting misclassified or out-of-distribution inputs — [Hendrycks & Gimpel, arXiv:1610.02136](https://arxiv.org/abs/1610.02136) **[recalled]**.
- Open-set recognition performance correlates strongly with closed-set accuracy. A well-trained closed-set classifier using the max-logit score is a strong open-set baseline — [Vaze et al., ICLR 2022, arXiv:2110.06207](https://arxiv.org/abs/2110.06207) **[recalled]**. This implies that improving the base classifier (via the probe) is the main lever for rejection quality too.

**Open-vocabulary and open-world detectors as fallback**
- YOLO-UniOW notes that unknown categories are usually suppressed as background by closed-set detectors. It adds a wildcard "unknown" class — [arXiv:2412.20645](https://arxiv.org/html/2412.20645v1) **[search snippet]**.
- Grounding DINO's two-stage design "precludes real-time operation". YOLO-World is faster but still needs the text encoder to update its vocabulary — [MDPI AI 7(305)](https://mdpi-res.com/d_attachment/ai/ai-07-00305/article_deploy/ai-07-00305.pdf) **[search snippet]**.
- On waste, zero-shot open-vocabulary detectors reach only 7–12 mAP on ZeroWaste even with LLM-optimised prompts — [arXiv:2508.18799](https://arxiv.org/abs/2508.18799).
- No published hybrid "closed-set waste detector + open-vocabulary detector fallback" system was found (search result summary, this session).

**The Adani measurement itself**
- 3 correct of 9 suggestions at >90% confidence has a Wilson 95% CI of **12%–65%**. The overall 36% (≈43/120) has a 95% CI of **28%–45%** (computed this session). The evidence that CircularNet's scores are uncalibrated for this domain is strong, but the per-bin numbers are imprecise.

### Inferences
**Recommended routing**, since only one category per photo is needed and the operator always confirms:
1. Compute one SigLIP (or CLIP) image embedding for the whole photo. Optionally also embed 2–5 crops: the CircularNet boxes, or simple centre and quadrant crops, to handle "mixed" photos.
2. Score all 34 categories with (a) zero-shot text prototypes from prompt ensembles and, as data arrives, (b) a Tip-Adapter cache or logistic-regression head on confirmed images.
3. Run CircularNet in parallel only if the latency budget allows. Convert its detections into category-evidence features (count and max score per mapped category, plus area fraction). Feed them into a small fusion model (logistic regression or gradient boosting) **learned from the audit table**, instead of hand-set gates. Until audit data exists, use a simple rule: boost the classifier's probability for a CircularNet-mapped category only if both agree.
4. Calibrate the fused output with temperature scaling. Then use split conformal prediction (LAC/RAPS at α≈0.1) on operator-confirmed data to decide how many suggestions to show: show 1 if the set is a singleton, up to 3–5 otherwise. If the set is very large, show a "browse all categories" path, which is effectively abstention.
5. Make an explicit "Others / mixed / unsure" option first-class in the UI.
6. For mixed photos, use either a multi-label head (sigmoid) over the 34 categories, or a "dominant category + secondary flags" rule from crop-level votes weighted by area. The app needs one label, so define a labelling policy (e.g., "dominant by volume", or "most hazardous present wins" for biomedical/sharps). Encode that same policy in both the UI guidance and the evaluation.

**Safety asymmetry**: hazardous classes (sharps, medicines, thermometers, chemical cans, biomedical/sanitary) deserve class-specific thresholds or always-in-set rules (Mondrian / class-conditional conformal). Missing them costs more than a false alarm.

**Do not route on CircularNet's own confidence** until it has been recalibrated on in-domain data. The 120-photo study shows it is non-informative here.

An open-vocabulary detector (Grounding DINO / OWLv2) as an online fallback is probably not worth its CPU latency for the product's image-level need. Its better use is offline, in auto-labelling (section 6).

### Gaps
- No published study measures routing thresholds between a closed-set waste detector and a VLM. Thresholds must be learned from Adani's own audit data.
- CPU latency figures for SigLIP / Grounding DINO on a 28-core server were not measured in this session. As rough expectation only: a ViT-B image encoder forward pass on a modern multi-core CPU is typically sub-second, and Grounding DINO (Swin-T) several seconds. Both need benchmarking.
- The exact calibration-set size guidance from Angelopoulos & Bates was not re-verified.

---

## 4. Image-level classification vs detection when the product needs one category per photo

### Takeaway
Use **image-level classification as the primary model** (frozen-embedding probe, later a fine-tuned small classifier). Image-level labels are exactly what the operator audit table produces, need no box annotation, and run cheaply on CPU. Waste studies show a classifier on frozen CLIP features matches a fine-tuned YOLO classifier. Keep detection (CircularNet or a later distilled RF-DETR/YOLO) only as an optional evidence source or for per-object counts, and only train a new detector once box labels can be auto-generated.

### Cited Findings
- On TrashNet, a frozen CLIP ViT-B/32 + logistic regression (89.45%) is within 0.5 point of a fine-tuned YOLOv8n-cls (89.97%), and feature extraction takes about 2 min on CPU for ~2.5k images — [UBKc repo](https://github.com/UBKc/clip-atik-siniflandirma) **[fetched]**.
- Detection on real waste scenes is hard even when fine-tuned: 51.6 mAP on ZeroWaste with transformer detectors. Zero-shot open-vocabulary detection reaches 7–12 mAP — [arXiv:2508.18799](https://arxiv.org/abs/2508.18799).
- The Roboflow Autodistill check found Grounding DINO struggled on dense scenes and on multi-class trash (TACO). A single "trash" prompt missed items, and taxonomy-specific prompts did better — [Roboflow blog, June 2023](https://roboflow.com/blog/ai-vs-human-labeled-data) **[fetched]**.

### Inferences
- Labels already arrive at image level (one category per photo). Training a detector would need box annotation that the operator flow does not produce, so detection adds labelling cost with no direct product benefit.
- Several of the 14 unsupported categories are not "objects": sweepings, inerts/RDF, horticulture, mixed food waste. They are textures or scenes, which suits image-level classification better than box detection.
- Keep CircularNet in the pipeline initially for its strengths (fine-grained dry-recyclable discrimination, e.g., PET vs HDPE). Feed it into the fusion layer, and retire it if the audit data shows the fusion weight on its features is near zero.

### Gaps
- No published waste study directly compares image-level classifiers with detectors aggregated to image level on the same "one label per photo" task.

---

## 5. Active learning / human-in-the-loop with operator confirmations, evaluation design (test-set size and confidence intervals) and production metrics

### Takeaway
Treat every operator confirmation as a label. Retrain a cheap frozen-embedding head frequently (daily or weekly). Prioritise human review of low-margin, large-conformal-set and disagreement cases. Hold out a **fixed, stratified, independently double-checked test set**.
- Per-class test sizes: ~30 images per class gives only about ±14 points of uncertainty at 80% accuracy. ~100 per class gives about ±8 points. ~400 overall gives about ±4 points.
- Production KPIs: top-1 acceptance rate, top-k hit rate, override rate per category, coverage vs accuracy of auto-accepted suggestions, and conformal set size and empirical coverage. Track all of them by site and month to catch drift.

### Cited Findings
**Wilson 95% confidence intervals** (computed this session with the standard Wilson score formula):

| Test images | True accuracy 80% → 95% CI | True accuracy 90% → 95% CI | True accuracy 50% → 95% CI |
|---|---|---|---|
| 20 | 58%–92% | 70%–97% | 30%–70% |
| 30 | 63%–91% | 74%–97% | 33%–67% |
| 50 | 67%–89% | 79%–96% | 37%–63% |
| 100 | 71%–87% | 83%–95% | 40%–60% |
| 200 | 74%–85% | 85%–93% | 43%–57% |
| 400 | 76%–84% | 87%–93% | 45%–55% |
| 1,000 | 77%–82% | 88%–92% | 47%–53% |

- The current 120-photo study (~43/120 correct) gives 28%–45%. That is enough to say "poor", but not to rank candidate replacement models that differ by <10 points.

**Active learning**
- Classic uncertainty-sampling strategies (least confidence, margin, entropy) and query-by-committee are surveyed in [Settles, "Active Learning Literature Survey" (2009)](https://burrsettles.com/pub/settles.activelearning.pdf) **[recalled]**.
- Several later deep-learning studies found well-tuned random sampling with augmentation surprisingly competitive with active-learning heuristics. That makes active learning a modest gain, not a step change **[recalled; I did not verify a specific citation this session, so treat as a gap]**.

**Autodistill guidance**
- Roboflow's guidance: if a foundation model labels about 50% of a dataset correctly, human review effort should focus on the misses — [Roboflow blog](https://roboflow.com/blog/ai-vs-human-labeled-data) **[fetched]**.

### Inferences
**Data-loop design** for the audit table:
- **Log, for every photo:**
  - Photo hash.
  - Model version.
  - Full probability vector, or at least the top-5 with scores.
  - Conformal set.
  - CircularNet raw detections.
  - UI order shown.
  - Operator's chosen category.
  - Time-to-confirm.
  - Site and device.
- **Watch for automation bias.** Operators may accept the top suggestion too readily. Measure "accepted top-1 in <2 s" rates. Periodically run a blind audit: show suggestions in random order, or no suggestion, for about 5% of photos. Have a supervisor double-check a sample to estimate operator label noise.
- **Use confirmations as ground truth with care.**
  - Operator-confirmed labels are only partly independent of the model, because the suggestion anchors the choice.
  - Build the **test set** from photos labelled blind, or double-checked by a second person.
  - Stratify it by category and site.
  - Freeze it, and version it alongside each model release.
- **Sampling for review** (cheap active learning). Priority-review photos where:
  - the classifier margin is small;
  - the conformal set size is ≥3;
  - the operator overrode the top-1;
  - the classifier and CircularNet disagree;
  - an embedding-space nearest-neighbour check finds the image far from all class prototypes (novel item).
  - Also include **random** samples so the data distribution stays unbiased.
- **Minimum targets** before claiming accuracy by class: ≥50 test images per class for go/no-go decisions on major classes (CI about ±10 points). Report rare hazardous classes with their CIs explicitly and do not claim precision there.
- **Production metrics:**
  1. **Top-1 acceptance rate** (operator chose suggestion #1).
  2. **Top-3 hit rate.**
  3. **Override rate per predicted class and per true class** (a confusion matrix from the audit table).
  4. **"Wrongly claims a supported category" rate** on photos whose true class is outside the detector's scope. This is the current 63% failure mode.
  5. **Empirical conformal coverage** (is the true class in the shown set ≥90% of the time?) and **average set size**.
  6. **Calibration error (ECE)** of the shown confidences.
  7. **Time-to-confirm.**
  8. Drift alarms: weekly change in the class mix and in embedding statistics per site.

### Gaps
- I found no published study of operator automation bias specific to waste-classification UIs.
- No published data on label-noise rates of waste-site operators was found.

---

## 6. Knowledge distillation and auto-labelling: training small fast models from big ones (Grounding DINO / VLM → RF-DETR/YOLO; Autodistill)

### Takeaway
Auto-labelling with open-vocabulary detectors works for simple, distinct objects but is weak on cluttered, multi-class waste. On TACO, a single "trash" prompt missed many items. On COCO, models trained on auto-labels trail human-label-trained models by about 5 mAP50 points. Use it as a first pass with human correction, or (better for this product) distil an **image-level** teacher: VLM or ensemble labels plus operator confirmations → a small CPU classifier. Ensemble soft pseudo-labels on unlabelled in-domain waste images have been shown to beat fully supervised training on ZeroWaste.

### Cited Findings
- Autodistill's stated design: use large, slower foundation models ("base models", e.g., Grounding DINO, GroundedSAM, CLIP) to label data, then train small fast supervised "target models" (YOLO etc.) — [autodistill GitHub](https://github.com/autodistill/autodistill) **[search snippet]**.
- Roboflow's qualitative test, June 2023 **[fetched]**:
  - Setup: Grounding DINO via Autodistill on 5 datasets, 16 images each, confidence > 0.5.
  - **Strong** on safety cones, people/ladders and thermal people.
  - **Partial** on retail coolers (dense shelves) and TACO trash with a single "trash" prompt (many items missed).
  - Better with the full TACO taxonomy prompts than with "trash".
  - Conclusion: "not yet at a stage where we can fully replace" human labelling. The test reports no mAP numbers.
  - Source: [Roboflow blog](https://roboflow.com/blog/ai-vs-human-labeled-data).
- Voxel51 benchmark: on COCO, models trained on auto-labels reached **mAP50 0.538 vs 0.588** for human-labelled. In some rare-class cases on COCO/VOC, auto-label-trained models did better — [Voxel51 blog](https://voxel51.com/blog/zero-shot-auto-labeling-rivals-human-performance); [arXiv:2506.02359](https://arxiv.org/pdf/2506.02359) **[search snippet]**. The paper notes the gap is largest on BDD and attributes it to label quality.
- ZeroWaste: ensemble predictions fused with spatial and consensus-aware weighting into **soft pseudo-labels** for the unlabelled ZeroWaste-s subset gave gains that surpass fully supervised training — [arXiv:2508.18799](https://arxiv.org/abs/2508.18799) **[fetched abstract]**.
- The GPT-4o-class VLM was strongest zero-shot on TrashNet but "infeasible" at industry-scale inference cost. This supports using it as an offline teacher, not an online model — [ScienceDirect 2026](https://www.sciencedirect.com/science/article/pii/S2772912526000084) **[snippet]**.
- Classic knowledge distillation (soft targets with temperature) — [Hinton et al., arXiv:1503.02531](https://arxiv.org/abs/1503.02531) **[recalled]**.

### Inferences
**Fastest practical path** for a small team on CPU:

- **Week 0–2 — zero-shot plus prompt engineering**
  - Deploy a SigLIP/CLIP image classifier over all 34 categories with prompt ensembles: English and Hindi transliterations as separate prompts, plus synonyms (e.g., "bandages and cotton with blood", "syringe needle", "expired tablets strip", "paint drum", "broken mercury thermometer", "garden leaves and branches", "construction rubble", "street sweepings dust").
  - Add an "other/unsure" class.
  - Show the top-3 with temperature-scaled scores.
  - Keep CircularNet output as side evidence.
- **Offline teacher labelling**
  - Run a stronger but slower teacher on the backlog and on new photos: a larger SigLIP (So400m), an ensemble of SigLIP + CLIP + DINOv2-kNN, and optionally a commercial VLM via API where data-sharing rules allow.
  - Produce soft labels. Operators confirm or override.
  - Agreement between teachers can serve as a confidence filter for pseudo-labels.
- **At about 10 confirmed per class:** Tip-Adapter cache (training-free).
- **At about 30–50 per class:** logistic regression on frozen embeddings (seconds to train on CPU).
- **Next steps, once data allows:**
  - Fit temperature and conformal thresholds on a held-out slice.
  - Learn the fusion weights with CircularNet features.
- **At hundreds per class:** optionally distil into a fine-tuned small backbone (e.g., MobileNet/EfficientNet/ConvNeXt-T or a ViT-S) for speed. On a 28-core CPU, the frozen ViT-B embedding plus a linear head is likely already within budget, so this step is optional.
- **Detection retraining (RF-DETR/YOLO on the 34 categories)** is only justified if per-object counts or boxes become a product requirement. Then use Grounding DINO/OWLv2 auto-boxes with class-specific prompts, plus human correction, plus ensemble pseudo-labels.

**Licensing to verify before shipping** **[recalled; check current licence files]**:
- Generally permissive:
  - SigLIP/SigLIP 2 weights (Apache-2.0, big_vision) — [arXiv:2303.15343](https://arxiv.org/abs/2303.15343).
  - DINOv2 (Apache-2.0 since 2023).
  - OpenCLIP code (MIT).
  - Grounding DINO (Apache-2.0).
  - OWLv2 (Apache-2.0).
  - RF-DETR (Apache-2.0).
- Need care:
  - Ultralytics YOLOv8/YOLO11 and YOLO-World via Ultralytics are AGPL-3.0, or need an enterprise licence for closed commercial use.
  - OpenAI CLIP weights carry an MIT licence, but the model card discourages deployment use.
  - LAION-trained OpenCLIP weights raise data-provenance questions that some legal teams flag.

### Gaps
- No published auto-labelling study on hazardous, biomedical or sanitary waste photos was found.
- The exact mAP gain of the ZeroWaste pseudo-label method was not visible in the fetched abstract.
- The Voxel51 numbers come from a search snippet, not a full read.
- CPU throughput for SigLIP So400m vs ViT-B on the target server was not measured. It needs a benchmark before choosing between the online model and the teacher-only role.
