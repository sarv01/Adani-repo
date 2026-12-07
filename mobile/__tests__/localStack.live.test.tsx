/**
 * LIVE local-stack test: the app's own TypeScript against real HTTP.
 *
 *   app code (Redux thunk -> classifyWastePhoto -> backend adapter)
 *     -> local stand-in backend (real proxy route, JWT)
 *     -> model service -> CircularNet
 *   -> AiSuggestionPanel renders the real result -> operator decides
 *   -> buildAiAuditPayload -> sync POST (207) -> MySQL -> since_seq GET
 *
 * Skipped unless AI_LOCAL_BACKEND_URL is set (local_test/run_local_stack.sh sets it).
 * With AI_LOCAL_EXPECT_OUTAGE=1 it checks the behaviour while the model service is down.
 */
import fs from 'fs';
import http from 'http';
import path from 'path';
import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AiSuggestionPanel } from '../src/features/capture/components/AiSuggestionPanel';
import { DEFAULT_AI_CLASSIFICATION_CONFIG } from '../src/services/wasteClassification/config';
import {
  createBackendModelAdapter,
  type HttpResponseLike,
  type MultipartPost,
} from '../src/services/wasteClassification/modelAdapter';
import type { LocalPhotoRef } from '../src/services/wasteClassification/types';
import { buildAiAuditPayload } from '../src/services/sync/aiAuditPayload';
import {
  aiClassificationReducer,
  operatorDecided,
  selectAiRecordForPhoto,
} from '../src/store/aiClassificationSlice';
import { classifyDraftPhoto } from '../src/store/aiClassificationThunks';
import type { AdaniCategoryCode } from '../src/config/adaniClassMapping';

const BASE = process.env.AI_LOCAL_BACKEND_URL; // e.g. http://127.0.0.1:5055/aiml/adanibackend
const OUTAGE = process.env.AI_LOCAL_EXPECT_OUTAGE === '1';
const ROOT = path.resolve(__dirname, '..', '..');
const SAMPLE = path.join(ROOT, 'circularnet/data/samples/conveyor_raw.png');
const EVAL = path.join(ROOT, 'circularnet/outputs/ai_eval/ai_eval.json');
const RUN = `${Date.now().toString(36)}`;

const describeMain = BASE && !OUTAGE ? describe : describe.skip;
const describeOutage = BASE && OUTAGE ? describe : describe.skip;

jest.setTimeout(60_000);

// ---- Node HTTP (jest has no React Native networking) ------------------------------

