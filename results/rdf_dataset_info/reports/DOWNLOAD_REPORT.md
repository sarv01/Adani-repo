# Adani RDF_REJECTED test dataset - download report

Location: `datasets/adani_rdf_test/` (workspace root). Test-only; no models trained or modified.

| Code | Folder | Target | VERIFIED | PROXY (not counted) | Status |
|---|---|---|---|---|---|
| DRY_INERTS_RDF | 01_dry_inerts_rdf | 5 | 5 | 0 | COMPLETE |
| DRY_SWEEPINGS | 02_dry_sweepings | 5 | 4 | 1 | INCOMPLETE |
| DRY_COVID_OTHER | 03_dry_covid_other | 5 | 5 | 0 | COMPLETE |
| WET_FOOD | 04_wet_food | 5 | 3 | 1 | INCOMPLETE |
| WET_HORTICULTURE | 05_wet_horticulture | 5 | 5 | 0 | COMPLETE |
| WET_OTHER | 06_wet_other | 5 | 5 | 0 | COMPLETE |
| SAN_SANITARY | 07_san_sanitary | 5 | 5 | 0 | COMPLETE |
| SAN_OTHER | 08_san_other | 5 | 0 | 0 | PENDING_DEFINITION |
| SPC_PAINT_DRUMS | 09_spc_paint_drums | 5 | 5 | 0 | COMPLETE |
| SPC_CHEMICAL_CANS | 10_spc_chemical_cans | 5 | 5 | 0 | COMPLETE |
| SPC_MEDICINES | 11_spc_medicines | 5 | 5 | 0 | COMPLETE |
| SPC_THERMOMETERS | 12_spc_thermometers | 5 | 4 | 1 | INCOMPLETE |
| SPC_SHARPS | 13_spc_sharps | 5 | 5 | 0 | COMPLETE |
| SPC_OTHER | 14_spc_other | 5 | 0 | 0 | PENDING_DEFINITION |

**Total VERIFIED: 56 / 70**. Total files on disk incl. proxy: 59.

## Sources used
- TACO (github.com/pedropro/TACO, CC BY 4.0): WET_FOOD (3), WET_OTHER (5, label "Tissues"). Original COCO annotations preserved in each `annotations/` folder.
- Wikimedia Commons (reputable public repository; per-file CC BY / CC BY-SA / public domain licences, recorded per image in the manifest): all other categories. No bounding boxes (none fabricated).

## Not used
- Roboflow Universe datasets (ProjectVerba, MultiTrash, Abnandan): need an API key/login; none was available, access was not bypassed.
- Mendeley datasets (Bangladeshi E-Waste, MWCD): large archives; not downloaded (e-waste is irrelevant to these categories; MWCD not needed once Commons candidates sufficed).
- No PET/HDPE/PVC/LDPE/PP/PS images were collected.

## Gaps and caveats
- **SAN_OTHER, SPC_OTHER: PENDING_DEFINITION.** No Adani master-data/application documentation was available. Please provide the official definitions (incl. what a Security Reject Article is) and example lists. See PENDING_DEFINITION.txt in each folder.
- **WET_FOOD: 3/5.** TACO has only 7 food-waste images, few usable; Wikimedia Commons image downloads were rate-limited (HTTP 429) so more could not be fetched. 1 PROXY (bread) kept in `proxy/`.
- **SPC_THERMOMETERS: 4/5.** All are intact glass thermometers; no broken/shattered ones found. 1 PROXY kept.
- Many images are product/object photos, not actual waste: SAN_SANITARY (unused products), SPC_MEDICINES (expiry cannot be verified from image), thermometers (intact). Classification is by object type.
- DRY_SWEEPINGS images show sweeping operations with debris, not clean heaps of sweepings.
- Commons images are 1024px-wide downscaled copies; some contain small, non-identifiable people. Attribution required for CC BY/BY-SA files (see source_licenses.csv).
- Category assignment was done by my visual review of each image; it is not an independent human check, so please spot-check.

## Checks
- All images opened with Pillow; SHA-256 and perceptual-hash de-duplication run: 0 duplicates found, no image stored twice.