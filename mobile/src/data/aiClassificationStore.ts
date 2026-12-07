/**
 * Persistence for AI classification state through AsyncStorage, alongside the
 * existing local store. Separate key, so the existing draft/batch storage format
 * is untouched and older app versions simply ignore it.
 */
import {
  sanitiseRestoredAiState,
  type AiClassificationState,
} from '../store/aiClassificationSlice';

/** The AsyncStorage methods used (matches @react-native-async-storage/async-storage). */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export const AI_STATE_STORAGE_KEY = 'adani.aiClassification.v1';

/** Records older than this with a decision already synced can be pruned. */
export const AI_RECORD_RETENTION_DAYS = 30;

export async function loadAiClassificationState(storage: KeyValueStorage): Promise<AiClassificationState> {
  try {
    const raw = await storage.getItem(AI_STATE_STORAGE_KEY);
    return sanitiseRestoredAiState(raw ? JSON.parse(raw) : null);
  } catch {
    // Corrupt or unreadable: start empty. AI state is advisory; losing it never
    // loses an entry, a photo or a weight.
    return sanitiseRestoredAiState(null);
  }
}

export async function saveAiClassificationState(
  storage: KeyValueStorage,
  state: AiClassificationState,
): Promise<void> {
  await storage.setItem(AI_STATE_STORAGE_KEY, JSON.stringify(state));
}

/** Drop records for entries that no longer exist locally, and old ones. */
export function pruneAiClassificationState(
  state: AiClassificationState,
  liveClientEntryUuids: ReadonlySet<string>,
  nowMs: number = Date.now(),
): AiClassificationState {
  const cutoff = nowMs - AI_RECORD_RETENTION_DAYS * 86_400_000;
  const byPhotoId: AiClassificationState['byPhotoId'] = {};
  for (const [id, r] of Object.entries(state.byPhotoId)) {
    if (!liveClientEntryUuids.has(r.clientEntryUuid)) continue;
    if (Date.parse(r.requestedAt) < cutoff) continue;
    byPhotoId[id] = r;
  }
  return { byPhotoId };
}
