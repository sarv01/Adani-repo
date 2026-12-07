/**
 * Waste-classification configuration. Environment-driven and OFF by default: nothing
 * is sent anywhere until a build explicitly enables it after the backend route and
 * model service are deployed.
 *
 * Wire `resolveAiClassificationConfig` to however the app reads build-time config
 * (e.g. react-native-config, or a constants file per environment).
 */
import { DEFAULT_THRESHOLDS, type ConfidenceThresholds } from '../../config/adaniClassMapping';

export type AiClassificationMode =
  /** Disabled: the category screen behaves exactly as before. */
  | 'off'
  /** Photo goes to the Adani backend (existing JWT session), which calls the model service. */
  | 'backend'
  /** Simulated results for UI testing. Results are labelled SIMULATED on screen. Dev builds only. */
  | 'mock';

export interface AiClassificationConfig {
  mode: AiClassificationMode;
  /** Path under the existing API base URL (…/aiml/adanibackend). */
  endpointPath: string;
  /** Hard cap on waiting; after this the operator sees "unavailable", never a spinner. */
  timeoutMs: number;
  thresholds: ConfidenceThresholds;
  /**
   * Attach `ai_classification` to synced waste entries. Keep false until the backend
   * accepts the field (docs/PHASE_6_BACKEND_SYNC_INTEGRATION.md), or older servers may
   * reject entries with an unknown field.
   */
  syncAuditEnabled: boolean;
}

export const DEFAULT_AI_CLASSIFICATION_CONFIG: AiClassificationConfig = {
  mode: 'off',
  endpointPath: '/api/v1/waste-classifications',
  timeoutMs: 8000,
  thresholds: DEFAULT_THRESHOLDS,
  syncAuditEnabled: false,
};

export type AiConfigEnv = Partial<Record<
  | 'AI_CLASSIFICATION_MODE'
  | 'AI_CLASSIFICATION_PATH'
  | 'AI_CLASSIFICATION_TIMEOUT_MS'
  | 'AI_THRESHOLD_FLOOR'
  | 'AI_THRESHOLD_FULL'
  | 'AI_THRESHOLD_PARTIAL'
  | 'AI_SYNC_AUDIT_ENABLED',
  string | undefined
>>;

function num(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}

/**
 * Build the config from string env values. Invalid values fall back to defaults;
 * `mock` is refused outside development builds so simulated results cannot ship.
 */
export function resolveAiClassificationConfig(
  env: AiConfigEnv,
  isDevBuild: boolean,
): AiClassificationConfig {
  const d = DEFAULT_AI_CLASSIFICATION_CONFIG;
  const rawMode = (env.AI_CLASSIFICATION_MODE ?? '').trim().toLowerCase();
  let mode: AiClassificationMode = rawMode === 'backend' || rawMode === 'mock' ? rawMode : 'off';
  if (mode === 'mock' && !isDevBuild) mode = 'off';

  const floor = num(env.AI_THRESHOLD_FLOOR, d.thresholds.floor, 0, 1);
  const full = num(env.AI_THRESHOLD_FULL, d.thresholds.full, 0, 1);
  const partial = num(env.AI_THRESHOLD_PARTIAL, d.thresholds.partial, 0, 1);
  const thresholds = floor <= Math.min(full, partial) ? { floor, full, partial } : d.thresholds;

  const path = env.AI_CLASSIFICATION_PATH?.trim();
  return {
    mode,
    endpointPath: path && path.startsWith('/') ? path : d.endpointPath,
    timeoutMs: num(env.AI_CLASSIFICATION_TIMEOUT_MS, d.timeoutMs, 1000, 60000),
    thresholds,
    syncAuditEnabled: env.AI_SYNC_AUDIT_ENABLED === 'true',
  };
}
