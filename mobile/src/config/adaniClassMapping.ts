/**
 * Adani ↔ CircularNet mapping policy (mapping version {@link MAPPING_VERSION}).
 *
 * Adani's 34-category master data is the master classification system. This file
 * defines only which of those categories the AI may *suggest*:
 *
 *  - 20 categories are individually supported (AI_SUPPORTED_CODES).
 *  - 14 categories have no CircularNet class (AI_UNSUPPORTED_CODES). The model can
 *    never produce them; operators select them manually from the full master list.
 *  - Every one of the model's 50 source classes is FULL, PARTIAL or REJECTED.
 *    REJECTED classes (Brush, Footwear, Lighter) produce the AI status RDF_REJECTED.
 *
 * RDF_REJECTED is an AI classification status, NOT an Adani category. It is never
 * converted to DRY_INERTS_RDF and never written as an entry's category.
 *
 * Must match circularnet/src/circularnet/taxonomy.py. Both are tested against
 * shared/adani_class_mapping.json (regenerate with `./cn mapping-export`).
 */

export const MAPPING_VERSION = 'adani-cn50-2026.12.1';

export const RDF_REJECTED = 'RDF_REJECTED' as const;
export type RdfRejectedStatus = typeof RDF_REJECTED;
export const RDF_REJECTED_LABEL = 'RDF / Rejected — Not Separately Classified by AI';

/** All 34 official Adani master category codes. */
export type AdaniCategoryCode =
  | 'DRY_PAPER' | 'DRY_CARDBOARD' | 'DRY_RAGS' | 'DRY_RUBBER' | 'DRY_WOOD'
  | 'DRY_CLOTHING' | 'DRY_METALS' | 'DRY_ALUMINIUM' | 'DRY_GLASS' | 'DRY_INERTS_RDF'
  | 'DRY_SWEEPINGS' | 'DRY_COVID_OTHER'
  | 'PLA_PET' | 'PLA_HDPE' | 'PLA_PVC' | 'PLA_LDPE' | 'PLA_PP' | 'PLA_PS'
  | 'PLA_OTHER' | 'PLA_SUP' | 'PLA_MLP'
  | 'WET_FOOD' | 'WET_HORTICULTURE' | 'WET_OTHER'
  | 'SAN_SANITARY' | 'SAN_OTHER'
  | 'SPC_PAINT_DRUMS' | 'SPC_CHEMICAL_CANS' | 'SPC_CFL' | 'SPC_MEDICINES'
  | 'SPC_THERMOMETERS' | 'SPC_BATTERIES' | 'SPC_SHARPS' | 'SPC_OTHER';

/**
 * Official names, used only as a fallback. The UI should prefer the names in the
 * app's master data (server-versioned), looked up by code.
 */
export const ADANI_CATEGORY_NAMES: Readonly<Record<AdaniCategoryCode, string>> = {
  DRY_PAPER: 'Paper Cardboard',
  DRY_CARDBOARD: 'Cardboard & Cartons',
  DRY_RAGS: 'Rags',
  DRY_RUBBER: 'Rubber',
  DRY_WOOD: 'Wood / Furniture',
  DRY_CLOTHING: 'Discarded Clothing',
  DRY_METALS: 'Metals',
  DRY_ALUMINIUM: 'Aluminium',
  DRY_GLASS: 'Glass (all kinds)',
  DRY_INERTS_RDF: 'Inerts / RDF / Mixed Waste',
  DRY_SWEEPINGS: 'Sweepings & Inerts',
  DRY_COVID_OTHER: 'COVID / Other Waste',
  PLA_PET: 'PET',
  PLA_HDPE: 'HDPE',
  PLA_PVC: 'PVC',
  PLA_LDPE: 'LDPE',
  PLA_PP: 'PP',
  PLA_PS: 'PS',
  PLA_OTHER: 'Other Plastic (O)',
  PLA_SUP: 'Single Use Plastic',
  PLA_MLP: 'Multi Layered Plastic',
  WET_FOOD: 'Food Waste',
  WET_HORTICULTURE: 'Horticulture Waste',
  WET_OTHER: 'Other Wet Waste',
  SAN_SANITARY: 'Sanitary Waste',
  SAN_OTHER: 'Other Sanitary Waste',
  SPC_PAINT_DRUMS: 'Discarded Paint Drums',
  SPC_CHEMICAL_CANS: 'Pesticide / Chemical Cans',
  SPC_CFL: 'CFL / Tube Lights',
  SPC_MEDICINES: 'Expired Medicines',
  SPC_THERMOMETERS: 'Broken Thermometers',
  SPC_BATTERIES: 'Batteries (Non-IT)',
  SPC_SHARPS: 'Used Needles / Sharps',
  SPC_OTHER: 'Other Special Care Waste',
};

