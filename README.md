# Adani Waste Detection

**The AI suggests. The operator decides.**

![Status](https://img.shields.io/badge/status-modules%20tested%2C%20app%20patches%20pending-orange)
![Categories](https://img.shields.io/badge/Adani%20categories-34-15803D)
![AI-suggested](https://img.shields.io/badge/AI--suggested-20%20of%2034-15803D)
![React Native](https://img.shields.io/badge/mobile-React%20Native%20%2B%20TypeScript-171717)
![Backend](https://img.shields.io/badge/backend-Flask%20%2B%20MySQL-171717)

[![Watch the 21-second launch video](brag-output/brag.jpg)](brag-output/brag.mp4)

<sub>Click the image to play the 21-second launch video (`brag-output/brag.mp4`).</sub>

AI-suggested waste categories for the Adani waste-management app. An operator photographs waste, the AI **suggests** one of the 34 Adani categories, and the operator confirms it or picks another. The AI never selects a category by itself, and it never blocks recording an entry.

> **Status.** The mobile modules and the backend proxy are written and tested as drop-in code, but the patches to the real app screens are not applied or device-tested. The real React Native app and Flask `app.py` were not in this repository. See [mobile/INTEGRATION_PATCHES.md](mobile/INTEGRATION_PATCHES.md).

## See it in 21 seconds

| | |
|---|---|
| ![34 categories of waste. Which one is this?](brag-output/stills/01-hook.jpg) | ![The AI checks it in the background](brag-output/stills/02-detect.jpg) |
| **1. The question.** 34 Adani categories. | **2. The check.** The photo is classified in the background and the operator can already choose. |
| ![AI Suggested Category: Cardboard & Cartons](brag-output/stills/03-suggest.jpg) | ![Suggestion selected](brag-output/stills/04-confirm.jpg) |
| **3. The suggestion.** "It never selects anything by itself." | **4. The confirmation.** The operator taps Confirm and the category is selected. |
| ![RDF / Rejected](brag-output/stills/05-refuse.jpg) | ![The AI suggests. The operator decides.](brag-output/stills/06-punchline.jpg) |
| **5. The refusal.** For 14 categories the AI doesn't guess. | **6. The rule.** The AI suggests. The operator decides. |

The photos in the video are drawn placeholders, and the on-screen text is quoted from the app's suggestion panel. The video makes no accuracy claim. See [Accuracy](#accuracy) below. The editable source is in [brag-output/composition/](brag-output/composition/), and the plan is in [brag-output/brag-plan.md](brag-output/brag-plan.md).

## How it works

```
Capture waste photo  ->  save photo  ->  classify in the background
        ->  Select Category screen shows "AI Suggested Category"
        ->  operator taps "Confirm suggestion" or "Select another category"
        ->  existing commit, weigh and sync
```

- **34 categories** in total (Dry, Plastic, Wet, Sanitary, Special Care). The mapping is in [shared/adani_class_mapping.json](shared/adani_class_mapping.json).
- **20 can be suggested** by the AI. The other **14** are never suggested; the app shows "RDF / Rejected — AI unable to separately classify this item" and the operator chooses.
- An unrecognised item gets the status `RDF_REJECTED`. It is never turned into `DRY_INERTS_RDF`.
- AI is off by default (`AI_CLASSIFICATION_MODE` = `off`). With it off, nothing in the existing app changes.
- A suggestion is draft metadata only. Nothing is saved until the operator commits a category through the existing entry flow.

## Models in the cascade

The classification cascade that this app is meant to call runs in a separate service (the `model_comparison_tool` project), not in this repository.

| Role | Model | Where it runs |
|---|---|---|
| First answer | PE-Core-B-16 (Meta Perception Encoder, zero-shot, via `open_clip`, `pretrained="meta"`) | Local GPU. The photo stays on the server. |
| Second check | `google/siglip2-base-patch16-224`. It must agree with the first answer unless the score is at least 0.9. | Local GPU |
| Fallback when the local answer is not good enough | `gemini-2.5-flash` | Google API. Only these photos leave the server. |
| Last resort | A person chooses the class | Phone or review page |

The earlier RF-DETR / CircularNet pipeline (50 classes) that the first version of this integration was built around has been removed from this repository. The docs and some tests still refer to it.

## Repository layout

| Path | What it is |
|---|---|
| `mobile/src/` | Drop-in React Native modules: class mapping, classification service, Redux slice and thunks, `AiSuggestionPanel`, `DetectionOverlay`, `DetectionList` |
| `mobile/__tests__/` | Jest tests for those modules |
| `mobile/INTEGRATION_PATCHES.md` | The exact edits to make in the existing app files |
| `backend/waste_classification_api.py` | Authenticated proxy route `POST /api/v1/waste-classifications`. The app never holds the model-service URL or key. |
| `backend/ai_audit.py`, `backend/migrations/` | Optional audit record of each suggestion and the operator's decision, plus the MySQL migration (up and down) |
| `backend/tests/` | pytest suite |
| `shared/` | The class mapping and parity cases shared by Python and TypeScript |
| `docs/` | Phase reports 1 to 6, the final implementation report and the test results |
| `reports/`, `research_notes/` | Research on open models for Adani waste detection |
| `results/` | Evaluation outputs kept from the CircularNet runs (`circularnet_ai_eval/`, `local_test/`) and the RDF dataset manifests and licences (`rdf_dataset_info/`) |
| `brag-output/` | A 21-second launch video of the flow (`brag.mp4`) with its editable source |

## Getting started

```bash
# Mobile modules: type-check and test in isolation
cd mobile
npm install
npm run typecheck
npm test

# Backend proxy tests
cd ../backend
python3 -m venv .venv && ./.venv/bin/pip install flask pymysql pytest
./.venv/bin/python -m pytest
```

The backend reads these environment variables:

| Variable | Meaning |
|---|---|
| `WASTE_MODEL_SERVICE_URL` | Model service address, for example `http://127.0.0.1:8601`. Unset means the feature is off and the route returns 503. |
| `WASTE_MODEL_SERVICE_KEY` | Shared secret for the model service |
| `WASTE_MODEL_SERVICE_TIMEOUT` | Seconds, default 6 (the app gives up at 8) |
| `WASTE_MODEL_SERVICE_ALLOW_HTTP` | Set to `1` to allow plain http to a non-loopback host, private networks only |

Some backend tests need MySQL 8 or a running model service. Check each test file's header before relying on a full run.

## Accuracy

The accuracy of the original CircularNet model on 120 public test photos was low: 31 right (26%), 35 with no suggestion (29%) and 54 wrong (45%). These photos were not taken at Adani sites, so treat them as an indication only. The details are in [docs/TEST_RESULTS_REPORT.md](docs/TEST_RESULTS_REPORT.md). That is why the AI only suggests and the operator always decides. Real site photos are needed to calibrate thresholds and measure field accuracy for the cascade.

## What is not here

- The real React Native app and the Flask `app.py`. The code in `mobile/` and `backend/` is meant to be copied into them.
- The classifier service itself.
- Model files, virtual environments and `node_modules`.
- The datasets' photos. Only manifests, licences and label files were kept.
- The `circularnet/` and `local_test/` folders. Docs that mention them describe the earlier version.

## Credits

Music in the launch video: Sascha Ende, ende.app (CC BY 4.0). Sound effects: Kenney.nl (CC0).
