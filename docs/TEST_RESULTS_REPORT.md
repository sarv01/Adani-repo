# Circular Net → Adani Waste Management: test results report

**Date:** 3 December 2026 · **Final local run:** 05:24 UTC · **Model:** `circularnet-v1-onnx@cd8256350a44`
· **Mapping:** `adani-cn50-2026.12.1` · **Thresholds:** floor 0.30, full 0.50, partial 0.60 (defaults)

Every number in this report was measured. Nothing is estimated.

## 1. Summary

| Area | Result |
|---|---|
| Local test of the whole path over HTTP | **44 of 44 checks passed** |
| Unit and integration tests | **859 passed** (Python 441, mobile 364, backend 54), 2 skipped |
| Problem found and fixed before deployment | The documented Gunicorn command was too slow under load. 16 simultaneous photos took 7.5–8.2 s, over the 6 s timeout. After the fix they take 1.3 s |
| Speed through the full path | Median 240 ms per photo, 95th percentile 271 ms |
| Model accuracy on 120 test photos | Right result for **31 (26%)**, no suggestion for 35 (29%), wrong suggestion for 54 (45%) |

**Conclusion:** the integration works end to end and fails safely. If the AI is down, offline or
wrong, the operator still records the entry, and nothing is saved without the operator's
confirmation. The model's accuracy on these photos is low, so it must stay an operator-confirmed
suggestion. It needs threshold tuning and retraining on real Adani site photos before anyone relies
on it.

> **About the 120 test photos:** they are public Wikimedia photos, each labelled with one of Adani's
> 34 categories. They are **not** photos from Adani sites. Treat the accuracy figures as an indication
> only, not as field accuracy.

---

## 2. Test setup

| Part | What ran | Address |
|---|---|---|
| Database | MySQL 8 (Docker, throwaway) with the real `ai_classification_audit` migration | 127.0.0.1:33071 |
| Model service | Real `circularnet.service` under Gunicorn: 4 workers × 7 threads, random service key | 127.0.0.1:8611 |
| Backend | **Stand-in** for `Adani Backend/app.py` (not in this repo). It runs the **real** proxy route (`backend/waste_classification_api.py`) and the **real** audit code (`backend/ai_audit.py`) | 127.0.0.1:5055/aiml/adanibackend |
| App code | The app's own TypeScript (Redux, classification service, suggestion panel, audit payload) under Jest, over real HTTP | — |
| Host | Linux, 28 CPU cores, CPU only (no GPU) | — |

Command: `bash local_test/run_local_stack.sh` (starts everything, runs all checks, stops everything).

---

## 3. Local pre-deployment test: 44 of 44 passed

### 3.1 Model service up: smoke test, 35 of 35 passed

| # | Area | Check | Result | Detail |
|---:|---|---|---|---|
| 1 | Services | Backend answers under `/aiml/adanibackend` | PASS | |
| 2 | Services | Model service health | PASS | model and mapping versions reported |
| 3 | Services | Route not reachable without the prefix | PASS | HTTP 404 |
| 4 | Security | No login token → refused | PASS | HTTP 401 |
| 5 | Security | Forged login token → refused | PASS | HTTP 401 |
| 6 | Security | Status route with a valid login | PASS | `{"enabled": true}` |
| 7 | Security | Model service refuses a caller without the service key | PASS | HTTP 401 |
| 8 | Upload | Empty image | PASS | HTTP 400 `VALIDATION_ERROR` |
| 9 | Upload | Text file instead of a photo | PASS | HTTP 415 |
| 10 | Upload | Corrupt JPEG | PASS | HTTP 400 `INVALID_IMAGE` |
| 11 | Upload | Image over 10 MB | PASS | HTTP 413 |
| 12 | Upload | Error replies leak no server address or key | PASS | |
| 13 | Known photo | Google's conveyor image → DRY_ALUMINIUM | PASS | 13 objects, 290 ms |
| 14 | Known photo | Entry and photo ids echoed back | PASS | |
| 15 | Samples | All 7 sample photos answered | PASS | see section 5 |
| 16 | 120 photos | All 120 answered | PASS | 120 of 120 |
| 17 | 120 photos | Contract rules hold on every reply | PASS | no suggestion outside the 20 supported categories, never `DRY_INERTS_RDF`, all boxes inside the photo |
| 18 | 120 photos | Same results as the offline evaluation | PASS | status and suggestion identical for 120 of 120 |
| 19 | Load | 8 photos at once, all inside the 6 s timeout | PASS | slowest 0.72 s |
| 20 | Load | 16 photos at once, all inside the 6 s timeout | PASS | slowest 1.28 s |
| 21 | Sync | Batch submit returns HTTP 207 | PASS | |
| 22 | Sync | Every entry saved; AI data never failed an entry | PASS | 7 of 7 created |
| 23 | Sync | AI record stored for accept, override and corrected-claim cases | PASS | |
| 24 | Sync | AI record for a different category than the entry → dropped with a warning, entry kept | PASS | |
| 25 | Sync | `RDF_REJECTED` sent as a category → dropped with a warning, entry kept | PASS | |
| 26 | Sync | Entry from an older app (no AI field) accepted | PASS | |
| 27 | Sync | RDF/Rejected photo recorded manually as DRY_INERTS_RDF by the operator, with its AI record | PASS | |
| 28 | Sync | Retried batch creates no duplicates (same ids) | PASS | |
| 29 | Sync | `since_seq` pull returns the entries | PASS | |
| 30 | Sync | Accepted suggestion → `ACCEPTED_SUGGESTION` | PASS | |
| 31 | Sync | Override → `OVERRODE_SUGGESTION`, overrode = true | PASS | |
| 32 | Sync | Server ignores the app's false "accepted" claim | PASS | stored as `OVERRODE_SUGGESTION` |
| 33 | Sync | Entry keeps the operator's category, not the AI's | PASS | |
| 34 | Sync | RDF/Rejected AI record: no suggestion, `MANUAL_NO_SUGGESTION` | PASS | |
| 35 | Sync | No AI record where it was dropped or absent | PASS | |