/** The 20 categories the AI may individually suggest, in the client's order. */
export const AI_SUPPORTED_CODES: readonly AdaniCategoryCode[] = [
  'DRY_PAPER', 'DRY_CARDBOARD', 'DRY_WOOD', 'DRY_CLOTHING', 'DRY_METALS',
  'DRY_ALUMINIUM', 'PLA_PET', 'PLA_HDPE', 'PLA_LDPE', 'PLA_PP', 'PLA_PVC',
  'DRY_RAGS', 'DRY_RUBBER', 'DRY_GLASS', 'PLA_PS', 'PLA_OTHER', 'PLA_SUP',
  'PLA_MLP', 'SPC_CFL', 'SPC_BATTERIES',
];

/** The 14 categories with no AI class. Always selectable manually. */
export const AI_UNSUPPORTED_CODES: readonly AdaniCategoryCode[] = [
  'DRY_INERTS_RDF', 'DRY_SWEEPINGS', 'DRY_COVID_OTHER', 'WET_FOOD',
  'WET_HORTICULTURE', 'WET_OTHER', 'SAN_SANITARY', 'SAN_OTHER',
  'SPC_PAINT_DRUMS', 'SPC_CHEMICAL_CANS', 'SPC_MEDICINES',
  'SPC_THERMOMETERS', 'SPC_SHARPS', 'SPC_OTHER',
];

export type MappingStatus = 'FULL' | 'PARTIAL' | 'REJECTED';

export type RejectionReason =
  /** The detected object is a model class with no Adani AI category. */
  | 'UNSUPPORTED_OBJECT_CLASS'
  /** Nothing mappable was detected: most likely one of the 14 unsupported categories. */
  | 'UNSUPPORTED_ADANI_CATEGORY';

export const REJECTION_REASON_TEXT: Readonly<Record<RejectionReason, string>> = {
  UNSUPPORTED_OBJECT_CLASS:
    'The AI recognised the object, but it has no Adani AI category (for example footwear, a brush or a lighter).',
  UNSUPPORTED_ADANI_CATEGORY:
    'The AI found no item it can classify. The waste may be one of the categories the AI does not cover ' +
    '(wet, sanitary, most special-care waste, sweepings or mixed RDF).',
};

export type SafeguardRule =
  | 'DIRECT'
  | 'PET_VS_MLP_BLISTER'
  | 'PP_REUSABLE_VS_SINGLE_USE'
  | 'TEXTILE_VS_RAGS'
  | 'CFL_VS_OTHER_LAMPS'
  | 'BATTERY_NON_IT'
  | 'CASING_VS_EWASTE'
  | 'TETRAPAK_OSG_VS_ADANI'
  | 'OTHER_PLASTIC_RESIN'
  | 'HAZARDOUS_CONTAINER'
  | 'UNSUPPORTED_OBJECT';

export interface SourceClassMapping {
  /** Logit index emitted by the model (0-based, labels50.csv id - 1). */
  readonly sourceClassIndex: number;
  /** CircularNet label, kept verbatim for traceability. */
  readonly sourceClass: string;
  readonly adaniCategoryCode: AdaniCategoryCode | null;
  readonly mappingStatus: MappingStatus;
  readonly rule: SafeguardRule;
  /** Other categories the operator should consider (shown as quick picks). */
  readonly alternativeCodes: readonly AdaniCategoryCode[];
  /** Operator-facing verification prompt (always present for PARTIAL). */
  readonly verificationNote?: string;
  readonly rejectionReason?: RejectionReason;
}

const GLASS_PET_NOTE =
  'Check the material: outside conveyor-belt conditions the model has labelled glass bottles as PET.';

type Row = [
  sourceClass: string,
  code: AdaniCategoryCode | null,
  status: MappingStatus,
  rule?: SafeguardRule,
  alternatives?: AdaniCategoryCode[],
  note?: string,
];

const REJ = (sourceClass: string): Row => [sourceClass, null, 'REJECTED', 'UNSUPPORTED_OBJECT'];

