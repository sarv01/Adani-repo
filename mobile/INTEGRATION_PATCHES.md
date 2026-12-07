# Applying the AI-classification modules to the Adani app

The React Native app and the Flask backend were **not in this repository**, so the
existing files below were not edited. Everything new is in `mobile/src/` (mirrors the
app's `src/`) and `backend/` (goes into `Adani Backend/`). This page lists the small,
exact edits to make in the existing files.

The snippets follow the architecture as described (file names, `setDraftPhoto`,
`recordCapturedPhoto`, `LocalPhoto` fields). **Read each real file before applying a
snippet and adapt names to what is actually there.** None of the snippets changes
existing behaviour while `AI_CLASSIFICATION_MODE` is `off` (the default).

Repository layout evidence: `circularnet/tests/test_classifier_manifest.py` expects
`../Adani Backend/app.py`, so the original layout was:

```
AdaniApplication/
  src/                 <- copy mobile/src/* here (new files only; nothing overwritten)
  Adani Backend/       <- copy backend/*.py and backend/migrations/* here
  circularnet/         <- this repository's circularnet/
  shared/              <- this repository's shared/ (used by tests only)
```

## Files that must NOT change

`CaptureScaleScreen.tsx`, `ocrService.ts`, `OcrReviewScreen.tsx`, `cameraService.ts`,
`CameraPreview.tsx`, `CameraPreview.android.tsx`, OCR thresholds, `weight_source`
values, the manual weight fallback, and the Android system-camera
(`react-native-image-picker`) / iOS VisionCamera split. The classifier only *reads*
the WASTE photo file that `cameraService.ts` already saved, and refuses SCALE photos.

## 1. Dependencies

None new. Uses `@reduxjs/toolkit`, `react-redux`, `react-native-svg` and
`@react-native-async-storage/async-storage`, which the app already has.

## 2. Copy the new files

```
src/config/adaniClassMapping.ts
src/services/wasteClassification/{types,config,resultBuilder,modelAdapter,classificationService,index}.ts
src/store/aiClassificationSlice.ts
src/store/aiClassificationThunks.ts
src/data/aiClassificationStore.ts
src/services/sync/aiAuditPayload.ts
src/features/capture/components/{AiSuggestionPanel,DetectionOverlay,DetectionList}.tsx
src/features/capture/components/{overlayGeometry,detectionColours}.ts
__tests__/*.test.ts(x)          (parity tests auto-skip without ../shared)
```

`AiSuggestionPanel` uses neutral colours in its `StyleSheet`; swap them for the app theme.

## 3. `src/services/api/endpoints.ts`

```ts
WASTE_CLASSIFICATIONS: '/api/v1/waste-classifications',
```

## 4. A single place that builds the classifier's dependencies

New file `src/services/wasteClassification/instance.ts` (adapt the three imports):

```ts
import Config from 'react-native-config';                 // or however the app reads env
import { API_BASE_URL } from '../api/client';             // existing base URL (…/aiml/adanibackend)
import { getAccessToken } from '../api/client';           // existing JWT accessor
import { isOnline } from '../sync/SyncEngine';            // existing connectivity check
import {
  createBackendModelAdapter, createFetchMultipartPost, createMockModelAdapter,
  resolveAiClassificationConfig, type ClassificationDeps,
} from '.';

export const aiConfig = resolveAiClassificationConfig(Config, __DEV__);

const adapter =
  aiConfig.mode === 'backend'
    ? createBackendModelAdapter(
        createFetchMultipartPost(API_BASE_URL, getAccessToken),
        aiConfig.endpointPath,
        aiConfig.thresholds,
      )
    : aiConfig.mode === 'mock'
      ? createMockModelAdapter(aiConfig.thresholds)
      : null;

export const aiDeps = (signal?: AbortSignal): ClassificationDeps => ({
  config: aiConfig, adapter, isOnline, ...(signal ? { signal } : {}),
});
```

If `client.ts` already sends multipart with the JWT and refresh logic, implement
`MultipartPost` on it instead of `createFetchMultipartPost`, so token refresh behaves
like every other call.

## 5. Root reducer / store

```ts
import { aiClassificationReducer } from './aiClassificationSlice';
// …
aiClassification: aiClassificationReducer,
```

## 6. Persistence (`src/data/localStore.ts` or wherever the store is hydrated)

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadAiClassificationState, saveAiClassificationState } from './aiClassificationStore';
import { aiStateRestored } from '../store/aiClassificationSlice';

// at startup, beside the existing draft/batch hydration:
store.dispatch(aiStateRestored(await loadAiClassificationState(AsyncStorage)));

// persist on change (same pattern/throttle the app uses for drafts):
let last = store.getState().aiClassification;
store.subscribe(() => {
  const next = store.getState().aiClassification;
  if (next !== last) { last = next; void saveAiClassificationState(AsyncStorage, next); }
});
```

`loadAiClassificationState` turns any request that was in flight when the app died
into `UNAVAILABLE/INTERRUPTED` (no endless spinner, no silent re-send) and drops
malformed data. Prune with `pruneAiClassificationState(state, liveEntryUuids)` where
the app already cleans up synced batches.

## 7. `CaptureWasteScreen.tsx`

Right after the existing `recordCapturedPhoto(...)` + `dispatch(setDraftPhoto(...))`,
and **before** the existing `navigation.navigate('SelectCategory')`:

```ts
import { classifyDraftPhoto } from '../../../store/aiClassificationThunks';
import { recordDiscarded } from '../../../store/aiClassificationSlice';
import { aiDeps } from '../../../services/wasteClassification/instance';

