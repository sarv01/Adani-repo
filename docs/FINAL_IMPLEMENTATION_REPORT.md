# Circular Net → Adani Waste Management: final implementation report

Date: 2026-12-03. Every number below was measured in this environment; nothing is estimated.

## Summary

Circular Net (an RF-DETR instance-segmentation model, 50 classes) is integrated as an **operator-confirmed
suggestion** in the existing capture flow:
`CaptureWasteScreen → save WASTE photo → classify in background → SelectCategoryScreen shows
the AI suggestion above the full 34-category list → operator confirms or overrides → existing commit,
weigh and sync`.

* 20 Adani categories can be suggested; the other 14 cannot be, and an unrecognised item gets the status
  `RDF_REJECTED`, which is never turned into `DRY_INERTS_RDF`.
* The 34 master categories are untouched and always selectable.
* AI is off by default, never blocks recording, and works through the existing backend and JWT.
* Multiple objects per photo with real model boxes are shown in an SVG overlay and a list.
* Scale OCR, the camera implementations and sync behaviour are not modified.

**Constraint:** the React Native app and the Flask backend were not in this repository. All mobile
and backend code is delivered as tested drop-in modules mirroring the app's paths, plus exact patch
instructions for the existing files (`mobile/INTEGRATION_PATCHES.md`). Those patches are not applied
or device-tested yet.

**Main risk: model accuracy.** On public test photos the pretrained model's suggestions are often
wrong, and it suggests a category for most photos of waste it cannot recognise (table below). The
integration is safe because the operator always decides, but the AI will only be *useful* after
threshold calibration and fine-tuning on real Adani site photos.

## Deliverables

| # | Deliverable | Location | Status |
|---|---|---|---|
| 1 | Updated mobile application | `mobile/src/**` + `mobile/INTEGRATION_PATCHES.md` | Modules done and tested; patches to existing screens pending (app not available) |
| 2 | Reusable classification service | `mobile/src/services/wasteClassification/`, `circularnet/src/circularnet/{classification,service}.py` | Done |
| 3 | Adani mapping configuration | `mobile/src/config/adaniClassMapping.ts`, `circularnet/src/circularnet/taxonomy.py`, `shared/adani_class_mapping.json` | Done |
| 4 | Category-selection UI | `mobile/src/features/capture/components/AiSuggestionPanel.tsx` | Done (component); wiring pending |
| 5 | Multi-object visualisation | `DetectionOverlay.tsx`, `DetectionList.tsx` | Done |
| 6 | Backend integration | `backend/waste_classification_api.py`, `backend/ai_audit.py` | Done (modules); registration in `app.py` pending |
| 7 | Database migration | `backend/migrations/2026_12_03_001_ai_classification_audit.{up,down}.sql` | Done; tested on MySQL 8.0.46 |
| 8 | Unit and integration tests | `circularnet/tests`, `mobile/__tests__`, `backend/tests`, `local_test/` | 858 passing, plus the local stack test (below) |
| 9 | Deployment instructions | `docs/PHASE_6_BACKEND_SYNC_INTEGRATION.md` § Deployment | Done; Gunicorn settings tuned and verified locally |
| 10 | Technical documentation | `docs/PHASE_1…6`, this report, `docs/IMPLEMENTATION_PROGRESS.md` | Done |

## Test results (final run)

| Suite | Result | Notes |
|---|---|---|
| CircularNet Python (`circularnet/`) | **441 passed, 2 skipped** | baseline before changes: 318 passed, 2 skipped. Skips: torch not installed; `../Adani Backend/app.py` absent. Includes real-model tests |
| Mobile jest (`mobile/`) | **364 passed** (+1 live-response test, run separately) | RN 0.87.1, React 19.2.3, react-native-svg 15, RTK 2, Testing Library 14; `tsc --strict` clean |
| Backend pytest (`backend/`) | **53 passed** (+1 live E2E, run separately) | includes real MySQL 8.0.46 tests |
| Live end-to-end | **passed** | backend proxy → `./cn serve` → CircularNet → app TypeScript parser, identical result |

Cross-language guarantee: 265 scenarios generated from the Python implementation are reproduced
exactly by the TypeScript implementation (status, primary suggestion, per-detection mapping, ordering).

Defect found and fixed during testing: cancelling a classification while the connectivity check was in
progress was ignored until the 8 s timeout (Phase 3 doc). Two regression tests added.

## Local pre-deployment test (2026-12-03)

`bash local_test/run_local_stack.sh` runs the whole path on one machine over real HTTP: MySQL 8,
the model service under Gunicorn, and a **stand-in** backend (the real `app.py` is not in this repo)
that mounts the real proxy route and runs the real audit code. Result: **all checks passed.**

