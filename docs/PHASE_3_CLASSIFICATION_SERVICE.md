# Phase 3: Waste-classification service

## Where inference runs, and why

| Option | Verdict |
|---|---|
| On-device | **Not now.** The only CircularNet artefact is a 139 MB fp32 ONNX graph (fixed 432×432, batch 1); the app has no ONNX/TFLite runtime, and adding a native ML runtime to RN 0.87 on the Exynos fleet is a separate, risky change. The adapter interface leaves room for it (it only needs to return `RawDetection[]`). |
| Existing remote inference server | **None exists** (Phase 1). |
| Through the Flask backend | **Chosen**, as a thin authenticated proxy. The app keeps its JWT session; the model-service URL and key stay on the server. |
| Separate model service | **Built**: `./cn serve` wraps the existing `CircularNetDetector`. The backend calls it server-to-server. |

```
App (JWT) ──POST multipart──▶ Adani backend /api/v1/waste-classifications ──X-Model-Service-Key──▶ CircularNet service /v1/classify
                                         (proxy, no storage)                                     (ONNX Runtime, CPU/GPU)
```

No endpoint was assumed to exist: the route and the service are new code in this repository, and the
deployment URL/key are environment variables (`WASTE_MODEL_SERVICE_URL`, `WASTE_MODEL_SERVICE_KEY`)
that someone has to provide. With them unset, the route answers 503 and the app shows manual selection.

## Model service (`circularnet/src/circularnet/service.py`)

* `GET /health`: model version (`circularnet-v1-onnx@<sha256 prefix of model.onnx>`), mapping version,
  execution provider, thresholds.
* `POST /v1/classify`: multipart `image`; header `X-Model-Service-Key` (constant-time compare; refuses
  to start without a key unless `CN_SERVICE_ALLOW_NO_AUTH=1`, loopback only). 10 MB limit,
  decompression-bomb guard, **EXIF orientation applied** so boxes match how the app displays the
  photo, masks skipped for speed. Returns the result contract below. Errors are JSON
  `{error:{code,message}}` and never leak internals.
* Thresholds from env: `CN_THRESHOLD_FLOOR|FULL|PARTIAL` (defaults 0.30 / 0.50 / 0.60).

## Result contract

`mobile/src/services/wasteClassification/types.ts` (TypeScript) and `classification.py` (Python):

```ts
type WasteClassificationResult = {
  contractVersion: 1;
  status: 'PREDICTED' | 'RDF_REJECTED' | 'LOW_CONFIDENCE' | 'UNAVAILABLE' | 'ERROR';
  primary: { adaniCategoryCode; adaniCategoryName; confidence; mappingStatus: 'FULL'|'PARTIAL';
             sourceClass; sourceClassIndex?; detectionIds; verificationNotes; alternativeCodes } | null;
  isMixed: boolean;
  rejectionReason: 'UNSUPPORTED_OBJECT_CLASS' | 'UNSUPPORTED_ADANI_CATEGORY' | null;
  detections: Array<{ detectionId; sourceClass; sourceClassIndex?; adaniCategoryCode | null;
                      adaniCategoryName | null; confidence; bbox?: {x,y,width,height} /* 0..1 */;
                      mappingStatus: 'FULL'|'PARTIAL'|'REJECTED';
                      detectionStatus: 'SUGGESTED'|'LOW_CONFIDENCE'|'REJECTED';
                      rule; verificationNote?; alternativeCodes; rejectionReason? }>;
  categorySummary; image?: {width,height}; bboxSource: 'MODEL'|'SIMULATED';
  thresholds; modelVersion; mappingVersion; serverMappingVersion?; processingTimeMs;
  unavailableReason?; errorReason?; errorMessage?;
};
```

Status logic: `PREDICTED` when at least one mapped detection meets its threshold; the primary
suggestion is the Adani category with the highest **summed** confidence of its eligible detections.
`LOW_CONFIDENCE` when mapped detections exist but none qualifies. `RDF_REJECTED` when nothing mappable
was found. `UNAVAILABLE`/`ERROR` when inference did not run.

**The app re-derives everything from the raw fields** (`sourceClass`, `sourceClassIndex`,
`confidence`, `bbox`) with its own mapping, so a stale or misconfigured server cannot push a category
outside the app's policy. A label whose index disagrees with its name, or a label the app does not
know, is rejected rather than guessed. A different server mapping version is recorded
(`serverMappingVersion`).

## Mobile service (`mobile/src/services/wasteClassification/`)

| File | Role |
|---|---|
| `config.ts` | Env-driven config. **Default `off`.** `mock` refused in release builds. `syncAuditEnabled` default false. Timeout 8 s. |
| `modelAdapter.ts` | `WasteModelAdapter` interface; backend adapter (multipart via the existing JWT; maps HTTP codes); mock adapter (labelled `SIMULATED`). |
| `resultBuilder.ts` | Mapping adapter + confidence handling + rejection handling; parses service responses defensively. |
| `classificationService.ts` | `classifyWastePhoto()`: **never throws, never blocks**. |

Failure handling, each verified by a test:

| Situation | Result |
|---|---|
| AI off / no adapter | `UNAVAILABLE / AI_DISABLED` (panel hidden; screen as before) |
| SCALE photo passed in | `ERROR / NOT_A_WASTE_PHOTO`, no request (OCR flow untouched) |
| No network | `UNAVAILABLE / OFFLINE`, no request |
| Timeout (8 s) | `UNAVAILABLE / TIMEOUT`, request aborted |
| 502/503/504, network error | `UNAVAILABLE / SERVICE_UNAVAILABLE` |
| 401/403 | `ERROR / UNAUTHORIZED` |
| 400/413/415 | `ERROR / INVALID_IMAGE` |
| Bad JSON / malformed body | `ERROR / BAD_RESPONSE` |
| Photo retaken mid-request | `UNAVAILABLE / INTERRUPTED`; stale result discarded by file hash |

In every case the photo is kept and the operator continues with manual selection.

### Bug found and fixed during testing

A caller cancellation that arrived while the service was still awaiting the connectivity check was
missed (a listener added to an already-aborted `AbortSignal` never fires), so the request ran until
the 8 s timeout. Fixed by checking `signal.aborted` before attaching and by racing an explicit
cancellation promise, so cancellation no longer depends on the adapter honouring abort. Two tests
cover both orderings.

## Image handling

The classifier reads the WASTE `LocalPhoto` (`file_path`) and sends it as a multipart file part. It
never writes, moves, re-encodes or re-hashes it, so `local_photo_id`, `client_entry_uuid`,
`photo_type`, `file_hash`, `size_bytes` and `upload_status` are unchanged, and WASTE and SCALE photos
stay separate. No high-resolution inference copy is needed: the stored photo (≤1280 px) is already
well above the model's 432×432 input.

## Tests

* Python: `test_classification.py` (70), `test_service.py` (17, including real-model tests: the
  ground-truth conveyor image → `DRY_ALUMINIUM`, and a blank frame → no suggestion).
* Jest: `resultBuilder.test.ts` (280, including **265 Python↔TypeScript parity scenarios**),
  `classificationService.test.ts` (27).
* Live HTTP check: `./cn serve` + curl, 287 ms; missing key → 401.