function request(method: string, url: string, body?: Buffer, headers: Record<string, string> = {}) {
  return new Promise<{ status: number; text: string }>((resolve, reject) => {
    const req = http.request(url, { method, headers }, res => {
      const chunks: Buffer[] = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function postJson(url: string, body: unknown, token?: string) {
  const r = await request('POST', url, Buffer.from(JSON.stringify(body)), {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });
  return { status: r.status, json: JSON.parse(r.text) };
}

/**
 * A MultipartPost that sends the app's real FormData (React Native's implementation,
 * with its {uri, name, type} file part) over Node HTTP, the way the RN networking layer would.
 */
function nodeMultipartPost(baseUrl: string, token: string): MultipartPost {
  return async (p, form): Promise<HttpResponseLike> => {
    const boundary = `----app${Math.random().toString(16).slice(2)}`;
    const chunks: Buffer[] = [];
    for (const part of (form as any).getParts() as any[]) {
      const field = part.fieldName;
      if (part.uri) {
        const file = fs.readFileSync(String(part.uri).replace(/^file:\/\//, ''));
        chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${field}"; ` +
          `filename="${part.name}"\r\nContent-Type: ${part.type}\r\n\r\n`), file, Buffer.from('\r\n'));
      } else {
        chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${field}"\r\n\r\n${part.string}\r\n`));
      }
    }
    chunks.push(Buffer.from(`--${boundary}--\r\n`));
    const r = await request('POST', `${baseUrl}${p}`, Buffer.concat(chunks), {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      Authorization: `Bearer ${token}`,
    });
    return { status: r.status, json: async () => JSON.parse(r.text) };
  };
}

// ---- helpers -----------------------------------------------------------------------

const RNFormData = require('react-native/Libraries/Network/FormData').default;
let originalFormData: unknown;
beforeAll(() => {
  originalFormData = (global as any).FormData;
  (global as any).FormData = RNFormData; // what the app runs on
});
afterAll(() => {
  (global as any).FormData = originalFormData;
});

function photo(file: string, id: string): LocalPhotoRef {
  return {
    local_photo_id: `${RUN}-${id}`,
    client_entry_uuid: `${RUN}-entry-${id}`,
    photo_type: 'WASTE',
    file_path: file,
    file_hash: `hash-${id}`,
    mime_type: file.endsWith('.png') ? 'image/png' : 'image/jpeg',
  };
}

async function token(): Promise<string> {
  return (await postJson(`${BASE}/api/v1/dev/token`, { user_id: 7 })).json.access_token;
}

function makeStore() {
  return configureStore({ reducer: { aiClassification: aiClassificationReducer } });
}

async function classifyInStore(p: LocalPhotoRef, jwt: string) {
  const store = makeStore();
  const config = { ...DEFAULT_AI_CLASSIFICATION_CONFIG, mode: 'backend' as const };
  const adapter = createBackendModelAdapter(nodeMultipartPost(BASE!, jwt), config.endpointPath, config.thresholds);
  await store.dispatch(classifyDraftPhoto(p, { config, adapter, isOnline: () => true }) as any);
  return store;
}

async function syncAndPull(jwt: string, entry: object, uuid: string) {
  const sub = await postJson(`${BASE}/api/v1/waste-entries`, { entries: [entry] }, jwt);
  const created = sub.json.results[0];
  const pulled = await request('GET', `${BASE}/api/v1/waste-entries?since_seq=${created.server_seq - 1}`,
    undefined, { Authorization: `Bearer ${jwt}` });
  const row = JSON.parse(pulled.text).entries.find((e: any) => e.client_entry_uuid === uuid);
  return { status: sub.status, created, row };
}

// ---- main: model service up ----------------------------------------------------------

describeMain('local stack: app code -> backend -> model -> app UI -> sync', () => {
  it('predicts a real photo through the Redux thunk, renders it, and syncs the accepted decision', async () => {
    const jwt = await token();
    const p = photo(SAMPLE, 'accept');
    const store = await classifyInStore(p, jwt);
    const record = selectAiRecordForPhoto(store.getState() as any, p)!;
    const r = record.result!;
    expect(record.phase).toBe('COMPLETE');
    expect(r.status).toBe('PREDICTED');
    expect(r.primary?.adaniCategoryCode).toBe('DRY_ALUMINIUM');
    expect(r.bboxSource).toBe('MODEL');
    expect(r.modelVersion).toMatch(/^circularnet-v1-onnx@[0-9a-f]{12}$/);
    expect(r.detections.length).toBeGreaterThan(1);
    expect(r.detections.every(d => d.adaniCategoryCode !== 'DRY_INERTS_RDF')).toBe(true);

    // What the operator sees on the category screen
    const onSelect = jest.fn();
    await render(<AiSuggestionPanel record={record} photoUri={`file://${SAMPLE}`}
      selectedCategoryCode={null} onSelectCategory={onSelect} />);
    expect(screen.getByTestId('ai-panel-predicted')).toBeTruthy();
    expect(screen.getByTestId('ai-suggested-code')).toHaveTextContent('DRY_ALUMINIUM');
    expect(onSelect).not.toHaveBeenCalled(); // nothing pre-selected
    await fireEvent.press(screen.getByTestId('ai-confirm'));
    expect(onSelect).toHaveBeenCalledWith('DRY_ALUMINIUM');

    // Operator commits -> decision -> audit payload -> sync
    store.dispatch(operatorDecided({ localPhotoId: p.local_photo_id, confirmedCategoryCode: 'DRY_ALUMINIUM' }));
    const decided = selectAiRecordForPhoto(store.getState() as any, p)!;
    const audit = buildAiAuditPayload(decided, 'DRY_ALUMINIUM')!;
    expect(audit.operator_decision).toBe('ACCEPTED_SUGGESTION');
    const { status, created, row } = await syncAndPull(jwt, {
      client_entry_uuid: p.client_entry_uuid, category_code: 'DRY_ALUMINIUM', weight_kg: 14.2,
      weight_source: 'OCR', ai_classification: audit,
    }, p.client_entry_uuid);
    expect(status).toBe(207);
    expect(created).toMatchObject({ status: 'CREATED', ai_audit_stored: true });
    expect(created.warnings).toBeUndefined();
    expect(row.category_code).toBe('DRY_ALUMINIUM');
    expect(row.ai_classification).toMatchObject({
      classification_status: 'PREDICTED', suggested_category_code: 'DRY_ALUMINIUM',
      confirmed_category_code: 'DRY_ALUMINIUM', operator_decision: 'ACCEPTED_SUGGESTION', operator_overrode: false,
      model_version: r.modelVersion, mapping_version: r.mappingVersion,
    });
  });

  it('an override is stored as OVERRODE_SUGGESTION with the operator category on the entry', async () => {
    const jwt = await token();
    const p = photo(SAMPLE, 'override');
    const store = await classifyInStore(p, jwt);
    store.dispatch(operatorDecided({ localPhotoId: p.local_photo_id, confirmedCategoryCode: 'DRY_METALS' }));
    const audit = buildAiAuditPayload(selectAiRecordForPhoto(store.getState() as any, p), 'DRY_METALS')!;
    const { created, row } = await syncAndPull(jwt, {
      client_entry_uuid: p.client_entry_uuid, category_code: 'DRY_METALS', weight_kg: 3, weight_source: 'MANUAL',
      ai_classification: audit,
    }, p.client_entry_uuid);
    expect(created.ai_audit_stored).toBe(true);
    expect(row.category_code).toBe('DRY_METALS');
    expect(row.ai_classification).toMatchObject({
      suggested_category_code: 'DRY_ALUMINIUM', operator_decision: 'OVERRODE_SUGGESTION', operator_overrode: true,
    });
  });

  it('an RDF/Rejected photo shows the rejected panel and the operator records it manually', async () => {
    const evalRows = JSON.parse(fs.readFileSync(EVAL, 'utf8')).images as any[];
    const rdf = evalRows.find(x => x.status === 'RDF_REJECTED');
    const file = path.join(ROOT, 'circularnet/test_dataset', rdf.file);
    const jwt = await token();
    const p = photo(file, 'rdf');
    const store = await classifyInStore(p, jwt);
    const record = selectAiRecordForPhoto(store.getState() as any, p)!;
    expect(record.result!.status).toBe('RDF_REJECTED');
    expect(record.result!.primary).toBeNull();

    await render(<AiSuggestionPanel record={record} selectedCategoryCode={null} onSelectCategory={jest.fn()} />);
    expect(screen.getByTestId('ai-panel-rejected')).toBeTruthy();
    expect(screen.queryByTestId('ai-confirm')).toBeNull(); // nothing to accept
    expect(screen.toJSON() ? JSON.stringify(screen.toJSON()) : '').not.toContain('DRY_INERTS_RDF');

    const chosen: AdaniCategoryCode = 'DRY_INERTS_RDF'; // the operator's own choice
    store.dispatch(operatorDecided({ localPhotoId: p.local_photo_id, confirmedCategoryCode: chosen }));
    const audit = buildAiAuditPayload(selectAiRecordForPhoto(store.getState() as any, p), chosen)!;
    expect(audit.suggested_category_code).toBeNull();
    const { created, row } = await syncAndPull(jwt, {
      client_entry_uuid: p.client_entry_uuid, category_code: chosen, weight_kg: 6, weight_source: 'MANUAL',
      ai_classification: audit,
    }, p.client_entry_uuid);
    expect(created.ai_audit_stored).toBe(true);
    expect(row.ai_classification).toMatchObject({
      classification_status: 'RDF_REJECTED', suggested_category_code: null, operator_decision: 'MANUAL_NO_SUGGESTION',
    });
  });

  it('an expired or wrong login gives an error result, never a crash, and the list stays usable', async () => {
    const p = photo(SAMPLE, 'badjwt');
    const store = await classifyInStore(p, 'not-a-valid-token');
    const record = selectAiRecordForPhoto(store.getState() as any, p)!;
    expect(record.result!.status).toBe('ERROR');
    expect(record.result!.errorReason).toBe('UNAUTHORIZED');
    await render(<AiSuggestionPanel record={record} selectedCategoryCode={null} onSelectCategory={jest.fn()} />);
    expect(screen.getByTestId('ai-panel-unavailable')).toBeTruthy();
  });
});

// ---- outage: model service stopped ---------------------------------------------------

describeOutage('local stack with the model service DOWN', () => {
  it('the app shows "unavailable" quickly and the entry is still recorded manually', async () => {
    const jwt = await token();
    const p = photo(SAMPLE, 'outage');
    const started = Date.now();
    const store = await classifyInStore(p, jwt);
    const elapsed = Date.now() - started;
    const record = selectAiRecordForPhoto(store.getState() as any, p)!;
    expect(record.result!.status).toBe('UNAVAILABLE');
    expect(record.result!.unavailableReason).toBe('SERVICE_UNAVAILABLE');
    expect(elapsed).toBeLessThan(DEFAULT_AI_CLASSIFICATION_CONFIG.timeoutMs);

    await render(<AiSuggestionPanel record={record} selectedCategoryCode={null} onSelectCategory={jest.fn()}
      onRetry={jest.fn()} />);
    expect(screen.getByText(/The AI service is not reachable right now\. Select the category from the list below\./)).toBeTruthy();
    expect(screen.getByTestId('ai-retry')).toBeTruthy();

    store.dispatch(operatorDecided({ localPhotoId: p.local_photo_id, confirmedCategoryCode: 'PLA_PET' }));
    const audit = buildAiAuditPayload(selectAiRecordForPhoto(store.getState() as any, p), 'PLA_PET')!;
    const { created, row } = await syncAndPull(jwt, {
      client_entry_uuid: p.client_entry_uuid, category_code: 'PLA_PET', weight_kg: 2, weight_source: 'OCR',
      ai_classification: audit,
    }, p.client_entry_uuid);
    expect(created.status).toBe('CREATED');
    expect(row.category_code).toBe('PLA_PET');
    expect(row.ai_classification).toMatchObject({
      classification_status: 'UNAVAILABLE', operator_decision: 'MANUAL_NO_SUGGESTION',
    });
  });
});