const aiAbort = useRef<AbortController | null>(null);

// on a retake, before saving the new photo:
aiAbort.current?.abort();
if (previousWastePhoto) dispatch(recordDiscarded({ localPhotoId: previousWastePhoto.local_photo_id }));

// after setDraftPhoto(photo):
aiAbort.current = new AbortController();
void dispatch(classifyDraftPhoto(photo, aiDeps(aiAbort.current.signal)));   // NOT awaited
navigation.navigate('SelectCategory');                                     // unchanged
```

Classification runs in the background; navigation is never delayed. `photo` is the
`LocalPhoto` the app just saved (WASTE). It is read, never modified: `file_hash`,
`size_bytes` and the upload queue are untouched.

## 8. `SelectCategoryScreen.tsx`

```tsx
import { AiSuggestionPanel } from '../components/AiSuggestionPanel';
import { operatorDecided, selectAiRecordForPhoto } from '../../../store/aiClassificationSlice';
import { classifyDraftPhoto } from '../../../store/aiClassificationThunks';
import { aiDeps } from '../../../services/wasteClassification/instance';

const wastePhoto = /* the draft's WASTE LocalPhoto, as the screen already has it */;
const aiRecord = useSelector((s: RootState) => selectAiRecordForPhoto(s, wastePhoto));
const masterName = (code: string) => categories.find(c => c.code === code)?.name ?? code;

// above the existing list:
<AiSuggestionPanel
  record={aiRecord}
  photoUri={wastePhoto ? `file://${wastePhoto.file_path}` : undefined}
  selectedCategoryCode={selectedCode}            // the existing single-select state
  onSelectCategory={onSelectCategory}            // the SAME handler the rows use
  onChooseAnother={() => listRef.current?.scrollToIndex({ index: 0 })}
  onRetry={wastePhoto ? () => dispatch(classifyDraftPhoto(wastePhoto, aiDeps())) : undefined}
  categoryName={masterName}
/>

// in the existing "continue" handler, right after the existing setDraftCategory(...):
if (wastePhoto) {
  dispatch(operatorDecided({ localPhotoId: wastePhoto.local_photo_id, confirmedCategoryCode: selectedCode }));
}
```

The list still shows all 34 master categories, unfiltered. Nothing is pre-selected.
`__tests__/categoryScreenFlow.test.tsx` exercises exactly this wiring on a stand-in screen.

## 9. `src/domain/types.ts` / `EntryDraft`

No change required: AI state is keyed by the WASTE photo's `local_photo_id` and
matched on `file_hash`. `captureSlice.ts` is unchanged; the
category committed to the draft remains the only category that reaches the server.

## 10. `src/services/sync/SyncEngine.ts` (only after backend step B2 is deployed)

Where each entry of the `POST /api/v1/waste-entries` batch is built:

```ts
import { buildAiAuditPayload } from './aiAuditPayload';
import { aiConfig } from '../wasteClassification/instance';

const aiRecord = wasteLocalPhotoId ? state.aiClassification.byPhotoId[wasteLocalPhotoId] : null;
const ai = aiConfig.syncAuditEnabled ? buildAiAuditPayload(aiRecord, entry.category_code) : null;
const item = { ...existingEntryPayload, ...(ai ? { ai_classification: ai } : {}) };
```

Gate: `AI_SYNC_AUDIT_ENABLED=true` only after the backend accepts the field. Idempotency
(`client_entry_uuid`), 207 handling, `since_seq`, retries and the photo upload queue
(3 concurrent) are untouched.

---

# Backend (`Adani Backend/`)

## B1. Register the proxy route (`app.py`)

```python
from waste_classification_api import create_waste_classification_blueprint

app.register_blueprint(
    create_waste_classification_blueprint(
        auth_required=jwt_required,          # the existing operator JWT decorator
        error_response=error_response,       # the existing (code, message, status) error builder, if any
    ),
    url_prefix="/api/v1",
)
```

## B2. Accept the optional audit (`POST /api/v1/waste-entries` handler)

Run the migration first (`migrations/2026_12_03_001_ai_classification_audit.up.sql`).
Inside the existing per-entry transaction, after the entry row is inserted:

```python
from ai_audit import parse_ai_classification, insert_ai_classification

audit, ai_warnings = parse_ai_classification(item.get("ai_classification"),
                                             committed_category_code=category_code)
if audit:
    insert_ai_classification(cursor, client_entry_uuid=item["client_entry_uuid"],
                             waste_entry_id=entry_id, audit=audit)
```

If the existing request validation rejects unknown keys, add `ai_classification` to
the allowed optional keys. An invalid audit is dropped with a warning; it never fails
the entry. `category_id` is resolved from the entry's own category exactly as today.

## B3. (Optional) expose it on `GET /api/v1/waste-entries`

```python
from ai_audit import fetch_ai_classifications
ai = fetch_ai_classifications(cursor, [e["client_entry_uuid"] for e in page])
for e in page:
    if e["client_entry_uuid"] in ai: e["ai_classification"] = ai[e["client_entry_uuid"]]
```
