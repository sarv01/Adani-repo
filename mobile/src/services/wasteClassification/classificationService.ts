/**
 * classifyWastePhoto: the one entry point the capture flow calls.
 *
 * Contract: it NEVER throws and NEVER blocks recording. Every failure (disabled,
 * offline, timeout, service down, bad response) becomes an UNAVAILABLE or ERROR
 * result, and the operator continues with manual category selection.
 *
 * It classifies WASTE photos only. SCALE photos belong to the OCR pipeline
 * (ocrService.ts) and are refused here, so the two never interfere.
 */
import type { AiClassificationConfig } from './config';
import type { WasteModelAdapter } from './modelAdapter';
import { errorResult, unavailableResult } from './resultBuilder';
import type { LocalPhotoRef, WasteClassificationResult } from './types';

export interface ClassificationDeps {
  config: AiClassificationConfig;
  adapter: WasteModelAdapter | null;
  /** The app's connectivity check (e.g. the one SyncEngine uses). */
  isOnline: () => Promise<boolean> | boolean;
  /** Optional caller cancellation (e.g. the operator retook the photo). */
  signal?: AbortSignal;
  now?: () => number;
}

class TimeoutError extends Error {}
class CancelledError extends Error {}

export async function classifyWastePhoto(
  photo: LocalPhotoRef,
  deps: ClassificationDeps,
): Promise<WasteClassificationResult> {
  const { config, adapter } = deps;
  const t = config.thresholds;
  if (config.mode === 'off' || !adapter) return unavailableResult('AI_DISABLED', t);
  if (photo.photo_type !== 'WASTE') {
    return errorResult('NOT_A_WASTE_PHOTO', `photo_type=${photo.photo_type}`, t);
  }

  try {
    if (config.mode !== 'mock' && !(await deps.isOnline())) return unavailableResult('OFFLINE', t);
  } catch {
    return unavailableResult('OFFLINE', t);
  }

  // The caller may have cancelled while we awaited the connectivity check; a listener
  // added to an already-aborted signal never fires, so check first.
  if (deps.signal?.aborted) return unavailableResult('INTERRUPTED', t);

  const controller = new AbortController();
  let rejectCancelled: (e: Error) => void = () => {};
  // Do not rely on the adapter honouring abort: race against cancellation directly.
  const cancelled = new Promise<never>((_, reject) => {
    rejectCancelled = reject;
  });
  const onCallerAbort = () => {
    controller.abort(deps.signal?.reason);
    rejectCancelled(new CancelledError('cancelled'));
  };
  deps.signal?.addEventListener('abort', onCallerAbort);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort(new TimeoutError('timeout'));
      reject(new TimeoutError('timeout'));
    }, config.timeoutMs);
  });

  const started = (deps.now ?? Date.now)();
  try {
    const result = await Promise.race([adapter.classify(photo, controller.signal), timeout, cancelled]);
    if (result.processingTimeMs === null) {
      return { ...result, processingTimeMs: (deps.now ?? Date.now)() - started };
    }
    return result;
  } catch (err) {
    if (err instanceof CancelledError || deps.signal?.aborted) return unavailableResult('INTERRUPTED', t);
    if (err instanceof TimeoutError) return unavailableResult('TIMEOUT', t);
    // fetch rejects with a TypeError on network failure: treat as offline/unreachable.
    if (err instanceof TypeError) return unavailableResult('SERVICE_UNAVAILABLE', t);
    return errorResult('UNEXPECTED', err instanceof Error ? err.message : String(err), t);
  } finally {
    clearTimeout(timer);
    deps.signal?.removeEventListener('abort', onCallerAbort);
  }
}
