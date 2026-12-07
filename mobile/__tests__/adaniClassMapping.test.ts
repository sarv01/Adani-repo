import fs from 'fs';
import path from 'path';
import {
  ADANI_CATEGORY_NAMES,
  AI_SUPPORTED_CODES,
  AI_UNSUPPORTED_CODES,
  MAPPING_VERSION,
  RDF_REJECTED,
  SOURCE_CLASS_MAPPINGS,
  getSourceMapping,
  isAiSupportedCode,
  requiredConfidence,
} from '../src/config/adaniClassMapping';

// Present in this repository; absent once the files are copied into the app.
const SHARED = path.resolve(__dirname, '../../shared/adani_class_mapping.json');
const describeIfShared = fs.existsSync(SHARED) ? describe : describe.skip;

describe('Adani master categories', () => {
  it('has all 34 official categories', () => {
    expect(Object.keys(ADANI_CATEGORY_NAMES)).toHaveLength(34);
  });

  it('partitions the 34 into 20 AI-supported and 14 unsupported', () => {
    expect(AI_SUPPORTED_CODES).toHaveLength(20);
    expect(AI_UNSUPPORTED_CODES).toHaveLength(14);
    const all = new Set([...AI_SUPPORTED_CODES, ...AI_UNSUPPORTED_CODES]);
    expect(all.size).toBe(34);
    expect([...all].sort()).toEqual(Object.keys(ADANI_CATEGORY_NAMES).sort());
  });

  it('treats RDF_REJECTED as a status, never a category', () => {
    expect(Object.keys(ADANI_CATEGORY_NAMES)).not.toContain(RDF_REJECTED);
    expect(isAiSupportedCode(RDF_REJECTED)).toBe(false);
  });

  it('uses the client names for the 20 supported codes', () => {
    expect(AI_SUPPORTED_CODES.map(c => `${c}=${ADANI_CATEGORY_NAMES[c]}`)).toEqual([
      'DRY_PAPER=Paper Cardboard', 'DRY_CARDBOARD=Cardboard & Cartons', 'DRY_WOOD=Wood / Furniture',
      'DRY_CLOTHING=Discarded Clothing', 'DRY_METALS=Metals', 'DRY_ALUMINIUM=Aluminium', 'PLA_PET=PET',
      'PLA_HDPE=HDPE', 'PLA_LDPE=LDPE', 'PLA_PP=PP', 'PLA_PVC=PVC', 'DRY_RAGS=Rags', 'DRY_RUBBER=Rubber',
      'DRY_GLASS=Glass (all kinds)', 'PLA_PS=PS', 'PLA_OTHER=Other Plastic (O)', 'PLA_SUP=Single Use Plastic',
      'PLA_MLP=Multi Layered Plastic', 'SPC_CFL=CFL / Tube Lights', 'SPC_BATTERIES=Batteries (Non-IT)',
    ]);
  });
});

describe('source class mapping', () => {
  it('has one row per model class, indexed 0..49', () => {
    expect(SOURCE_CLASS_MAPPINGS).toHaveLength(50);
    SOURCE_CLASS_MAPPINGS.forEach((m, i) => expect(m.sourceClassIndex).toBe(i));
  });

  it('reaches exactly the 20 supported categories', () => {
    const reached = new Set(SOURCE_CLASS_MAPPINGS.flatMap(m => m.adaniCategoryCode ?? []));
    expect([...reached].sort()).toEqual([...AI_SUPPORTED_CODES].sort());
  });

  it('never maps anything to DRY_INERTS_RDF or another unsupported category', () => {
    for (const m of SOURCE_CLASS_MAPPINGS) {
      expect(AI_UNSUPPORTED_CODES).not.toContain(m.adaniCategoryCode);
    }
  });

  it('rejects exactly Brush, Footwear and Lighter', () => {
    const rejected = SOURCE_CLASS_MAPPINGS.filter(m => m.mappingStatus === 'REJECTED');
    expect(rejected.map(m => m.sourceClass).sort()).toEqual(['Brush', 'Footwear', 'Lighter']);
    for (const m of rejected) {
      expect(m.adaniCategoryCode).toBeNull();
      expect(m.rejectionReason).toBe('UNSUPPORTED_OBJECT_CLASS');
    }
  });

  it('gives every PARTIAL mapping a safeguard rule and an operator prompt', () => {
    for (const m of SOURCE_CLASS_MAPPINGS.filter(x => x.mappingStatus === 'PARTIAL')) {
      expect(m.rule).not.toBe('DIRECT');
      expect(m.verificationNote).toBeTruthy();
    }
  });

  it('looks up by name and cross-checks the index', () => {
    expect(getSourceMapping('Bulb')?.adaniCategoryCode).toBe('SPC_CFL');
    expect(getSourceMapping('Bulb', 4)?.mappingStatus).toBe('PARTIAL');
    expect(getSourceMapping('Bulb', 5)).toBeNull(); // label/index drift => do not guess
    expect(getSourceMapping('Unobtanium')).toBeNull();
  });

  it('requires more confidence for PARTIAL than FULL', () => {
    expect(requiredConfidence('PARTIAL')!).toBeGreaterThan(requiredConfidence('FULL')!);
    expect(requiredConfidence('REJECTED')).toBeNull();
  });
});

describeIfShared('parity with the Python policy (shared/adani_class_mapping.json)', () => {
  const spec = JSON.parse(fs.readFileSync(SHARED, 'utf8'));

  it('has the same mapping version', () => {
    expect(spec.mappingVersion).toBe(MAPPING_VERSION);
  });

  it('has the same supported / unsupported lists', () => {
    expect(spec.aiSupportedCodes).toEqual([...AI_SUPPORTED_CODES]);
    expect(spec.aiUnsupportedCodes).toEqual([...AI_UNSUPPORTED_CODES]);
  });

  it('has the same 34 category names', () => {
    for (const c of spec.categories) {
      expect(ADANI_CATEGORY_NAMES[c.code as keyof typeof ADANI_CATEGORY_NAMES]).toBe(c.name);
    }
  });

  it('maps every class identically', () => {
    const ts = SOURCE_CLASS_MAPPINGS.map(m => ({
      sourceClassIndex: m.sourceClassIndex,
      sourceClass: m.sourceClass,
      adaniCategoryCode: m.adaniCategoryCode,
      mappingStatus: m.mappingStatus,
      rule: m.rule,
      alternativeCodes: [...m.alternativeCodes],
      rejectionReason: m.rejectionReason ?? null,
    }));
    expect(ts).toEqual(spec.classes);
  });
});
