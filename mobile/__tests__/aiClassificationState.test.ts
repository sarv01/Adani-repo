import { configureStore } from '@reduxjs/toolkit';
import {
  AI_STATE_STORAGE_KEY,
  loadAiClassificationState,
  pruneAiClassificationState,
  saveAiClassificationState,
  type KeyValueStorage,
} from '../src/data/aiClassificationStore';
import { buildClassificationResult, unavailableResult } from '../src/services/wasteClassification/resultBuilder';
import type { LocalPhotoRef } from '../src/services/wasteClassification/types';
import { buildAiAuditPayload } from '../src/services/sync/aiAuditPayload';
import {
  aiClassificationReducer,
  aiStateRestored,
  classificationCompleted,
  classificationStarted,
  operatorDecided,
  recordDiscarded,
  sanitiseRestoredAiState,
  selectAiRecordForPhoto,
} from '../src/store/aiClassificationSlice';
import { classifyDraftPhoto } from '../src/store/aiClassificationThunks';
import { DEFAULT_AI_CLASSIFICATION_CONFIG } from '../src/services/wasteClassification/config';

const PHOTO: LocalPhotoRef = {
  local_photo_id: 'p-1', client_entry_uuid: 'e-1', photo_type: 'WASTE', file_path: '/p-1.jpg', file_hash: 'h1',
};
const PET = buildClassificationResult([{ sourceClass: 'Plastics-PET_Bottle', confidence: 0.9 }]);
const REJ = buildClassificationResult([{ sourceClass: 'Footwear', confidence: 0.9 }]);

const makeStore = () => configureStore({ reducer: { aiClassification: aiClassificationReducer } });

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: async k => data[k] ?? null,
    setItem: async (k, v) => { data[k] = v; },
    removeItem: async k => { delete data[k]; },
  };
}

describe('slice', () => {
  it('records the lifecycle and selects by photo + hash', () => {
    const store = makeStore();
    store.dispatch(classificationStarted({ photo: PHOTO }));
    expect(selectAiRecordForPhoto(store.getState(), PHOTO)?.phase).toBe('PENDING');
    store.dispatch(classificationCompleted({ localPhotoId: 'p-1', fileHash: 'h1', result: PET }));
    const r = selectAiRecordForPhoto(store.getState(), PHOTO)!;
    expect(r.phase).toBe('COMPLETE');
    expect(r.result?.primary?.adaniCategoryCode).toBe('PLA_PET');
    expect(r.decision).toBeNull(); // nothing is auto-confirmed
  });

  it('ignores a late result for a photo that was retaken', () => {
    const store = makeStore();
    store.dispatch(classificationStarted({ photo: PHOTO }));
    store.dispatch(classificationStarted({ photo: { ...PHOTO, file_hash: 'h2' } })); // retake
    store.dispatch(classificationCompleted({ localPhotoId: 'p-1', fileHash: 'h1', result: PET }));
    expect(store.getState().aiClassification.byPhotoId['p-1']!.phase).toBe('PENDING');
  });

  it('never shows a suggestion for a different file hash', () => {
    const store = makeStore();
    store.dispatch(classificationStarted({ photo: PHOTO }));
    store.dispatch(classificationCompleted({ localPhotoId: 'p-1', fileHash: 'h1', result: PET }));
    expect(selectAiRecordForPhoto(store.getState(), { ...PHOTO, file_hash: 'other' })).toBeNull();
  });

  it.each([
    [PET, 'PLA_PET', 'ACCEPTED_SUGGESTION', 'PLA_PET'],
    [PET, 'DRY_GLASS', 'OVERRODE_SUGGESTION', 'PLA_PET'],
    [REJ, 'WET_FOOD', 'MANUAL_NO_SUGGESTION', null],
    [unavailableResult('OFFLINE'), 'DRY_INERTS_RDF', 'MANUAL_NO_SUGGESTION', null],
  ] as const)('decision for %#', (result, chosen, kind, suggested) => {
    const store = makeStore();
    store.dispatch(classificationStarted({ photo: PHOTO }));
    store.dispatch(classificationCompleted({ localPhotoId: 'p-1', fileHash: 'h1', result }));
    store.dispatch(operatorDecided({ localPhotoId: 'p-1', confirmedCategoryCode: chosen }));
    expect(store.getState().aiClassification.byPhotoId['p-1']!.decision).toMatchObject({
      kind, confirmedCategoryCode: chosen, suggestedCategoryCode: suggested,
    });
  });

  it('discards a record', () => {
    const store = makeStore();
    store.dispatch(classificationStarted({ photo: PHOTO }));
    store.dispatch(recordDiscarded({ localPhotoId: 'p-1' }));
    expect(store.getState().aiClassification.byPhotoId).toEqual({});
  });
});

