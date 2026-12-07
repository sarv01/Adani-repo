import fs from 'fs';
import path from 'path';
import { SOURCE_CLASS_MAPPINGS } from '../src/config/adaniClassMapping';
import {
  buildClassificationResult,
  resultFromServiceResponse,
  unavailableResult,
} from '../src/services/wasteClassification/resultBuilder';
import type { RawDetection } from '../src/services/wasteClassification/types';

const det = (sourceClass: string, confidence: number, extra: Partial<RawDetection> = {}): RawDetection => ({
  sourceClass,
  confidence,
  bbox: { x: 0.1, y: 0.1, width: 0.2, height: 0.3 },
  ...extra,
});

describe('status', () => {
  it('suggests a supported object', () => {
    const r = buildClassificationResult([det('Plastics-PET_Bottle', 0.9)]);
    expect(r.status).toBe('PREDICTED');
    expect(r.primary).toMatchObject({
      adaniCategoryCode: 'PLA_PET', adaniCategoryName: 'PET', confidence: 0.9, mappingStatus: 'FULL',
    });
  });

  it.each(['Footwear', 'Brush', 'Lighter'])('%s alone is RDF_REJECTED, not DRY_INERTS_RDF', name => {
    const r = buildClassificationResult([det(name, 0.97)]);
    expect(r.status).toBe('RDF_REJECTED');
    expect(r.rejectionReason).toBe('UNSUPPORTED_OBJECT_CLASS');
    expect(r.primary).toBeNull();
    expect(r.detections[0]).toMatchObject({ adaniCategoryCode: null, detectionStatus: 'REJECTED' });
    expect(JSON.stringify(r)).not.toContain('DRY_INERTS_RDF');
  });

  it('nothing detected is RDF_REJECTED / UNSUPPORTED_ADANI_CATEGORY', () => {
    const r = buildClassificationResult([]);
    expect(r.status).toBe('RDF_REJECTED');
    expect(r.rejectionReason).toBe('UNSUPPORTED_ADANI_CATEGORY');
  });

  it('below threshold is LOW_CONFIDENCE with no suggestion', () => {
    const r = buildClassificationResult([det('Glass_Bottle', 0.42)]);
    expect(r.status).toBe('LOW_CONFIDENCE');
    expect(r.primary).toBeNull();
  });

  it('unknown model class is rejected, never guessed', () => {
    const r = buildClassificationResult([det('Plastics-NEW_Thing', 0.99)]);
    expect(r.status).toBe('RDF_REJECTED');
    expect(r.detections[0]!.adaniCategoryCode).toBeNull();
  });

  it('a class whose index disagrees with its name is rejected', () => {
    const r = buildClassificationResult([det('Wood', 0.99, { sourceClassIndex: 3 })]);
    expect(r.status).toBe('RDF_REJECTED');
  });

  it('PARTIAL mappings need the higher threshold and carry the prompt', () => {
    expect(buildClassificationResult([det('Battery', 0.55)]).status).toBe('LOW_CONFIDENCE');
    const r = buildClassificationResult([det('Battery', 0.7)]);
    expect(r.primary).toMatchObject({ adaniCategoryCode: 'SPC_BATTERIES', mappingStatus: 'PARTIAL' });
    expect(r.primary!.verificationNotes[0]).toMatch(/non-IT/);
  });
});

describe('multi-object', () => {
  it('picks the category with the highest summed confidence and flags mixed', () => {
    const r = buildClassificationResult([
      det('Aluminium_Can', 0.95),
      det('Plastics-PET_Bottle', 0.7),
      det('Plastics-PET_Container', 0.7),
      det('Footwear', 0.9),
    ]);
    expect(r.primary!.adaniCategoryCode).toBe('PLA_PET');
    expect(r.isMixed).toBe(true);
    expect(r.detections.map(d => d.detectionId)).toEqual(['D1', 'D2', 'D3', 'D4']);
    expect(r.detections.map(d => d.detectionStatus)).toEqual(['SUGGESTED', 'REJECTED', 'SUGGESTED', 'SUGGESTED']);
  });

  it('clamps or drops invalid boxes', () => {
    const r = buildClassificationResult([
      det('Wood', 0.9, { bbox: { x: 0.9, y: 0.9, width: 0.5, height: 0.5 } }),
      det('Tire', 0.8, { bbox: { x: NaN, y: 0, width: 1, height: 1 } }),
    ]);
    expect(r.detections[0]!.bbox).toEqual({ x: 0.9, y: 0.9, width: expect.closeTo(0.1), height: expect.closeTo(0.1) });
    expect(r.detections[1]!.bbox).toBeUndefined();
  });
});