### 3.2 Model service up: the app's own code, 4 of 4 passed

| # | Scenario | Result | Time |
|---:|---|---|---:|
| 1 | Photo → AI → suggestion panel → operator confirms → synced as accepted | PASS | 366 ms |
| 2 | Operator picks another category → stored as overridden; the entry keeps the operator's category | PASS | 289 ms |
| 3 | RDF/Rejected photo → rejected panel with no "confirm" button → operator records it manually | PASS | 303 ms |
| 4 | Wrong or expired login → error message, no crash, category list still usable | PASS | 7 ms |

### 3.3 Model service stopped (outage): 5 of 5 passed

| # | Check | Result | Detail |
|---:|---|---|---|
| 1 | Backend answers "AI unavailable" | PASS | HTTP 503 `AI_UNAVAILABLE` |
| 2 | Fails fast | PASS | 7 ms |
| 3 | No server address or key in the error | PASS | |
| 4 | Entry still recorded without AI | PASS | HTTP 207, created |
| 5 | App shows "The AI service is not reachable right now" and the manual entry syncs | PASS | 106 ms |

---

## 4. Unit and integration test suites

| Suite | Passed | Skipped | Notes |
|---|---:|---:|---|
| Circular Net model (Python) | 441 | 2 | 318 before this work. Skipped: torch not installed; the real backend's `app.py` not in the repo |
| Mobile app (TypeScript, Jest) | 364 | 0 | Strict type-check clean. Includes 265 cases proving the app maps results exactly like the Python code |
| Backend (Python) | 54 | 0 | Run against real MySQL 8 and the live model |
| **Total** | **859** | **2** | |

---

## 5. Performance

### 5.1 Problem found and fixed: CPU setting

With the originally documented command (2 workers, default threads), each worker used all 28 cores
and the workers competed for the CPU. A new setting, `CN_INTRA_OP_THREADS`, fixes this, and the
deployment steps now use it.

| Workers × threads per worker | One photo (median) | 8 at once (slowest) | 16 at once (slowest) |
|---|---:|---:|---:|
| 2 × all cores (old instructions) | 629–806 ms | 3.6–4.4 s | **7.5–8.2 s (over the 6 s timeout)** |
| 2 × 14 | 211 ms | 0.93 s | 1.38 s |
| **4 × 7 (new instructions)** | 223 ms | 0.71 s | 1.04 s |
| 7 × 4 | 270 ms | 0.77 s | 1.02 s |

Rule for the production server: workers × threads ≈ number of CPU cores.

### 5.2 Speed in the final run (4 × 7)

| Measure | Value |
|---|---:|
| Model only, average per photo | 147 ms |
| Full path over HTTP, average | 237 ms |
| Full path over HTTP, median | 240 ms |
| Full path over HTTP, 95th percentile | 271 ms |
| Full path over HTTP, slowest | 325 ms |
| 8 photos at once, all done | 0.74 s |
| 16 photos at once, all done | 1.29 s |
| Model down: time to "AI unavailable" | 7 ms |