// One row per CircularNet class, in logit-index order (labels50.csv).
const ROWS: Row[] = [
  ['Aluminium_Can', 'DRY_ALUMINIUM', 'FULL'],
  ['Aluminium_Foil', 'DRY_ALUMINIUM', 'FULL'],
  ['Battery', 'SPC_BATTERIES', 'PARTIAL', 'BATTERY_NON_IT', [],
    'Confirm this is a non-IT battery (dry cell, lead-acid), not a phone or laptop battery.'],
  REJ('Brush'),
  ['Bulb', 'SPC_CFL', 'PARTIAL', 'CFL_VS_OTHER_LAMPS', [],
    'Confirm this is a CFL or tube light, not an LED or incandescent bulb.'],
  ['Fiber_Cardboard', 'DRY_CARDBOARD', 'FULL'],
  ['Fiber_Cup-&-glass', 'DRY_PAPER', 'FULL'],
  ['Fiber_Paper', 'DRY_PAPER', 'FULL'],
  REJ('Footwear'),
  ['Glass_Bottle', 'DRY_GLASS', 'FULL'],
  REJ('Lighter'),
  ['Metals', 'DRY_METALS', 'FULL'],
  ['Metals_Bottle', 'DRY_METALS', 'FULL'],
  ['Metals_Container', 'DRY_METALS', 'PARTIAL', 'HAZARDOUS_CONTAINER',
    ['SPC_PAINT_DRUMS', 'SPC_CHEMICAL_CANS'],
    'Confirm the container did not hold paint, pesticide or chemicals.'],
  ['Metals_Lid', 'DRY_METALS', 'FULL'],
  ['Plastics-ABS_Electronics', 'PLA_OTHER', 'PARTIAL', 'CASING_VS_EWASTE', [],
    'Confirm this is a loose plastic casing, not a complete electronic device.'],
  ['Plastics-HDPE_Bottle', 'PLA_HDPE', 'FULL'],
  ['Plastics-HDPE_Container', 'PLA_HDPE', 'PARTIAL', 'HAZARDOUS_CONTAINER', ['SPC_CHEMICAL_CANS'],
    'Confirm the container did not hold pesticide or chemicals.'],
  ['Plastics-HDPE_Lid', 'PLA_HDPE', 'FULL'],
  ['Plastics-HDPE_Toys', 'PLA_HDPE', 'FULL'],
  ['Plastics-HDPE_Tube', 'PLA_HDPE', 'FULL'],
  ['Plastics-LDPE_Flexibles', 'PLA_LDPE', 'FULL'],
  ['Plastics-MLP_Flexibles', 'PLA_MLP', 'FULL'],
  ['Plastics-MLP_Tube', 'PLA_MLP', 'FULL'],
  ['Plastics-PC_CD', 'PLA_OTHER', 'FULL', 'OTHER_PLASTIC_RESIN'],
  ['Plastics-PC_Goggles', 'PLA_OTHER', 'FULL', 'OTHER_PLASTIC_RESIN'],
  ['Plastics-PET_Blister-pack', 'PLA_PET', 'PARTIAL', 'PET_VS_MLP_BLISTER', ['PLA_MLP', 'SPC_MEDICINES'],
    'Foil-backed blister packs are Multi Layered Plastic; packs with medicine are Expired Medicines.'],
  ['Plastics-PET_Bottle', 'PLA_PET', 'FULL', 'DIRECT', [], GLASS_PET_NOTE],
  ['Plastics-PET_Container', 'PLA_PET', 'FULL'],
  ['Plastics-PET_Cup-&-glass', 'PLA_PET', 'FULL', 'DIRECT', ['PLA_SUP']],
  ['Plastics-PP', 'PLA_PP', 'FULL'],
  ['Plastics-PP_Comb', 'PLA_PP', 'FULL'],
  ['Plastics-PP_Container', 'PLA_PP', 'PARTIAL', 'PP_REUSABLE_VS_SINGLE_USE', ['PLA_SUP'],
    'Disposable takeaway containers are Single Use Plastic.'],
  ['Plastics-PP_Cup-&-glass', 'PLA_SUP', 'PARTIAL', 'PP_REUSABLE_VS_SINGLE_USE', ['PLA_PP'],
    'Reusable PP cups are PP, not Single Use Plastic.'],
  ['Plastics-PP_Pen', 'PLA_PP', 'FULL'],
  ['Plastics-PP_Spoon', 'PLA_SUP', 'PARTIAL', 'PP_REUSABLE_VS_SINGLE_USE', ['PLA_PP'],
    'Reusable PP cutlery is PP, not Single Use Plastic.'],
  ['Plastics-PP_Straw', 'PLA_SUP', 'FULL', 'PP_REUSABLE_VS_SINGLE_USE', ['PLA_PP']],
  ['Plastics-PP_Tray', 'PLA_SUP', 'PARTIAL', 'PP_REUSABLE_VS_SINGLE_USE', ['PLA_PP'],
    'Reusable PP trays are PP, not Single Use Plastic.'],
  ['Plastics-PS', 'PLA_PS', 'FULL'],
  ['Plastics-PS_Container', 'PLA_PS', 'FULL', 'DIRECT', ['PLA_SUP']],
  ['Plastics-PS_Cup-&-glass', 'PLA_PS', 'FULL', 'DIRECT', ['PLA_SUP']],
  ['Plastics-PS_Flexibles', 'PLA_PS', 'FULL'],
  ['Plastics-PS_Hangers', 'PLA_PS', 'FULL'],
  ['Plastics-PVC_Flexibles', 'PLA_PVC', 'FULL'],
  ['Plastics-PVC_Pipe', 'PLA_PVC', 'FULL'],
  ['Plastics-Tetrapak_Carton', 'PLA_MLP', 'PARTIAL', 'TETRAPAK_OSG_VS_ADANI', ['DRY_CARDBOARD'],
    "Tetra Pak cartons are recorded as Multi Layered Plastic; confirm the site's practice."],
  ['Textile_Clothes', 'DRY_CLOTHING', 'FULL', 'DIRECT', ['DRY_RAGS']],
  ['Textile_Flexibles', 'DRY_RAGS', 'PARTIAL', 'TEXTILE_VS_RAGS', ['DRY_CLOTHING'],
    'Confirm these are rags or jute, not whole garments.'],
  ['Tire', 'DRY_RUBBER', 'FULL'],
  ['Wood', 'DRY_WOOD', 'FULL'],
];