describe('service response parsing', () => {
  it('re-applies the app mapping and ignores server-side categories', () => {
    const hostile = {
      status: 'PREDICTED',
      mappingVersion: 'old-version',
      modelVersion: 'circularnet-v1-onnx@abc',
      image: { width: 640, height: 480 },
      detections: [{ sourceClass: 'Footwear', sourceClassIndex: 8, confidence: 0.9, adaniCategoryCode: 'DRY_INERTS_RDF' }],
    };
    const r = resultFromServiceResponse(hostile);
    expect(r.status).toBe('RDF_REJECTED');
    expect(r.detections[0]!.adaniCategoryCode).toBeNull();
    expect(r.serverMappingVersion).toBe('old-version');
    expect(r.modelVersion).toBe('circularnet-v1-onnx@abc');
    expect(r.image).toEqual({ width: 640, height: 480 });
  });

  it.each([null, {}, { detections: 'x' }, { detections: [{ sourceClass: 1 }] }])(
    'malformed body %p is an ERROR result',
    body => {
      const r = resultFromServiceResponse(body);
      expect(r.status).toBe('ERROR');
      expect(r.errorReason).toBe('BAD_RESPONSE');
    },
  );
});

it('unavailable results carry no suggestion', () => {
  const r = unavailableResult('OFFLINE');
  expect(r).toMatchObject({ status: 'UNAVAILABLE', unavailableReason: 'OFFLINE', primary: null, detections: [] });
});

it('every one of the 20 categories can be suggested', () => {
  const seen = new Set<string>();
  for (const m of SOURCE_CLASS_MAPPINGS) {
    const r = buildClassificationResult([det(m.sourceClass, 0.99)]);
    if (r.primary) seen.add(r.primary.adaniCategoryCode);
  }
  expect(seen.size).toBe(20);
});

// ---------------------------------------------------------------------------
// Cross-language parity: the Python model service and this file must agree.
const CASES = path.resolve(__dirname, '../../shared/classification_parity_cases.json');
const describeIfCases = fs.existsSync(CASES) ? describe : describe.skip;

describeIfCases('parity with circularnet/classification.py', () => {
  type Case = { name: string; image: { width: number; height: number }; detections: RawDetection[]; expected: any };
  const cases: Case[] = JSON.parse(fs.readFileSync(CASES, 'utf8'));

  it('has a meaningful number of cases', () => {
    expect(cases.length).toBeGreaterThan(200);
  });

  it.each(cases.map(c => [c.name, c] as const))('%s', (_name, c) => {
    const r = buildClassificationResult(c.detections, { image: c.image });
    const e = c.expected;
    expect(r.status).toBe(e.status);
    expect(r.rejectionReason).toBe(e.rejectionReason);
    expect(r.isMixed).toBe(e.isMixed);
    if (e.primary) {
      expect(r.primary).toMatchObject({
        adaniCategoryCode: e.primary.adaniCategoryCode,
        mappingStatus: e.primary.mappingStatus,
        sourceClass: e.primary.sourceClass,
        detectionIds: e.primary.detectionIds,
        verificationNotes: e.primary.verificationNotes,
        alternativeCodes: e.primary.alternativeCodes,
      });
      expect(r.primary!.confidence).toBeCloseTo(e.primary.confidence, 4);
    } else {
      expect(r.primary).toBeNull();
    }
    expect(r.detections.map(d => [d.sourceClass, d.adaniCategoryCode, d.mappingStatus, d.detectionStatus])).toEqual(
      e.detections.map((d: any) => [d.sourceClass, d.adaniCategoryCode, d.mappingStatus, d.detectionStatus]),
    );
    expect(r.categorySummary.map(s => s.adaniCategoryCode)).toEqual(
      e.categorySummary.map((s: any) => s.adaniCategoryCode),
    );
  });
});
