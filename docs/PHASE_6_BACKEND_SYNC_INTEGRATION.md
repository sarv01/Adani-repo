# Phase 6: Backend, database and sync

`Adani Backend/` was not available, so the backend work is delivered as two modules, a migration and
tests in `backend/`, plus the exact hook points (`mobile/INTEGRATION_PATCHES.md`, B1–B3).
Nothing here replaces or duplicates an existing route, table or auth mechanism.

## B1. Proxy route: `backend/waste_classification_api.py`

`create_waste_classification_blueprint(auth_required=<existing JWT decorator>, error_response=<existing builder>)`

* `POST /api/v1/waste-classifications` (operator JWT): validates the upload (present, non-empty,
  ≤10 MB, JPEG/PNG by magic bytes), forwards it to `{WASTE_MODEL_SERVICE_URL}/v1/classify` with
  `X-Model-Service-Key`, and returns the service's JSON. The operator's JWT is **not** forwarded.
  Correlation ids are sanitised (header-injection test).
* `GET /api/v1/waste-classifications/status` → `{enabled}`.
* Every service problem (not configured, unreachable, timeout, 5xx, wrong key, bad body) → **503
  `AI_UNAVAILABLE`**, which the app shows as "unavailable" and falls back to manual selection. Service
  400 → 400 `INVALID_IMAGE`. Internal details never reach the client.
* Stdlib `urllib` transport (no new dependency), redirects refused (the key never follows one), plain
  http allowed only to loopback unless `WASTE_MODEL_SERVICE_ALLOW_HTTP=1`.
* No persistence; `waste_entry` is untouched. The route mounts under the existing `/api/v1`, so
  `PrefixMiddleware` adds `/aiml/adanibackend` as usual.

## B2. Optional audit: `backend/ai_audit.py` + migration

Migration `backend/migrations/2026_12_03_001_ai_classification_audit.{up,down}.sql` adds **one new
table**, `ai_classification_audit`. No existing table is altered; the 34 `waste_category` rows are
not touched. `waste_entry.category_id` stays the operator-confirmed category with its foreign key.

| Column | Meaning |
|---|---|
| `client_entry_uuid` (unique) | idempotency key, same as the entry's |
| `waste_entry_id` | the entry's id at sync time |
| `classification_status` | PREDICTED / RDF_REJECTED / LOW_CONFIDENCE / UNAVAILABLE / ERROR |
| `source_class`, `source_class_index` | original model prediction |
| `suggested_category_code` | one of the 20, or NULL |
| `ai_confidence`, `mapping_status`, `rejection_reason`, `unavailable_reason` | |
| `model_version`, `mapping_version` | exact weights and policy |
| `confirmed_category_code` | must equal the entry's committed category |
| `operator_decision`, `operator_overrode` | **recomputed on the server**, not trusted from the client |
| `detections_json` | up to 50 per-object records with boxes |
| `classified_at`, `decided_at` | converted to Asia/Kolkata |

CHECK constraints (enforced from MySQL 8.0.16): valid status; `RDF_REJECTED` can never be a
suggested or confirmed category; a suggestion exists if and only if the status is PREDICTED;
valid decision; confidence in [0,1]. `ai_audit.py` enforces the same rules in Python.

`parse_ai_classification()` is designed so that **AI can never break sync**:

* the field is optional; older apps never send it;
* an invalid audit is dropped with a warning and the entry is processed exactly as today;
* the audit is dropped if its confirmed category differs from the entry's committed category;
* `insert_ai_classification()` uses `INSERT … ON DUPLICATE KEY UPDATE id = id`: a retried batch neither
  duplicates nor rewrites the record (first write wins), matching `client_entry_uuid` idempotency.

## Sync compatibility