export const SOURCE_CLASS_MAPPINGS: readonly SourceClassMapping[] = ROWS.map(
  ([sourceClass, code, status, rule = 'DIRECT', alternatives = [], note], index) => ({
    sourceClassIndex: index,
    sourceClass,
    adaniCategoryCode: code,
    mappingStatus: status,
    rule,
    alternativeCodes: alternatives,
    ...(note ? { verificationNote: note } : {}),
    ...(status === 'REJECTED' ? { rejectionReason: 'UNSUPPORTED_OBJECT_CLASS' as const } : {}),
  }),
);

const BY_CLASS = new Map(SOURCE_CLASS_MAPPINGS.map(m => [m.sourceClass, m]));

/**
 * Policy for a source class. Looks up by name (the stable identifier); the index
 * is only cross-checked. Returns null for an unknown class (e.g. a new model drop),
 * which callers must treat as REJECTED rather than guess.
 */
export function getSourceMapping(
  sourceClass: string,
  sourceClassIndex?: number,
): SourceClassMapping | null {
  const mapping = BY_CLASS.get(sourceClass);
  if (!mapping) return null;
  if (sourceClassIndex !== undefined && sourceClassIndex !== mapping.sourceClassIndex) return null;
  return mapping;
}

export interface ConfidenceThresholds {
  /** Detections below this are dropped. */
  readonly floor: number;
  /** A FULL mapping may drive a suggestion at or above this. */
  readonly full: number;
  /** A PARTIAL mapping needs this (higher, because a subtype check is involved). */
  readonly partial: number;
}

/** Starting points, not calibrated values. Calibrate on real Adani site photos. */
export const DEFAULT_THRESHOLDS: ConfidenceThresholds = { floor: 0.3, full: 0.5, partial: 0.6 };

export function requiredConfidence(
  status: MappingStatus,
  thresholds: ConfidenceThresholds = DEFAULT_THRESHOLDS,
): number | null {
  if (status === 'FULL') return thresholds.full;
  if (status === 'PARTIAL') return thresholds.partial;
  return null;
}

const SUPPORTED = new Set<string>(AI_SUPPORTED_CODES);

export function isAiSupportedCode(code: string | null | undefined): code is AdaniCategoryCode {
  return !!code && SUPPORTED.has(code);
}

export function isAdaniCategoryCode(code: string | null | undefined): code is AdaniCategoryCode {
  return !!code && Object.prototype.hasOwnProperty.call(ADANI_CATEGORY_NAMES, code);
}