### 5.3 Sample photos

| Photo | AI result | Suggested category | Confidence | Objects | Time |
|---|---|---|---:|---:|---:|
| cardboard.jpg | Suggested | DRY_CARDBOARD | 91% | 8 | 280 ms |
| conveyor_raw.png | Suggested | DRY_ALUMINIUM | 94% | 13 | 264 ms |
| conveyor_docs.png | Suggested | DRY_ALUMINIUM | 92% | 23 | 284 ms |
| conveyor2.jpg | Suggested | PLA_LDPE | 79% | 7 | 266 ms |
| glass_bottles.jpg | Suggested (**wrong**: glass mistaken for PET) | PLA_PET | 65% | 13 | 255 ms |
| mixed_waste.jpg | Suggested | PLA_LDPE | 64% | 12 | 255 ms |
| plastic_bottles.jpg | Not confident enough | — | — | 4 | 254 ms |

---

## 6. Model statistics on the 120 test photos

**How results are scored.**

| Outcome | Meaning |
|---|---|
| Right result | **Correct** category for one of the 20 supported categories, or **no suggestion** for one of the 14 unsupported categories, which is the correct behaviour there |
| No suggestion | No suggestion on a supported category; the operator picks from the list |
| Wrong suggestion | A wrong category was suggested |

### 6.1 Overall

| Outcome | Photos | Share |
|---|---:|---:|
| Right result | 31 | 26% |
| No suggestion (operator picks) | 35 | 29% |
| Wrong suggestion | 54 | 45% |
| **Total** | **120** | |

### 6.2 By waste group

| Group | Photos | Right result | No suggestion | Wrong suggestion |
|---|---:|---:|---:|---:|
| Dry Waste | 42 | 8 (19%) | 18 (43%) | 16 (38%) |
| Plastic Waste | 34 | 9 (26%) | 15 (44%) | 10 (29%) |
| Special Care Waste | 29 | 9 (31%) | 2 (7%) | 18 (62%) |
| Wet Waste | 9 | 3 (33%) | 0 | 6 (67%) |
| Sanitary Waste | 6 | 2 (33%) | 0 | 4 (67%) |
| **Total** | **120** | **31 (26%)** | **35 (29%)** | **54 (45%)** |

### 6.3 Supported vs unsupported categories

| | Photos | Result |
|---|---:|---|
| 20 supported categories | 71 | 13 correct (18%), 23 wrong (32%), 35 no suggestion (49%) |
| Supported, where the AI suggested something | 36 | **13 correct (36%)** |
| 14 unsupported categories | 49 | 18 correctly left without a suggestion (37%); 31 wrong suggestions (63%) |

### 6.4 What the AI answered

| AI status | Photos | Share | Of which supported-category photos | Of which unsupported |
|---|---:|---:|---:|---:|
| Suggested a category | 67 | 56% | 36 | 31 |
| Not confident enough | 38 | 32% | 24 | 14 |
| RDF / Rejected | 15 | 12.5% | 11 | 4 |

The AI never suggested `DRY_INERTS_RDF` and never used RDF/Rejected as a category: 0 cases in 120.

### 6.5 The 20 supported categories

| Group | Category | Name | Photos | Correct | No suggestion | Wrong | Suggested instead |
|---|---|---|---:|---:|---:|---:|---|
| Dry | DRY_ALUMINIUM | Aluminium | 3 | 1 | 1 | 1 | DRY_PAPER 1 |
| Dry | DRY_CARDBOARD | Cardboard & Cartons | 5 | 0 | 3 | 2 | DRY_CLOTHING 1, PLA_LDPE 1 |
| Dry | DRY_CLOTHING | Discarded Clothing | 3 | 1 | 0 | 2 | DRY_CARDBOARD 1, PLA_OTHER 1 |
| Dry | DRY_GLASS | Glass (all kinds) | 3 | 0 | 2 | 1 | PLA_PET 1 |
| Dry | DRY_METALS | Metals | 3 | 0 | 3 | 0 | — |
| Dry | DRY_PAPER | Paper Cardboard | 2 | 2 | 0 | 0 | — |
| Dry | DRY_RAGS | Rags | 3 | 0 | 2 | 1 | DRY_CLOTHING 1 |
| Dry | DRY_RUBBER | Rubber | 5 | 0 | 5 | 0 | — |
| Dry | DRY_WOOD | Wood / Furniture | 3 | 0 | 2 | 1 | PLA_LDPE 1 |
| Plastic | PLA_HDPE | HDPE | 3 | 1 | 1 | 1 | DRY_CARDBOARD 1 |
| Plastic | PLA_LDPE | LDPE | 4 | 3 | 1 | 0 | — |
| Plastic | PLA_MLP | Multi Layered Plastic | 3 | 1 | 0 | 2 | PLA_LDPE 1, PLA_HDPE 1 |
| Plastic | PLA_OTHER | Other Plastic (O) | 5 | 0 | 3 | 2 | PLA_LDPE 2 |
| Plastic | PLA_PET | PET | 4 | 1 | 2 | 1 | DRY_CARDBOARD 1 |
| Plastic | PLA_PP | PP | 2 | 1 | 0 | 1 | PLA_LDPE 1 |
| Plastic | PLA_PS | PS | 5 | 0 | 4 | 1 | DRY_CARDBOARD 1 |
| Plastic | PLA_PVC | PVC | 5 | 2 | 2 | 1 | DRY_PAPER 1 |
| Plastic | PLA_SUP | Single Use Plastic | 3 | 0 | 2 | 1 | PLA_HDPE 1 |
| Special Care | SPC_BATTERIES | Batteries (Non-IT) | 3 | 0 | 0 | 3 | DRY_METALS 2, PLA_OTHER 1 |
| Special Care | SPC_CFL | CFL / Tube Lights | 4 | 0 | 2 | 2 | DRY_PAPER 1, PLA_OTHER 1 |
| | **Total** | | **71** | **13** | **35** | **23** | |

