# Phase 1: Existing architecture and model audit

Date: 2026-12-02 / 03. Everything under "Verified" was read from code or measured; everything under
"Described, not verified" comes from the brief and could not be checked here.

## What the repository contains

`/home/ubuntu/workspace/coe/Adani_Waste_Detection_Model/` contained only `circularnet/`:
the CircularNet Python project (inference pipeline, evaluation tools, a photo-level classifier
scaffold, 120-image test set, 318 passing tests at baseline).

**The React Native app and the Flask backend were not present** (the brief's paths are on a
Windows machine, `d:\AdaniApplication\…`). No mobile or backend file could be read or edited.

Evidence of the original layout: `circularnet/tests/test_classifier_manifest.py` reads
`../Adani Backend/app.py` and its `CATEGORY_CODES` table, so `circularnet/` sat in the app root next to
`Adani Backend/`. The integration is therefore delivered as drop-in files that mirror those paths
(`mobile/src/…` → `AdaniApplication/src/…`, `backend/…` → `Adani Backend/…`) plus exact patch
instructions (`mobile/INTEGRATION_PATCHES.md`).

## The model (verified)

| Question | Answer | Evidence |
|---|---|---|
| Framework | ONNX Runtime (PyTorch-exported graph) | `detector.py`, `docs/MODEL_NOTES.md` |
| Architecture | RF-DETR **instance segmentation** (Google CircularNet v1) | MODEL_NOTES, graph outputs |
| Weights | `model.onnx`, 138.8 MB fp32, from Google's public bucket, SHA-256 of the zip verified | `scripts/download_model.sh` |
| Labels | 50 classes in `labels50.csv` (Aluminium_Can … Wood); logit 50 is a dead slot | `labels.py`, tests |
| Class index | logit index k ↔ csv id k+1 | `labels.py` |
| Preprocessing | BGR→RGB, direct resize to 432×432, ImageNet mean/std, NCHW, batch 1 | `preprocess.py` |
| Output | `dets` [1,200,4] cxcywh normalised; `labels` [1,200,51] logits; `masks` [1,200,108,108] | `config.py`, graph validated at load |
| Confidence | sigmoid over 50 logits, best class per query, threshold, class-agnostic NMS (IoU 0.7) | `postprocess.py` |
| Individual objects? | **Yes.** Up to 200 queries per image, each with a box and a mask | ground-truth test: 12 cans detected |
| Licence | Model Garden code Apache-2.0; **the CircularNet archive ships no licence file** | README |

It is a detector/segmenter, not a single-label classifier, so per-object results with real
bounding boxes are available without tiling or crop classification.

Measured on this machine (CPU provider, 28 cores): ~150–290 ms per photo through the HTTP service.

### Measured behaviour on the 120-image public test set (pre-existing finding, re-measured in Phase 7)

The model is reliable for close-range separated objects on a belt and weak on general site
photography. With the app-facing suggestion logic at default thresholds (Phase 7):
13 correct / 23 wrong / 35 no suggestion on the 71 images of AI-supported categories, and a
suggestion for 31 of the 49 images of categories the model has no class for.

## Existing inference implementations found

| Implementation | Reusable? |
|---|---|
| `CircularNetDetector` (Python, ONNX Runtime) | Yes: reused unchanged as the model service's engine |
| `./cn gui` local Flask page (`webapp.py`) | Local tool only; not an API |
| Remote inference server / backend endpoint | **None exists.** No URL, host or key in the repository |
| On-device model | None. No mobile runtime; 139 MB fp32 graph |
| Photo-level classifier (`classifier/`) | Scaffold, untrained on Adani data |

## Mobile app and backend (described in the brief, not verified)

React Native 0.87.1 / React 19.2.3 / TypeScript / Redux Toolkit / AsyncStorage / React Navigation 7;
Android captures through `react-native-image-picker` (system camera, because live Camera2 sessions
stalled on Samsung Exynos), iOS through VisionCamera with a system-camera fallback; ML Kit OCR for
the scale. Flask 3.1.3 + Gunicorn + nginx + PyMySQL/MySQL, JWT and X-API-Key auth, prefix
`/aiml/adanibackend`, Asia/Kolkata. Endpoints `GET /api/v1/master-data`, `POST|GET /api/v1/waste-entries`,
`POST /api/v1/entry-photos`. Tables `waste_category`, `waste_entry`, `entry_photo`,
`collection_batch`, `entry_correction`, `sync_receipt`, `sync_sequence`.

Facts about the backend that this repository's own docs record (`circularnet/docs/DATA_EXPORT_SPEC.md`,
read from `app.py` at the time): the integration API base is
`https://reactapp.tcil.in/aiml/adanibackend/api/v1`; at most one WASTE photo per entry, stored byte-for-byte;
`file_hash` can be null; the app compresses photos to ≤1280 px / ≤300 KB; the 34 `CATEGORY_CODES` match the
codes used here, in the same order.

## Integration point

`CaptureWasteScreen → camera capture → recordCapturedPhoto → setDraftPhoto → [start classification,
do not await] → SelectCategoryScreen`. The classifier reads the saved WASTE `LocalPhoto` file; it never
writes to it, so `file_hash`, `size_bytes` and the upload queue are unaffected. SCALE photos are refused.

Because the stored photo is already ≤1280 px and the model resizes to 432×432, no separate
higher-resolution inference copy is needed.

## Blockers and limitations

1. **Mobile app and backend source not available here.** Integration delivered as tested drop-in modules
   plus patch instructions; applying the patches needs the real code.
2. **No inference server exists.** Built one (`./cn serve`) and a backend proxy; the deployment host,
   URL and key are environment settings that someone must provide.
3. **Model accuracy on site photos is low** and 14 categories are unreachable. Operator confirmation is
   mandatory; calibration and fine-tuning on Adani data are needed for useful accuracy.
4. **CircularNet licence** must be confirmed with Google before commercial use.
5. **No devices here.** Android/iOS camera behaviour cannot be tested in this environment.
