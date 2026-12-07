/**
 * AI classification state, keyed by the WASTE photo's local_photo_id.
 *
 * Kept beside captureSlice rather than inside EntryDraft so that:
 *  - the existing draft shape, reducers and persistence keep working unchanged;
 *  - the AI suggestion is draft metadata only. The entry's category is whatever the
 *    operator commits through the existing setDraftCategory path; this slice only
 *    records what was suggested and whether the operator accepted or overrode it.
 *
 * A record is matched to a draft by local_photo_id AND file_hash, so a retaken photo
 * can never inherit the previous photo's suggestion.
 */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AdaniCategoryCode } from '../config/adaniClassMapping';
import { unavailableResult } from '../services/wasteClassification/resultBuilder';
import type {
  LocalPhotoRef,
  WasteClassificationResult,
} from '../services/wasteClassification/types';

export type OperatorDecisionKind =
  /** Operator committed the AI's primary suggestion. */
  | 'ACCEPTED_SUGGESTION'
  /** A suggestion existed and the operator committed a different category. */
  | 'OVERRODE_SUGGESTION'
  /** No suggestion (rejected, low confidence, unavailable): manual selection. */
  | 'MANUAL_NO_SUGGESTION';

export interface OperatorDecision {
  kind: OperatorDecisionKind;
  confirmedCategoryCode: AdaniCategoryCode;
  suggestedCategoryCode: AdaniCategoryCode | null;
  decidedAt: string;
}

export interface AiClassificationRecord {
  localPhotoId: string;
  clientEntryUuid: string;
  fileHash: string | null;
  phase: 'PENDING' | 'COMPLETE';
  requestedAt: string;
  completedAt: string | null;
  result: WasteClassificationResult | null;
  decision: OperatorDecision | null;
}

export interface AiClassificationState {
  byPhotoId: Record<string, AiClassificationRecord>;
}

export const initialAiClassificationState: AiClassificationState = { byPhotoId: {} };

const iso = (ms?: number) => new Date(ms ?? Date.now()).toISOString();

export function decisionFor(
  record: AiClassificationRecord,
  confirmedCategoryCode: AdaniCategoryCode,
  at?: number,
): OperatorDecision {
  const suggested =
    record.result?.status === 'PREDICTED' ? record.result.primary?.adaniCategoryCode ?? null : null;
  const kind: OperatorDecisionKind = !suggested
    ? 'MANUAL_NO_SUGGESTION'
    : suggested === confirmedCategoryCode
      ? 'ACCEPTED_SUGGESTION'
      : 'OVERRODE_SUGGESTION';
  return { kind, confirmedCategoryCode, suggestedCategoryCode: suggested, decidedAt: iso(at) };
}

const slice = createSlice({
  name: 'aiClassification',
  initialState: initialAiClassificationState,
  reducers: {
    classificationStarted(
      state,
      action: PayloadAction<{ photo: LocalPhotoRef; at?: number }>,
    ) {
      const { photo, at } = action.payload;
      state.byPhotoId[photo.local_photo_id] = {
        localPhotoId: photo.local_photo_id,
        clientEntryUuid: photo.client_entry_uuid,
        fileHash: photo.file_hash ?? null,
        phase: 'PENDING',
        requestedAt: iso(at),
        completedAt: null,
        result: null,
        decision: null,
      };
    },
    classificationCompleted(
      state,
      action: PayloadAction<{
        localPhotoId: string;
        fileHash: string | null;
        result: WasteClassificationResult;
        at?: number;
      }>,
    ) {
      const { localPhotoId, fileHash, result, at } = action.payload;
      const record = state.byPhotoId[localPhotoId];
      // Stale response: the record was discarded, or the photo was replaced.
      if (!record || record.fileHash !== fileHash) return;
      record.phase = 'COMPLETE';
      record.completedAt = iso(at);
      record.result = result;
    },
    /**
     * Dispatch when the operator COMMITS the category for the entry (the same moment
     * the existing screen commits it to the draft), not on each tap.
     */
    operatorDecided(
      state,
      action: PayloadAction<{ localPhotoId: string; confirmedCategoryCode: AdaniCategoryCode; at?: number }>,
    ) {
      const { localPhotoId, confirmedCategoryCode, at } = action.payload;
      const record = state.byPhotoId[localPhotoId];
      if (!record) return;
      record.decision = decisionFor(record, confirmedCategoryCode, at);
    },
    /** Photo retaken, draft abandoned, or entry synced and no longer needed. */
    recordDiscarded(state, action: PayloadAction<{ localPhotoId: string }>) {
      delete state.byPhotoId[action.payload.localPhotoId];
    },
    /** Replace state from storage. Always pass restored data through sanitiseRestoredAiState. */
    aiStateRestored(_state, action: PayloadAction<AiClassificationState>) {
      return action.payload;
    },
  },
});

export const {
  classificationStarted,
  classificationCompleted,
  operatorDecided,
  recordDiscarded,
  aiStateRestored,
} = slice.actions;
export const aiClassificationReducer = slice.reducer;

/**
 * Make restored state safe after an app restart:
 *  - a request that was in flight when the app died becomes UNAVAILABLE/INTERRUPTED
 *    (the operator never sees an endless spinner, and nothing is silently re-sent);
 *  - malformed records are dropped rather than shown.
 */
export function sanitiseRestoredAiState(raw: unknown): AiClassificationState {
  if (typeof raw !== 'object' || raw === null) return initialAiClassificationState;
  const byPhotoId = (raw as { byPhotoId?: unknown }).byPhotoId;
  if (typeof byPhotoId !== 'object' || byPhotoId === null) return initialAiClassificationState;
  const out: AiClassificationState = { byPhotoId: {} };
  for (const [id, value] of Object.entries(byPhotoId as Record<string, unknown>)) {
    const r = value as Partial<AiClassificationRecord> | null;
    if (!r || r.localPhotoId !== id || typeof r.clientEntryUuid !== 'string') continue;
    if (r.phase === 'PENDING' || !r.result) {
      out.byPhotoId[id] = {
        ...(r as AiClassificationRecord),
        phase: 'COMPLETE',
        result: unavailableResult('INTERRUPTED'),
        completedAt: r.completedAt ?? null,
        decision: r.decision ?? null,
      };
    } else {
      out.byPhotoId[id] = r as AiClassificationRecord;
    }
  }
  return out;
}

type RootWithAi = { aiClassification: AiClassificationState };

/**
 * The record for the draft's current WASTE photo, or null. Returns null if the photo
 * on the draft no longer has the hash the suggestion was computed for.
 */
export function selectAiRecordForPhoto(
  state: RootWithAi,
  photo: Pick<LocalPhotoRef, 'local_photo_id' | 'file_hash'> | null | undefined,
): AiClassificationRecord | null {
  if (!photo) return null;
  const record = state.aiClassification.byPhotoId[photo.local_photo_id];
  if (!record || record.fileHash !== (photo.file_hash ?? null)) return null;
  return record;
}