**Never correct:** 11 of the 20 supported categories (Cardboard, Glass, Metals, Rags, Rubber, Wood,
Other Plastic, PS, Single Use Plastic, Batteries, CFL).

### 6.6 The 14 unsupported categories

For these, the correct behaviour is **no suggestion**: the operator picks the category manually.

| Group | Category | Name | Photos | No suggestion (correct) | Wrong suggestion | Suggested instead | RDF/Rejected status |
|---|---|---|---:|---:|---:|---|---:|
| Dry | DRY_COVID_OTHER | COVID / Other Waste | 4 | 0 | 4 | PLA_LDPE 2, PLA_PP 1, DRY_WOOD 1 | 0 |
| Dry | DRY_INERTS_RDF | Inerts / RDF / Mixed Waste | 5 | 2 | 3 | PLA_LDPE 2, DRY_CARDBOARD 1 | 0 |
| Dry | DRY_SWEEPINGS | Sweepings & Inerts | 3 | 2 | 1 | DRY_RAGS 1 | 0 |
| Special Care | SPC_CHEMICAL_CANS | Pesticide / Chemical Cans | 2 | 1 | 1 | PLA_HDPE 1 | 0 |
| Special Care | SPC_MEDICINES | Expired Medicines | 4 | 2 | 2 | PLA_HDPE 1, PLA_LDPE 1 | 1 |
| Special Care | SPC_OTHER | Other Special Care Waste | 4 | 1 | 3 | DRY_ALUMINIUM 1, PLA_OTHER 1, DRY_CARDBOARD 1 | 1 |
| Special Care | SPC_PAINT_DRUMS | Discarded Paint Drums | 4 | 1 | 3 | DRY_METALS 2, DRY_PAPER 1 | 0 |
| Special Care | SPC_SHARPS | Used Needles / Sharps | 5 | 1 | 4 | PLA_LDPE 1, DRY_RAGS 1, PLA_HDPE 1, DRY_CARDBOARD 1 | 0 |
| Special Care | SPC_THERMOMETERS | Broken Thermometers | 3 | 3 | 0 | — | 0 |
| Wet | WET_FOOD | Food Waste | 3 | 1 | 2 | PLA_MLP 1, PLA_PP 1 | 0 |
| Wet | WET_HORTICULTURE | Horticulture Waste | 3 | 1 | 2 | PLA_PS 1, PLA_LDPE 1 | 1 |
| Wet | WET_OTHER | Other Wet Waste | 3 | 1 | 2 | PLA_PS 1, PLA_HDPE 1 | 0 |
| Sanitary | SAN_OTHER | Other Sanitary Waste | 3 | 0 | 3 | DRY_PAPER 1, PLA_LDPE 1, DRY_CLOTHING 1 | 0 |
| Sanitary | SAN_SANITARY | Sanitary Waste | 3 | 2 | 1 | PLA_PVC 1 | 1 |
| | **Total** | | **49** | **18** | **31** | | **4** |

The mapping never routes an unsupported class to a supported category. These wrong suggestions come
from the model mistaking the object itself (for example, a syringe seen as LDPE plastic).

### 6.7 Categories the AI suggested

