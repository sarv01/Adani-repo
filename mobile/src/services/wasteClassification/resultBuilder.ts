/**
 * Mapping adapter: raw model detections -> WasteClassificationResult, using the
 * app's mapping policy. Mirrors circularnet/src/circularnet/classification.py.
 */
import {
  ADANI_CATEGORY_NAMES,
  DEFAULT_THRESHOLDS,
  MAPPING_VERSION,
  getSourceMapping,
  requiredConfidence,
  type AdaniCategoryCode,
  type ConfidenceThresholds,
} from '../../config/adaniClassMapping';
import type {
  BBoxSource,
  CategorySummary,
  ClassifiedDetection,
  ErrorReason,
  NormalisedBBox,
  RawDetection,
  UnavailableReason,
  WasteClassificationResult,
} from './types';

export interface BuildContext {
  thresholds?: ConfidenceThresholds;
  image?: { width: number; height: number };
  bboxSource?: BBoxSource;
  modelVersion?: string | null;
  processingTimeMs?: number | null;
  serverMappingVersion?: string;
}

const round4 = (n: number) => Math.round(n * 1e4) / 1e4;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function sanitiseBBox(b: NormalisedBBox | undefined): NormalisedBBox | undefined {
  if (!b) return undefined;
  const vals = [b.x, b.y, b.width, b.height];
  if (!vals.every(v => typeof v === 'number' && Number.isFinite(v))) return undefined;
  const x = clamp01(b.x);
  const y = clamp01(b.y);
  const width = Math.min(clamp01(b.width), 1 - x);
  const height = Math.min(clamp01(b.height), 1 - y);
  return width > 0 && height > 0 ? { x, y, width, height } : undefined;
}

function classify(
  raw: RawDetection,
  index: number,
  thresholds: ConfidenceThresholds,
): ClassifiedDetection {
  const mapping = getSourceMapping(raw.sourceClass, raw.sourceClassIndex);
  const base = {
    detectionId: `D${index}`,
    sourceClass: raw.sourceClass,
    ...(raw.sourceClassIndex !== undefined ? { sourceClassIndex: raw.sourceClassIndex } : {}),
    confidence: round4(raw.confidence),
    ...(sanitiseBBox(raw.bbox) ? { bbox: sanitiseBBox(raw.bbox) } : {}),
  };
  if (!mapping || mapping.mappingStatus === 'REJECTED' || !mapping.adaniCategoryCode) {
    // Unknown classes (a new model drop) are rejected, never guessed.
    return {
      ...base,
      adaniCategoryCode: null,
      adaniCategoryName: null,
      mappingStatus: 'REJECTED',
      detectionStatus: 'REJECTED',
      rule: 'UNSUPPORTED_OBJECT',
      alternativeCodes: [],
      rejectionReason: 'UNSUPPORTED_OBJECT_CLASS',
    };
  }
  const needed = requiredConfidence(mapping.mappingStatus, thresholds) ?? Infinity;
  return {
    ...base,
    adaniCategoryCode: mapping.adaniCategoryCode,
    adaniCategoryName: ADANI_CATEGORY_NAMES[mapping.adaniCategoryCode],
    mappingStatus: mapping.mappingStatus,
    detectionStatus: raw.confidence >= needed ? 'SUGGESTED' : 'LOW_CONFIDENCE',
    rule: mapping.rule,
    ...(mapping.verificationNote ? { verificationNote: mapping.verificationNote } : {}),
    alternativeCodes: [...mapping.alternativeCodes],
  };
}

export function summariseCategories(detections: ClassifiedDetection[]): CategorySummary[] {
  const groups = new Map<AdaniCategoryCode, ClassifiedDetection[]>();
  for (const d of detections) {
    if (d.detectionStatus !== 'SUGGESTED' || !d.adaniCategoryCode) continue;
    const list = groups.get(d.adaniCategoryCode) ?? [];
    list.push(d);
    groups.set(d.adaniCategoryCode, list);
  }
  const summary: CategorySummary[] = [...groups].map(([code, items]) => ({
    adaniCategoryCode: code,
    adaniCategoryName: ADANI_CATEGORY_NAMES[code],
    count: items.length,
    maxConfidence: Math.max(...items.map(i => i.confidence)),
    scoreSum: round4(items.reduce((s, i) => s + i.confidence, 0)),
    detectionIds: items.map(i => i.detectionId),
  }));
  summary.sort(
    (a, b) =>
      b.scoreSum - a.scoreSum ||
      b.maxConfidence - a.maxConfidence ||
      a.adaniCategoryCode.localeCompare(b.adaniCategoryCode),
  );
  return summary;
}

