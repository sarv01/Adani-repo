/**
 * Waste-classification result contract.
 *
 * Produced by circularnet/src/circularnet/classification.py on the model service and
 * rebuilt on the device by resultBuilder.ts from the raw fields only (sourceClass,
 * confidence, bbox), so the app's own mapping policy is authoritative for what the
 * operator sees.
 */
import type {
  AdaniCategoryCode,
  ConfidenceThresholds,
  MappingStatus,
  RejectionReason,
  SafeguardRule,
} from '../../config/adaniClassMapping';

export type ClassificationStatus =
  /** At least one supported object met its threshold; `primary` is a suggestion. */
  | 'PREDICTED'
  /** Nothing mappable was found; operator selects from all 34 categories. */
  | 'RDF_REJECTED'
  /** Mappable objects were found, but none confidently enough to suggest. */
  | 'LOW_CONFIDENCE'
  /** Classification did not run (offline, disabled, timeout, service down). */
  | 'UNAVAILABLE'
  /** Classification ran and failed, or returned something unusable. */
  | 'ERROR';

export type UnavailableReason =
  | 'AI_DISABLED'
  | 'OFFLINE'
  | 'TIMEOUT'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERRUPTED';

export type ErrorReason =
  | 'NOT_A_WASTE_PHOTO'
  | 'UNAUTHORIZED'
  | 'INVALID_IMAGE'
  | 'BAD_RESPONSE'
  | 'HTTP_ERROR'
  | 'UNEXPECTED';

/** Where boxes came from. SIMULATED boxes must never be presented as model output. */
export type BBoxSource = 'MODEL' | 'SIMULATED';

/** Normalised to the upright (EXIF-applied) image: 0..1 of width/height. */
export interface NormalisedBBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What a model adapter must provide per object. Everything else is derived on the device. */
export interface RawDetection {
  sourceClass: string;
  sourceClassIndex?: number;
  confidence: number;
  bbox?: NormalisedBBox;
}

export type DetectionStatus = 'SUGGESTED' | 'LOW_CONFIDENCE' | 'REJECTED';

export interface ClassifiedDetection {
  detectionId: string;
  sourceClass: string;
  sourceClassIndex?: number;
  adaniCategoryCode: AdaniCategoryCode | null;
  adaniCategoryName: string | null;
  confidence: number;
  bbox?: NormalisedBBox;
  mappingStatus: MappingStatus;
  detectionStatus: DetectionStatus;
  rule: SafeguardRule;
  verificationNote?: string;
  alternativeCodes: AdaniCategoryCode[];
  rejectionReason?: RejectionReason;
}

export interface PrimarySuggestion {
  adaniCategoryCode: AdaniCategoryCode;
  adaniCategoryName: string;
  /** Highest confidence among the detections behind this suggestion. */
  confidence: number;
  /** PARTIAL if any supporting detection is a PARTIAL mapping. */
  mappingStatus: 'FULL' | 'PARTIAL';
  sourceClass: string;
  sourceClassIndex?: number;
  detectionIds: string[];
  verificationNotes: string[];
  alternativeCodes: AdaniCategoryCode[];
}

export interface CategorySummary {
  adaniCategoryCode: AdaniCategoryCode;
  adaniCategoryName: string;
  count: number;
  maxConfidence: number;
  scoreSum: number;
  detectionIds: string[];
}

export interface WasteClassificationResult {
  contractVersion: 1;
  status: ClassificationStatus;
  primary: PrimarySuggestion | null;
  /** More than one supported category was found in the photo. */
  isMixed: boolean;
  rejectionReason: RejectionReason | null;
  detections: ClassifiedDetection[];
  categorySummary: CategorySummary[];
  image?: { width: number; height: number };
  bboxSource: BBoxSource;
  thresholds: ConfidenceThresholds;
  modelVersion: string | null;
  mappingVersion: string;
  /** Mapping version the server reported, if it differs from the app's. */
  serverMappingVersion?: string;
  processingTimeMs: number | null;
  unavailableReason?: UnavailableReason;
  errorReason?: ErrorReason;
  /** Diagnostic only; never shown verbatim to operators. */
  errorMessage?: string;
}

/**
 * The subset of the app's LocalPhoto the classifier reads. Field names follow the
 * existing local store (local_photo_id, client_entry_uuid, photo_type, file_path,
 * file_hash, size_bytes, upload_status). The classifier never writes to the photo.
 */
export interface LocalPhotoRef {
  local_photo_id: string;
  client_entry_uuid: string;
  photo_type: 'WASTE' | 'SCALE' | string;
  file_path: string;
  file_hash?: string | null;
  size_bytes?: number | null;
  upload_status?: string;
  mime_type?: string;
}