| Suggested category | Times suggested | Correct | Wrong |
|---|---:|---:|---:|
| PLA_LDPE | 17 | 3 | 14 |
| DRY_CARDBOARD | 7 | 0 | 7 |
| DRY_PAPER | 7 | 2 | 5 |
| PLA_HDPE | 7 | 1 | 6 |
| DRY_CLOTHING | 4 | 1 | 3 |
| PLA_OTHER | 4 | 0 | 4 |
| DRY_METALS | 4 | 0 | 4 |
| PLA_PP | 3 | 1 | 2 |
| PLA_PVC | 3 | 2 | 1 |
| DRY_ALUMINIUM | 2 | 1 | 1 |
| PLA_PET | 2 | 1 | 1 |
| DRY_RAGS | 2 | 0 | 2 |
| PLA_MLP | 2 | 1 | 1 |
| PLA_PS | 2 | 0 | 2 |
| DRY_WOOD | 1 | 0 | 1 |
| **Total** | **67** | **13** | **54** |

PLA_LDPE is heavily over-used: 14 of its 17 suggestions were wrong.

### 6.8 Confidence does not separate right from wrong

| AI confidence | Suggestions | Correct | Correct share |
|---|---:|---:|---:|
| 50–60% | 19 | 2 | 11% |
| 60–70% | 18 | 3 | 17% |
| 70–80% | 12 | 2 | 17% |
| 80–90% | 9 | 3 | 33% |
| 90–100% | 9 | 3 | 33% |

| | Suggestions | Average confidence | Lowest | Highest |
|---|---:|---:|---:|---:|
| Correct | 13 | 76% | 58% | 98% |
| Wrong | 54 | 69% | 51% | 96% |

Even above 90%, only 3 of 9 suggestions were right. A high score is not a safe sign on its own.

### 6.9 Effect of stricter thresholds

| Full / partial threshold | Correct | Wrong | No suggestion | Correct when suggesting | Wrong suggestions on unsupported (of 49) |
|---|---:|---:|---:|---:|---:|
| 0.5 / 0.6 (default) | 13 | 23 | 35 | 36% | 31 |
| 0.6 / 0.7 | 12 | 15 | 44 | 44% | 21 |
| 0.7 / 0.8 (suggested for a pilot) | 8 | 10 | 53 | 44% | 12 |
| 0.8 / 0.9 | 6 | 4 | 61 | 60% | 6 |

Stricter thresholds remove wrong suggestions but leave more photos with no suggestion.

### 6.10 Objects detected per photo

| Measure | Value |
|---|---:|
| Average | 6.2 |
| Median | 3 |
| Most in one photo | 64 |
| Photos with no objects detected | 15 |

---

## 7. What these results mean

| Finding | Meaning |
|---|---|
| All 44 local checks passed | The app, backend, model service and database work together as designed |
| AI outage gives "unavailable" in 7 ms, entries still recorded | The AI never blocks an operator |
| Server ignores a false "accepted" claim; nothing auto-commits | Audit data is trustworthy; AI can't change an entry by itself |
| CPU setting fixed | The service stays fast when many operators submit at once |
| 36% of suggestions correct; 63% of unsupported waste wrongly suggested | The model must stay a suggestion that the operator confirms |
| High confidence is not reliable | Raising thresholds helps but is not enough on its own |

## 8. Not covered by these tests

| Item | Why | Needed |
|---|---|---|
| Real `app.py` and sync engine | Not in this repo; a stand-in was used | The `AdaniApplication` source |
| Android system camera, iOS VisionCamera, permissions | No devices here | Devices and an app build |
| Photo upload queue, phone networking | Needs the real app | Devices and an app build |
| Accuracy on real Adani site photos | Only public photos available | Site photos (`./cn classify export-photos`), then `./cn ai-eval` |
| Production server sizing | Server unknown | Its core count, to set workers and `CN_INTRA_OP_THREADS` |

## 9. How to reproduce

```bash
bash local_test/run_local_stack.sh                    # whole path over HTTP: start, test, stop (44 checks)
cd circularnet && ./.venv/bin/python -m pytest tests -q
cd mobile && npx tsc --noEmit && npx jest
cd backend && ./.venv/bin/python -m pytest -q
cd circularnet && ./cn ai-eval                        # model statistics (section 6)
cd circularnet && ./cn ai-eval --full 0.7 --partial 0.8
```

Raw results: `local_test/results/` (`main.json`, `outage.json`, `run.log`, Jest logs) and
`circularnet/outputs/ai_eval/` (`ai_eval.json`, `ai_eval.md`).