describe('thunk', () => {
  it('does nothing when AI is off', async () => {
    const store = makeStore();
    const out = await store.dispatch(
      classifyDraftPhoto(PHOTO, { config: DEFAULT_AI_CLASSIFICATION_CONFIG, adapter: null, isOnline: () => true }),
    );
    expect(out).toBeNull();
    expect(store.getState().aiClassification.byPhotoId).toEqual({});
  });

  it('records PENDING then the result', async () => {
    const store = makeStore();
    const adapter = { id: 't', classify: jest.fn(async () => PET) };
    const config = { ...DEFAULT_AI_CLASSIFICATION_CONFIG, mode: 'backend' as const };
    const p = store.dispatch(classifyDraftPhoto(PHOTO, { config, adapter, isOnline: () => true }));
    expect(store.getState().aiClassification.byPhotoId['p-1']!.phase).toBe('PENDING');
    await p;
    expect(store.getState().aiClassification.byPhotoId['p-1']!.result?.status).toBe('PREDICTED');
  });
});

describe('restart safety', () => {
  it('turns an in-flight request into INTERRUPTED, not an endless spinner', () => {
    const restored = sanitiseRestoredAiState({
      byPhotoId: { 'p-1': { localPhotoId: 'p-1', clientEntryUuid: 'e-1', fileHash: 'h1', phase: 'PENDING', requestedAt: '2026-12-02T00:00:00Z', completedAt: null, result: null, decision: null } },
    });
    expect(restored.byPhotoId['p-1']!.phase).toBe('COMPLETE');
    expect(restored.byPhotoId['p-1']!.result).toMatchObject({ status: 'UNAVAILABLE', unavailableReason: 'INTERRUPTED' });
  });

  it('drops malformed records and garbage', () => {
    expect(sanitiseRestoredAiState('junk')).toEqual({ byPhotoId: {} });
    expect(sanitiseRestoredAiState({ byPhotoId: { a: { localPhotoId: 'b' }, c: null } })).toEqual({ byPhotoId: {} });
  });

  it('round-trips through storage and restores a completed suggestion intact', async () => {
    const store = makeStore();
    store.dispatch(classificationStarted({ photo: PHOTO }));
    store.dispatch(classificationCompleted({ localPhotoId: 'p-1', fileHash: 'h1', result: PET }));
    const storage = memoryStorage();
    await saveAiClassificationState(storage, store.getState().aiClassification);
    expect(Object.keys(storage.data)).toEqual([AI_STATE_STORAGE_KEY]);

    const fresh = makeStore();
    fresh.dispatch(aiStateRestored(await loadAiClassificationState(storage)));
    expect(selectAiRecordForPhoto(fresh.getState(), PHOTO)?.result?.primary?.adaniCategoryCode).toBe('PLA_PET');
  });

  it('corrupt storage loads as empty', async () => {
    const state = await loadAiClassificationState(memoryStorage({ [AI_STATE_STORAGE_KEY]: '{not json' }));
    expect(state).toEqual({ byPhotoId: {} });
  });

  it('prunes records of entries that no longer exist and old records', () => {
    const now = Date.parse('2026-12-02T00:00:00Z');
    const rec = (id: string, entry: string, at: string) => ({
      localPhotoId: id, clientEntryUuid: entry, fileHash: null, phase: 'COMPLETE' as const,
      requestedAt: at, completedAt: at, result: PET, decision: null,
    });
    const pruned = pruneAiClassificationState(
      { byPhotoId: { a: rec('a', 'e-1', '2026-12-01T00:00:00Z'), b: rec('b', 'gone', '2026-12-01T00:00:00Z'), c: rec('c', 'e-1', '2026-10-01T00:00:00Z') } },
      new Set(['e-1']),
      now,
    );
    expect(Object.keys(pruned.byPhotoId)).toEqual(['a']);
  });
});

describe('sync audit payload', () => {
  const decided = (result = PET, chosen: any = 'PLA_PET') => {
    const store = makeStore();
    store.dispatch(classificationStarted({ photo: PHOTO }));
    store.dispatch(classificationCompleted({ localPhotoId: 'p-1', fileHash: 'h1', result }));
    store.dispatch(operatorDecided({ localPhotoId: 'p-1', confirmedCategoryCode: chosen }));
    return store.getState().aiClassification.byPhotoId['p-1']!;
  };

  it('describes an accepted suggestion', () => {
    const p = buildAiAuditPayload(decided(), 'PLA_PET')!;
    expect(p).toMatchObject({
      classification_status: 'PREDICTED', suggested_category_code: 'PLA_PET', confirmed_category_code: 'PLA_PET',
      operator_decision: 'ACCEPTED_SUGGESTION', source_class: 'Plastics-PET_Bottle', mapping_status: 'FULL',
      detection_count: 1,
    });
  });

  it('RDF_REJECTED carries no suggested category and never DRY_INERTS_RDF', () => {
    const p = buildAiAuditPayload(decided(REJ, 'WET_FOOD'), 'WET_FOOD')!;
    expect(p.classification_status).toBe('RDF_REJECTED');
    expect(p.suggested_category_code).toBeNull();
    expect(p.rejection_reason).toBe('UNSUPPORTED_OBJECT_CLASS');
    expect(p.confirmed_category_code).toBe('WET_FOOD');
  });

  it('is omitted when the decision does not match the category being synced', () => {
    expect(buildAiAuditPayload(decided(), 'DRY_GLASS')).toBeNull();
    expect(buildAiAuditPayload(null, 'PLA_PET')).toBeNull();
  });
});