| Run | Checks | Result |
|---|---|---|
| Smoke test, model up | 35: auth, upload validation, 120 photos over HTTP, bursts of 8 and 16, sync and audit in MySQL | 35 passed |
| App TypeScript over HTTP, model up | 4: thunk → backend → model → panel → decision → sync, override, RDF/Rejected, bad login | 4 passed |
| Smoke test, model stopped | 4: 503 `AI_UNAVAILABLE` in 8 ms, no leak, entry still recorded | 4 passed |
| App TypeScript, model stopped | 1: "unavailable" shown, manual entry synced | 1 passed |
| Backend suite against that MySQL and live model | 54 | 54 passed |

The 120 photos sent over HTTP gave exactly the same status and suggestion as the offline evaluation.

**Found and fixed: the documented Gunicorn command was too slow under load.** With 2 workers at the
default thread setting, each worker used every core. A burst of 16 simultaneous photos then took
7.5–8.2 s, over the backend's 6 s timeout, so operators would have seen "AI unavailable" at busy
moments. A new setting, `CN_INTRA_OP_THREADS`, fixes it; 7 new tests cover it.

| Workers × threads (28-core host) | One photo (p50) | 8 at once (slowest) | 16 at once (slowest) |
|---|---|---|---|
| 2 × default (old instructions) | 629–806 ms | 3.6–4.4 s | 7.5–8.2 s |
| 4 × 7 (new instructions) | 223 ms | 0.71 s | 1.04 s |

In the full local run with 4 × 7: 120 photos one at a time had p50 243 ms and p95 291 ms, and a burst of
16 finished in 1.26 s. A single photo is slightly slower than with all cores (p50 about 150 ms), in exchange
for staying fast under load. On the production host, keep workers × threads at about its core count.

## Model results on the 120-image public test set

Public Wikimedia photos labelled by image, not Adani site photos. Indicative only; **not field accuracy**.

Default thresholds (FULL 0.50, PARTIAL 0.60):

| Category | Images | Outcome | Suggested |
|---|---:|---|---|
| DRY_PAPER | 2 | correct 2 | DRY_PAPER 2 |
| DRY_CARDBOARD | 5 | none 3, wrong 2 | DRY_CLOTHING 1, PLA_LDPE 1 |
| DRY_WOOD | 3 | none 2, wrong 1 | PLA_LDPE 1 |
| DRY_CLOTHING | 3 | correct 1, wrong 2 | DRY_CARDBOARD 1, PLA_OTHER 1 |
| DRY_METALS | 3 | none 3 | — |
| DRY_ALUMINIUM | 3 | correct 1, none 1, wrong 1 | DRY_PAPER 1 |
| PLA_PET | 4 | correct 1, none 2, wrong 1 | DRY_CARDBOARD 1 |
| PLA_HDPE | 3 | correct 1, none 1, wrong 1 | DRY_CARDBOARD 1 |
| PLA_LDPE | 4 | correct 3, none 1 | |
| PLA_PP | 2 | correct 1, wrong 1 | PLA_LDPE 1 |
| PLA_PVC | 5 | correct 2, none 2, wrong 1 | DRY_PAPER 1 |
| DRY_RAGS | 3 | none 2, wrong 1 | DRY_CLOTHING 1 |
| DRY_RUBBER | 5 | none 5 | — |
| DRY_GLASS | 3 | none 2, wrong 1 | PLA_PET 1 (known glass→PET confusion) |
| PLA_PS | 5 | none 4, wrong 1 | DRY_CARDBOARD 1 |
| PLA_OTHER | 5 | none 3, wrong 2 | PLA_LDPE 2 |
| PLA_SUP | 3 | none 2, wrong 1 | PLA_HDPE 1 |
| PLA_MLP | 3 | correct 1, wrong 2 | PLA_LDPE 1, PLA_HDPE 1 |
| SPC_CFL | 4 | none 2, wrong 2 | DRY_PAPER 1, PLA_OTHER 1 |
| SPC_BATTERIES | 3 | wrong 3 | DRY_METALS 2, PLA_OTHER 1 |

The 14 unsupported categories (49 images), RDF/Rejected testing: **no suggestion (correct
behaviour) for 18; a supported category was suggested for 31.** By category: DRY_INERTS_RDF 3/5
falsely suggested, DRY_SWEEPINGS 1/3, DRY_COVID_OTHER 4/4, WET_FOOD 2/3, WET_HORTICULTURE 2/3,
WET_OTHER 2/3, SAN_SANITARY 1/3, SAN_OTHER 3/3, SPC_PAINT_DRUMS 3/4 (2 as DRY_METALS),
SPC_CHEMICAL_CANS 1/2, SPC_MEDICINES 2/4, SPC_THERMOMETERS 0/3, SPC_SHARPS 4/5, SPC_OTHER 3/4.
The mapping never routes them to a supported category. The model itself mislabels them, which only
the operator, higher thresholds or retraining can catch.

Threshold sweep (same images):

| FULL / PARTIAL | Correct | Wrong | No suggestion | Precision when suggesting | False suggestions (of 49) |
|---|---:|---:|---:|---:|---:|
| 0.5 / 0.6 (default) | 13 | 23 | 35 | 36% | 31 |
| 0.6 / 0.7 | 12 | 15 | 44 | 44% | 21 |
| 0.7 / 0.8 | 8 | 10 | 53 | 44% | 12 |
| 0.8 / 0.9 | 6 | 4 | 61 | 60% | 6 |

