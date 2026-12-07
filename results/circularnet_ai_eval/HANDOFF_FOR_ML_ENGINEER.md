# CircularNet / Adani category classifier: handoff for the ML engineer

You are receiving a working scaffold, not a trained model. Nothing here has been trained on Adani data.
Your job: label photos by hand against the 34 Adani categories, then use this code to train and measure a
classifier. Read this page, then `docs/FINE_TUNING_PLAN.md`, `docs/DATA_EXPORT_SPEC.md` and `docs/CLASSIFIER.md`.

## What is in the box

| Path | What it is |
|---|---|
| `src/circularnet/` | Segmentation pipeline around Google's CircularNet v1 (ONNX): preprocess, detector, postprocess, taxonomy mapping, GUI, evaluation |
| `src/circularnet/classifier/` | Photo-level classifier: manifest and validator, grouped splits, metrics, DINOv2 probe, ONNX export, exporter for the backend API |
| `tests/` | Unit tests (`pytest`). Tests marked `model` need the downloaded CircularNet model |
| `docs/` | Model notes, fine-tuning plan, data export spec, classifier guide |
| `test_dataset/` | 120 public photos (Wikimedia, filename carries the category, `README.md` has sources and licences). A smoke test only, not site data |
| `data/samples/` | A few sample images |
| `scripts/` | `download_model.sh` (fetches the model, verifies SHA-256), `verify_install.sh`, dataset builders |
| `cn` | Wrapper that runs the project's virtualenv: `./cn <command>` |

Not included, on purpose: the 457 MB model files (run `./scripts/download_model.sh`), the virtualenv, the
real exported site photos (private), and any API key.

## Setup

```bash
python3.12 -m venv .venv
./.venv/bin/python -m pip install -e ".[dev,gui,train]"
./scripts/download_model.sh
./scripts/verify_install.sh
```

## The two labelling jobs (pick with the plan, in `FINE_TUNING_PLAN.md`)

**A. Photo-level label (recommended first).** One category per photo: "what is this photo of". Fill a
`manifest.csv` with the columns in `docs/DATA_EXPORT_SPEC.md` (required: `file, client_entry_uuid, site_code,
captured_at, category_code, photo_type, file_hash`). `category_code` must be one of the 34 codes below. Use
`audited` and `audit_category_code` for your own manual label when it differs from the operator's tag; training
uses the audited label. Then:

```bash
./cn classify validate manifest.csv
./cn classify baseline manifest.csv --final --learning-curve 1 2 3
./cn classify export-onnx outputs/classifier/baseline
```

Splits are grouped by site-day so one pile never appears on both sides of the test line. Keep that grouping
when you add your own data: put real `site_code` and `captured_at` values in the manifest.

**B. Instance segmentation (optional, later).** Polygon or mask annotation per object, for fine-tuning
CircularNet itself. See Path B in the plan. Not needed for a first model.

## The 34 categories

`Reachable` means the pretrained CircularNet can ever output that category (mapping policy `adani-cn50-2026.12.1`, `../docs/PHASE_2_ADANI_TAXONOMY.md`). The `NO` rows need your labelled
data; no threshold tuning will produce them.

| Group | Code | Name | Reachable |
|---|---|---|---|
| DRY | DRY_PAPER | Paper Cardboard | yes |
| DRY | DRY_CARDBOARD | Cardboard & Cartons | yes |
| DRY | DRY_RAGS | Rags | yes |
| DRY | DRY_RUBBER | Rubber | yes |
| DRY | DRY_WOOD | Wood / Furniture | yes |
| DRY | DRY_CLOTHING | Discarded Clothing | yes |
| DRY | DRY_METALS | Metals | yes |
| DRY | DRY_ALUMINIUM | Aluminium | yes |
| DRY | DRY_GLASS | Glass (all kinds) | yes |
| DRY | DRY_INERTS_RDF | Inerts / RDF / Mixed Waste | NO (never inferred from rejected objects) |
| DRY | DRY_SWEEPINGS | Sweepings & Inerts | NO |
| DRY | DRY_COVID_OTHER | COVID / Other Waste | NO |
| PLASTIC | PLA_PET | PET | yes |
| PLASTIC | PLA_HDPE | HDPE | yes |
| PLASTIC | PLA_PVC | PVC | yes |
| PLASTIC | PLA_LDPE | LDPE | yes |
| PLASTIC | PLA_PP | PP | yes |
| PLASTIC | PLA_PS | PS | yes |
| PLASTIC | PLA_OTHER | Other Plastic (O) | yes |
| PLASTIC | PLA_SUP | Single Use Plastic | yes (disposable PP forms, PARTIAL) |
| PLASTIC | PLA_MLP | Multi Layered Plastic | yes |
| WET | WET_FOOD | Food Waste | NO |
| WET | WET_HORTICULTURE | Horticulture Waste | NO |
| WET | WET_OTHER | Other Wet Waste | NO |
| SANITARY | SAN_SANITARY | Sanitary Waste | NO |
| SANITARY | SAN_OTHER | Other Sanitary Waste | NO |
| SPECIAL_CARE | SPC_PAINT_DRUMS | Discarded Paint Drums | NO |
| SPECIAL_CARE | SPC_CHEMICAL_CANS | Pesticide / Chemical Cans | NO |
| SPECIAL_CARE | SPC_CFL | CFL / Tube Lights | yes |
| SPECIAL_CARE | SPC_MEDICINES | Expired Medicines | NO |
| SPECIAL_CARE | SPC_THERMOMETERS | Broken Thermometers | NO |
| SPECIAL_CARE | SPC_BATTERIES | Batteries (Non-IT) | yes |
| SPECIAL_CARE | SPC_SHARPS | Used Needles / Sharps | NO |
| SPECIAL_CARE | SPC_OTHER | Other Special Care Waste | NO |

## Things that will bite you

- **Plastic resin (PET, HDPE, PVC, LDPE, PP, PS) is hard to tell from a photo.** Confirm labels from the resin
  code on the item where visible, and consider a coarser label for ambiguous ones.
- **Do not claim accuracy from `test_dataset/`.** It is public internet photos grouped by photographer. The
  documented figures there (26.7% top-1) show only that the pipeline runs.
- **The pretrained model confuses materials outside a conveyor belt**, for example green glass as PET. See
  `docs/MODEL_NOTES.md` and the README's "Domain sensitivity".
- **Rare categories** (sharps, medicines, thermometers, paint drums) need deliberate collection; expect few
  examples. `docs/DATA_EXPORT_SPEC.md` says how many per category and how to balance.
- **Privacy:** real site photos can show faces, badges and documents. Keep them off shared drives. The exporter
  strips GPS; raw photos on the server still carry it.
- **Licence:** the CircularNet weights ship with no LICENSE file. Confirm with Google
  (`waste-innovation-external@google.com`) before any commercial use. DINOv2 (the classifier backbone) is Apache-2.0.
- **Exporter:** `./cn classify export-photos` reads the API key from the `ADANI_API_KEY` environment variable
  only. Ask the project owner for a key and the right server; none is included here.