| Concern | Effect |
|---|---|
| `client_entry_uuid` idempotency | unchanged; audit keyed by the same uuid |
| Batch and entry submission, HTTP 207 | unchanged; audit warnings can be added to an entry's 207 result |
| `since_seq` pull | unchanged; optional `fetch_ai_classifications()` to enrich GET |
| Photo upload queue (3 concurrent), retries | unchanged; the classifier never touches the queue |
| Offline capture | unchanged; classification is skipped offline |
| Corrections and voids | unchanged; a CORRECT entry has its own uuid; nothing is rewritten |
| New app → old server | the app sends `ai_classification` only when `AI_SYNC_AUDIT_ENABLED=true`, so it cannot hit a server that rejects unknown keys |
| Old app → new server | field absent → nothing stored |

## Deployment

1. Model service host (CPU works; a GPU host will be faster):
   ```bash
   cd circularnet && python3.12 -m venv .venv && ./.venv/bin/pip install -e ".[gui]" gunicorn
   bash scripts/download_model.sh
   export CN_SERVICE_API_KEY=<long random secret>
   # workers x threads = about the host's core count (here: 28 cores = 4 x 7)
   export CN_INTRA_OP_THREADS=7
   ./.venv/bin/gunicorn -w 4 -b 127.0.0.1:8601 --timeout 30 'circularnet.service:create_app()'
   ```
   Keep it off the public nginx config: only the backend calls it. Each worker holds the model (~0.5 GB).

   **Always set `CN_INTRA_OP_THREADS`.** Without it, each worker uses every core and the workers
   compete for the CPU. Measured on the 28-core test host during local pre-deployment testing
   (2026-12-03):

   | Workers × threads | One photo (p50) | 8 at once (slowest) | 16 at once (slowest) |
   |---|---|---|---|
   | 2 × default (all cores) | 629–806 ms | 3.6–4.4 s | 7.5–8.2 s, over the backend's 6 s timeout |
   | 2 × 14 | 211 ms | 0.93 s | 1.38 s |
   | 4 × 7 (recommended here) | 223 ms | 0.71 s | 1.04 s |
   | 7 × 4 | 270 ms | 0.77 s | 1.02 s |

   One photo at a time stays fast either way. The difference shows only when several operators
   submit photos at once. For a different host, keep workers × threads at about its core count,
   and rerun `bash local_test/run_local_stack.sh`, which checks that a burst of 16 photos finishes
   inside the backend's timeout.
2. Backend: copy `waste_classification_api.py` and `ai_audit.py` into `Adani Backend/`; set
   `WASTE_MODEL_SERVICE_URL`, `WASTE_MODEL_SERVICE_KEY` (same secret), optionally
   `WASTE_MODEL_SERVICE_TIMEOUT=6`; apply B1. Restart Gunicorn. No nginx change: same app, same prefix.
3. Database: run the `up` migration; then apply B2 and B3.
4. App: build with `AI_CLASSIFICATION_MODE=backend`; after step 3 is live, `AI_SYNC_AUDIT_ENABLED=true`.
5. Rollback: app `AI_CLASSIFICATION_MODE=off`; backend unset `WASTE_MODEL_SERVICE_URL` (route → 503);
   database `down` migration (drops only the audit table).

**Pending external information:** the host for the model service, the secret, and the production
values above. Nothing in this repository contains real server credentials, and none are compiled into
the app.

## Tests (`backend/`, 54)

* `test_waste_classification_api.py` (23): JWT required; forwarding with the server key and not the JWT;
  sanitised ids; JPEG/PNG; validation errors; not configured → 503 with no call; five failure modes →
  503 with no leak; service 400; status route; injected error model; config parsing; multipart encoding
  round-trips through Werkzeug.
* `test_ai_audit.py` (30): parsing rules (15 invalid cases dropped with warnings), override recomputed,
  IST conversion, code lists equal the shared contract, parameterised SQL, and **against a real MySQL
  8.0.46 container**: migration re-runnable, insert/fetch, idempotent retry keeps the first write,
  IST timestamps, JSON column, CHECK constraints rejecting `RDF_REJECTED` as a category and a rejected
  status with a suggestion, down migration removes only the audit table.
* `test_e2e_live_service.py` (1): backend proxy → live `./cn serve` → real model → `DRY_ALUMINIUM`;
  the captured response was then parsed by the app's TypeScript and matched exactly.