export function buildClassificationResult(
  raw: RawDetection[],
  ctx: BuildContext = {},
): WasteClassificationResult {
  const thresholds = ctx.thresholds ?? DEFAULT_THRESHOLDS;
  const kept = raw
    .filter(r => typeof r.confidence === 'number' && Number.isFinite(r.confidence))
    .filter(r => r.confidence >= thresholds.floor)
    .sort((a, b) => b.confidence - a.confidence);
  const detections = kept.map((r, i) => classify(r, i + 1, thresholds));
  const summary = summariseCategories(detections);

  let status: WasteClassificationResult['status'];
  let primary: WasteClassificationResult['primary'] = null;
  let rejectionReason: WasteClassificationResult['rejectionReason'] = null;

  const top = summary[0];
  if (top) {
    status = 'PREDICTED';
    const supporting = detections.filter(d => top.detectionIds.includes(d.detectionId));
    const lead = supporting[0]!;
    primary = {
      adaniCategoryCode: top.adaniCategoryCode,
      adaniCategoryName: top.adaniCategoryName,
      confidence: top.maxConfidence,
      mappingStatus: supporting.some(d => d.mappingStatus === 'PARTIAL') ? 'PARTIAL' : 'FULL',
      sourceClass: lead.sourceClass,
      ...(lead.sourceClassIndex !== undefined ? { sourceClassIndex: lead.sourceClassIndex } : {}),
      detectionIds: top.detectionIds,
      verificationNotes: [...new Set(supporting.flatMap(d => d.verificationNote ?? []))].sort(),
      alternativeCodes: [...new Set(supporting.flatMap(d => d.alternativeCodes))].sort(),
    };
  } else if (detections.some(d => d.detectionStatus === 'LOW_CONFIDENCE')) {
    status = 'LOW_CONFIDENCE';
  } else {
    status = 'RDF_REJECTED';
    rejectionReason = detections.length ? 'UNSUPPORTED_OBJECT_CLASS' : 'UNSUPPORTED_ADANI_CATEGORY';
  }

  return {
    contractVersion: 1,
    status,
    primary,
    isMixed: summary.length > 1,
    rejectionReason,
    detections,
    categorySummary: summary,
    ...(ctx.image ? { image: ctx.image } : {}),
    bboxSource: ctx.bboxSource ?? 'MODEL',
    thresholds,
    modelVersion: ctx.modelVersion ?? null,
    mappingVersion: MAPPING_VERSION,
    ...(ctx.serverMappingVersion && ctx.serverMappingVersion !== MAPPING_VERSION
      ? { serverMappingVersion: ctx.serverMappingVersion }
      : {}),
    processingTimeMs: ctx.processingTimeMs ?? null,
  };
}

/** A result for when classification did not run. Never blocks the operator. */
export function unavailableResult(
  reason: UnavailableReason,
  thresholds: ConfidenceThresholds = DEFAULT_THRESHOLDS,
): WasteClassificationResult {
  return {
    ...buildClassificationResult([], { thresholds }),
    status: 'UNAVAILABLE',
    rejectionReason: null,
    unavailableReason: reason,
  };
}

export function errorResult(
  reason: ErrorReason,
  message?: string,
  thresholds: ConfidenceThresholds = DEFAULT_THRESHOLDS,
): WasteClassificationResult {
  return {
    ...buildClassificationResult([], { thresholds }),
    status: 'ERROR',
    rejectionReason: null,
    errorReason: reason,
    ...(message ? { errorMessage: message.slice(0, 300) } : {}),
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/**
 * Parse a model-service response. Only the raw fields are trusted; the Adani
 * mapping is re-applied locally so a stale or misconfigured server can never push
 * a category outside the app's policy.
 */
export function resultFromServiceResponse(
  body: unknown,
  thresholds: ConfidenceThresholds = DEFAULT_THRESHOLDS,
): WasteClassificationResult {
  if (!isObj(body) || !Array.isArray(body.detections)) {
    return errorResult('BAD_RESPONSE', 'response has no detections array', thresholds);
  }
  const raw: RawDetection[] = [];
  for (const d of body.detections) {
    if (!isObj(d) || typeof d.sourceClass !== 'string' || typeof d.confidence !== 'number') {
      return errorResult('BAD_RESPONSE', 'malformed detection', thresholds);
    }
    const bbox = isObj(d.bbox) ? (d.bbox as unknown as NormalisedBBox) : undefined;
    raw.push({
      sourceClass: d.sourceClass,
      ...(typeof d.sourceClassIndex === 'number' ? { sourceClassIndex: d.sourceClassIndex } : {}),
      confidence: d.confidence,
      ...(bbox ? { bbox } : {}),
    });
  }
  const image = isObj(body.image) &&
    typeof body.image.width === 'number' && typeof body.image.height === 'number'
    ? { width: body.image.width, height: body.image.height }
    : undefined;
  return buildClassificationResult(raw, {
    thresholds,
    ...(image ? { image } : {}),
    bboxSource: 'MODEL',
    modelVersion: typeof body.modelVersion === 'string' ? body.modelVersion : null,
    processingTimeMs: typeof body.processingTimeMs === 'number' ? body.processingTimeMs : null,
    ...(typeof body.mappingVersion === 'string' ? { serverMappingVersion: body.mappingVersion } : {}),
  });
}
