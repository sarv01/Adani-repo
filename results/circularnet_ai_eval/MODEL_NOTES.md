# CircularNet v1 — reverse-engineered model specification

Google publishes **no input/output specification** for `CircularNet_Segmentation_Model_v1.zip`,
and no accuracy figures. Everything below was determined empirically against the
shipped graph on 18 Nov 2026 and is encoded in `src/circularnet/config.py`.
The test suite asserts each of these facts, so a future model drop that breaks
them fails loudly instead of silently returning wrong answers.

## Artifact

| | |
|---|---|
| Source | `https://storage.googleapis.com/tf_model_garden/vision/waste_identification_ml/CircularNet_Segmentation_Model_v1.zip` |
| Size | 182,014,077 bytes |
| SHA-256 | `29fbec30e990d366baefffa9269303ad25946b8b6a4b7f4cbb41d264ea0c49bb` |
| Last modified | 10 Apr 2026 |
| Auth | none — public bucket |

Contents (a Triton model repository):

```
model_repository/cn_segmentation_onnx_model/1/model.onnx     138.8 MB  <- used here
model_repository/cn_segmentation_onnx_model/config.pbtxt
model_repository/cn_segmentation_trt_model/1/model.engine     69.8 MB  <- T4-only  (removed locally)
model_repository/cn_segmentation_trt_model/config.pbtxt
```

The `.engine` file is a **prebuilt TensorRT engine tied to a specific GPU
architecture and TensorRT version**. It will not load on other hardware. Treat
the ONNX file as the portable artifact and rebuild TensorRT per target.

## Graph signature

ONNX producer: `pytorch` (RF-DETR is PyTorch-native upstream).

| Tensor | Shape | Meaning |
|---|---|---|
| `input` | `[1, 3, 432, 432]` f32 | NCHW, **fixed** — no dynamic axes, batch size 1 only |
| `dets` | `[1, 200, 4]` f32 | boxes, **cxcywh normalised to [0,1]** |
| `labels` | `[1, 200, 51]` f32 | raw class logits, **sigmoid** activation |
| `masks` | `[1, 200, 108, 108]` f32 | **full-frame** mask logits at stride 4 |

## Determinations, and the evidence for each

**1. Normalisation is ImageNet, not plain `[0,1]` scaling.**
On Google's own sample image, ImageNet statistics
(mean `0.485, 0.456, 0.406`, std `0.229, 0.224, 0.225`) yield 12 `Aluminium_Can`
detections at 0.75–0.94. Plain `/255` scaling collapses to a single 0.84
detection and a field of ~0.42 noise. Google's published annotation of that same
image shows 70–100 % scores, matching the ImageNet result.

**2. Boxes are cxcywh, not xyxy.**
Only 6 of 200 raw rows satisfy `v2 > v0 and v3 > v1`; under an xyxy reading all
200 would. Independently confirmed from the mask tensor: for the top query the
mask's own `>0` extent is x `[0.352, 0.546]`, y `[0.509, 0.769]`, which matches
the cxcywh→xyxy conversion `0.357, 0.507, 0.556, 0.780` and not the raw values.

**3. Logit index 50 is a dead slot, not a background class.**
Its sigmoid output has mean 0.0003 and max 0.0016 across all queries, including
on empty frames. A real DETR no-object class would saturate on unmatched
queries. We therefore apply **sigmoid over indices 0..49** and never select 50.
Index `k` maps to row `k+1` of `labels50.csv`.

**4. Masks are full-frame, not ROI-aligned.**
Each `108×108` plane covers the whole padded canvas, so it upsamples to the full
input and then maps back through the preprocessing transform. Threshold at
logit `> 0` (equivalently sigmoid `> 0.5`).

**5. Direct resize beats letterboxing.**
On the ground-truth image, direct resize to 432×432 gives 12 detections
(mean 0.890); letterboxing gives 11 (mean 0.865). The model was evidently
trained on directly-resized conveyor frames, so `Config.letterbox` defaults to
`False`. Letterboxing remains available for sources where aspect distortion is
severe.

**6. CoreML is numerically equivalent but slower on Apple Silicon.**
CPU and CoreML execution providers agree to within 0.0028 on detection scores,
but CoreML took 943 ms versus 368 ms for CPU on an M-series Mac. The provider
preference is therefore TensorRT → CUDA → CPU, deliberately excluding CoreML.

## Known repository inconsistency

`model_inference/labels.py` upstream still implements the **old two-model
cross-product** design (it combines two label CSVs into a Cartesian product and
its docstring says "assumes there are exactly two models"). That code predates
the unified RF-DETR model and does not apply to this artifact. The correct label
source for this model is `Deploy/detr_cloud_deployment/client/labels50.csv`,
vendored here as `src/circularnet/labels50.csv`.