Inference time: 147 ms mean per image in batch evaluation. Over HTTP through the backend with the
recommended Gunicorn settings: p50 243 ms, p95 291 ms (details in the local test section above).

## Acceptance criteria

| # | Criterion | Status |
|---|---|---|
| 1 | Existing RN app extended | Modules + patch spec delivered and tested; applying them to the real app is pending |
| 2 | Circular Net inspected and reused | Yes: detector reused unchanged behind a new service |
| 3 | 20 categories mapped correctly | Yes; tested in Python, TS and across languages |
| 4 | Unsupported → RDF_REJECTED | Yes; never DRY_INERTS_RDF (also enforced by DB constraint) |
| 5 | All 34 categories selectable | Yes in the component and flow test; real screen pending patch |
| 6 | Existing camera service used | By design (reads the saved WASTE `LocalPhoto`); not device-tested |
| 7 | Suggestions in the existing category flow | Component + wiring tested on a stand-in screen |
| 8 | Confirm or override | Yes; decision recorded and recomputed server-side |
| 9 | Scale OCR intact | No OCR file touched; SCALE photos refused by the classifier |
| 10 | Works offline | Yes: offline → manual selection; state persisted, restart-safe |
| 11 | Backend/DB compatible | Additive table only; optional field gated by a flag; tested on MySQL 8 |
| 12 | Per-object boxes where supported | Yes: real model boxes; simulated ones clearly labelled |
| 13 | Tested and documented | Yes, except on-device and against the real app/backend code |

## Not done, and what is needed

1. **Apply the patches to the real app and backend.** Needs the `AdaniApplication` source. About 10 small
   edits (`mobile/INTEGRATION_PATCHES.md`); the existing tests then run in the app's own jest.
2. **On-device testing**: Android system camera (Samsung Exynos fleet), iOS VisionCamera, permissions,
   real photo upload and hashing with AI on. Needs devices and a build.
3. **Deployment details**: the host for the model service (and its core count, to set workers and
   `CN_INTRA_OP_THREADS`), the shared secret, and production env values.
4. **Accuracy work**: export real site photos (`./cn classify export-photos`), calibrate thresholds by
   category with `./cn ai-eval`, then fine-tune (`circularnet/docs/FINE_TUNING_PLAN.md`). For a pilot, start
   at 0.7/0.8, which on this set cut false suggestions from 31 to 12, and measure override rates from the
   audit table.
5. **Licence**: written confirmation from Google that the CircularNet weights may be used commercially.
6. **Box-level evaluation** on annotated site photos (overlap, small objects, low light, clutter).

## Files added or changed

```
circularnet/src/circularnet/taxonomy.py        rewritten: Adani AI policy (20/14, FULL/PARTIAL/REJECTED)
circularnet/src/circularnet/classification.py  new: result contract builder + parity fixture
circularnet/src/circularnet/service.py         new: HTTP model service (+ CN_INTRA_OP_THREADS)
circularnet/src/circularnet/ai_eval.py         new: app-facing evaluation
circularnet/src/circularnet/{detector,analytics,evaluate,webapp,cli}.py, templates/index.html   updated
circularnet/tests/test_{taxonomy,classification,service}.py  new/rewritten; test_{detector,analytics,evaluate}.py updated
circularnet/README.md, HANDOFF_FOR_ML_ENGINEER.md  updated for the new policy
shared/adani_class_mapping.json, shared/classification_parity_cases.json   generated contracts
mobile/src/…  (12 source files), mobile/__tests__/… (7 suites), INTEGRATION_PATCHES.md, harness config
backend/waste_classification_api.py, ai_audit.py, migrations/*.sql, tests/*
docs/PHASE_1…6, FINAL_IMPLEMENTATION_REPORT.md, IMPLEMENTATION_PROGRESS.md
local_test/  run_local_stack.sh, smoke_test.py, dev_backend.py (stand-in, never deploy), README.md
mobile/__tests__/localStack.live.test.tsx   app TypeScript against the local stack
```

## How to re-run

```bash
cd circularnet && ./.venv/bin/python -m pytest tests -q
cd mobile && npm install && npx tsc --noEmit && npx jest
cd backend && ./.venv/bin/python -m pytest -q
# with MySQL:   AI_AUDIT_TEST_MYSQL=host:port:user:password:db ./.venv/bin/python -m pytest -q
# live E2E:     E2E_MODEL_SERVICE_URL=http://127.0.0.1:8601 E2E_MODEL_SERVICE_KEY=... ./.venv/bin/python -m pytest tests/test_e2e_live_service.py
cd circularnet && ./cn ai-eval --full 0.7 --partial 0.8
bash local_test/run_local_stack.sh            # whole path over HTTP: start, test, stop
```
