# Implementation progress

Last updated 2026-12-03 (after local pre-deployment testing). "Modules complete" means the code is built and its tests pass here, but
applying it to the real app/backend files is pending because that source was not in this repository.

| Phase | Status | Completed Work | Tests | Blockers |
|---|---|---|---|---|
| 1. Architecture Audit | COMPLETE | Model verified as RF-DETR instance segmentation (50 classes, real boxes); no existing inference server; integration point defined; original repo layout inferred | Baseline suite 318 passed / 2 skipped; real-model tests pass | App and backend source not in repo |
| 2. Adani Mapping | COMPLETE | 20/14 policy, 35 FULL / 12 PARTIAL / 3 REJECTED, 10 safeguards, RDF_REJECTED as status; Python + TS + shared JSON; existing tools updated | Python 57, jest 15, parity on all 50 rows | — |
| 3. Classification Service | COMPLETE | `./cn serve` model service; result contract; mobile service that never throws; backend/mock adapters; env config off by default; cancellation bug fixed | Python 70 + 17 (incl. real model); jest 280 (265 parity scenarios) + 27; live HTTP | Production host/key pending |
| 4. Category UI | MODULES COMPLETE | `AiSuggestionPanel`, Redux slice keyed by photo+hash, AsyncStorage persistence, patch spec for the two screens | jest 19 + 18 + 5 (flow on stand-in screen); `tsc --strict` | Real `SelectCategoryScreen`/`CaptureWasteScreen` not available; no device run |
| 5. Object Detection | COMPLETE (in modules) | Real per-object boxes from the model; SVG overlay; detection list; simulated mode labelled; single-entry semantics kept | jest geometry/overlay/list tests; live 13-object response | Box-level accuracy not measurable without annotated site photos |
| 6. Backend Integration | MODULES COMPLETE | Proxy blueprint, audit validator/persistence, additive migration with CHECK constraints, deployment steps, flag-gated sync field | backend 53 (incl. real MySQL 8.0.46) + live E2E | `app.py` not available; deployment host/secret pending |
| 7. Final Testing | PARTIAL | Full regression of all suites; all 34 categories evaluated through the app-facing logic; RDF/Rejected cases; threshold sweep; local pre-deployment test of the whole path over HTTP (`local_test/`), which found and fixed a Gunicorn CPU setting that exceeded the timeout under load; final report | 858 passing; local stack 35 + 4 + 4 + 1 checks passed; backend 54 against real MySQL and the live model | Android/iOS camera, permissions, upload and real-sync tests need devices and the real app |
