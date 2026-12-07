# Phase 5: Multiple objects per photo

## Capability (verified)

CircularNet is an RF-DETR instance-segmentation model: up to 200 object queries per image, each with
a class, a confidence, a box and a mask. Multiple objects in one photo are detected natively.
Tiling, overlapping crops or crop-level classification are **not needed** for this architecture and
were not built. Class-agnostic NMS (IoU 0.70) already removes duplicate boxes (existing
`postprocess.py`, tested). Masks are available but not sent to the app (smaller, faster responses).

Real output example (live service, Google's ground-truth conveyor image): 13 detections, all
`Aluminium_Can`, boxes inside [0,1], 196 ms.

## What the app receives per object

`detectionId` (D1… by confidence), `sourceClass` and `sourceClassIndex`, Adani code and name (or null),
confidence, normalised `bbox` relative to the **upright** photo (EXIF applied server-side),
`mappingStatus`, `detectionStatus` (SUGGESTED / LOW_CONFIDENCE / REJECTED), verification note,
alternatives, rejection reason. Plus `categorySummary` (per Adani category: count, max and summed
confidence) and `isMixed`.

## Visualisation

* `DetectionOverlay.tsx`: the photo with `resizeMode="contain"` and a react-native-svg layer; each box
  is drawn in the contained image's coordinates (`overlayGeometry.ts`, unit-tested), labelled
  `D1 PLA_PET 91%` or `D3 RDF/Rejected 60%`. Solid = suggested, dashed = low confidence or rejected.
  The boxes behind the primary suggestion are emphasised.
* `DetectionList.tsx`: Object / Category / Confidence, with the model label, the status
  (Supported / Low confidence / RDF / Rejected) and partial-mapping marker.

Both appear under "View N detected objects" in the suggestion panel.

## Test mode

`AI_CLASSIFICATION_MODE=mock` (development builds only; release builds force `off`) returns canned
multi-object results with `bboxSource: 'SIMULATED'`. The panel and the overlay both show
**"TEST MODE — simulated … not model output"**. Real results are always `bboxSource: 'MODEL'`.

## Single-entry semantics kept

* One photo may show many detections, but the entry still gets **one** operator-confirmed category and
  **one** measured weight.
* No extra entries are created from detections, and the weight is never split between them.
* When several categories are detected, the panel says so and tells the operator to record the other
  categories as separate entries, each weighed through the existing flow.
* Photos are not reused across entries: the backend keeps at most one WASTE photo per entry, and
  sharing would break photo ownership by `client_entry_uuid`.

## Tests and limits

Covered: ordering and numbering, primary = highest summed confidence, mixed flag, supported object
wins over a higher-scoring rejected one, bbox normalisation and clamping, overlay geometry, rendering
of boxes and rows, simulated labelling, and live multi-object output.

Not measured: per-object precision and recall on overlapping, small, low-light or cluttered Adani
scenes. The 120-image public set has image-level labels only, so no box-level metric is reported.
That needs box-annotated site photos.
