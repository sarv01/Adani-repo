/**
 * Parses a REAL model-service response captured by
 * backend/tests/test_e2e_live_service.py (E2E_RESPONSE_OUT). Skipped without one.
 */
import fs from 'fs';
import { resultFromServiceResponse } from '../src/services/wasteClassification/resultBuilder';

const file = process.env.AI_E2E_RESPONSE_JSON;
const run = file && fs.existsSync(file) ? it : it.skip;

run('the app reproduces the live service result from its raw fields', () => {
  const body = JSON.parse(fs.readFileSync(file!, 'utf8'));
  const r = resultFromServiceResponse(body);
  expect(r.status).toBe(body.status);
  expect(r.primary?.adaniCategoryCode).toBe(body.primary.adaniCategoryCode);
  expect(r.detections.map(d => [d.detectionId, d.sourceClass, d.adaniCategoryCode, d.detectionStatus])).toEqual(
    body.detections.map((d: any) => [d.detectionId, d.sourceClass, d.adaniCategoryCode, d.detectionStatus]),
  );
  expect(r.serverMappingVersion).toBeUndefined(); // same mapping version on both sides
  expect(r.modelVersion).toBe(body.modelVersion);
});
