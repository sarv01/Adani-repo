/**
 * Optional `ai_classification` object for an entry in the existing
 * POST /api/v1/waste-entries batch payload.
 *
 * Audit only. The entry's `category_id` still comes from the operator's committed
 * category exactly as today; nothing here can change it. Sent only when
 * config.syncAuditEnabled is true (i.e. after the backend accepts the field).
 * Field names match backend/ai_audit.py and the ai_classification_audit table.
 */
import type { AiClassificationRecord } from '../../store/aiClassificationSlice';

export interface AiClassificationAuditPayload {
  classification_status: string;
  source_class: string | null;
  source_class_index: number | null;
  suggested_category_code: string | null;
  ai_confidence: number | null;
  mapping_status: string | null;
  rejection_reason: string | null;
  unavailable_reason: string | null;
  model_version: string | null;
  mapping_version: string;
  confirmed_category_code: string;
  operator_decision: string;
  detection_count: number;
  detections: Array<{
    detection_id: string;
    source_class: string;
    source_class_index: number | null;
    adani_category_code: string | null;
    confidence: number;
    mapping_status: string;
    detection_status: string;
    bbox: [number, number, number, number] | null;
  }>;
  processing_time_ms: number | null;
  classified_at: string | null;
  decided_at: string;
}

const MAX_DETECTIONS = 50;

/**
 * Returns null when there is nothing to audit (no record, no decision yet, or the
 * decision does not match the category being synced — e.g. a later edit).
 */
export function buildAiAuditPayload(
  record: AiClassificationRecord | null | undefined,
  committedCategoryCode: string,
): AiClassificationAuditPayload | null {
  if (!record?.decision || !record.result) return null;
  if (record.decision.confirmedCategoryCode !== committedCategoryCode) return null;
  const r = record.result;
  const p = r.primary;
  return {
    classification_status: r.status,
    source_class: p?.sourceClass ?? null,
    source_class_index: p?.sourceClassIndex ?? null,
    suggested_category_code: r.status === 'PREDICTED' ? p?.adaniCategoryCode ?? null : null,
    ai_confidence: p?.confidence ?? null,
    mapping_status: p?.mappingStatus ?? null,
    rejection_reason: r.rejectionReason,
    unavailable_reason: r.unavailableReason ?? r.errorReason ?? null,
    model_version: r.modelVersion,
    mapping_version: r.mappingVersion,
    confirmed_category_code: record.decision.confirmedCategoryCode,
    operator_decision: record.decision.kind,
    detection_count: r.detections.length,
    detections: r.detections.slice(0, MAX_DETECTIONS).map(d => ({
      detection_id: d.detectionId,
      source_class: d.sourceClass,
      source_class_index: d.sourceClassIndex ?? null,
      adani_category_code: d.adaniCategoryCode,
      confidence: d.confidence,
      mapping_status: d.mappingStatus,
      detection_status: d.detectionStatus,
      bbox: d.bbox ? [d.bbox.x, d.bbox.y, d.bbox.width, d.bbox.height] : null,
    })),
    processing_time_ms: r.processingTimeMs,
    classified_at: record.completedAt,
    decided_at: record.decision.decidedAt,
  };
}
