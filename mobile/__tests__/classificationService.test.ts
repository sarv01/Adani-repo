import { classifyWastePhoto, type ClassificationDeps } from '../src/services/wasteClassification/classificationService';
import {
  DEFAULT_AI_CLASSIFICATION_CONFIG,
  resolveAiClassificationConfig,
  type AiClassificationConfig,
} from '../src/services/wasteClassification/config';
import {
  buildClassificationForm,
  createBackendModelAdapter,
  createFetchMultipartPost,
  createMockModelAdapter,
  fileUri,
  type HttpResponseLike,
  type MultipartPost,
} from '../src/services/wasteClassification/modelAdapter';
import type { LocalPhotoRef } from '../src/services/wasteClassification/types';

const PHOTO: LocalPhotoRef = {
  local_photo_id: 'p-1',
  client_entry_uuid: 'e-1',
  photo_type: 'WASTE',
  file_path: '/data/user/0/app/files/photos/p-1.jpg',
  file_hash: 'abc123',
  size_bytes: 120_000,
  upload_status: 'PENDING',
};
const SCALE: LocalPhotoRef = { ...PHOTO, local_photo_id: 'p-2', photo_type: 'SCALE' };

const cfg = (over: Partial<AiClassificationConfig> = {}): AiClassificationConfig => ({
  ...DEFAULT_AI_CLASSIFICATION_CONFIG,
  mode: 'backend',
  timeoutMs: 1000,
  ...over,
});

const respond = (status: number, body?: unknown, badJson = false): HttpResponseLike => ({
  status,
  json: async () => {
    if (badJson) throw new SyntaxError('bad json');
    return body;
  },
});

const SERVICE_BODY = {
  status: 'PREDICTED',
  modelVersion: 'circularnet-v1-onnx@cd8256350a44',
  mappingVersion: 'adani-cn50-2026.12.1',
  processingTimeMs: 287,
  image: { width: 1280, height: 960 },
  detections: [
    { sourceClass: 'Plastics-PET_Bottle', sourceClassIndex: 27, confidence: 0.91, bbox: { x: 0.1, y: 0.1, width: 0.2, height: 0.5 } },
  ],
};

function deps(post: MultipartPost, over: Partial<ClassificationDeps> = {}, c = cfg()): ClassificationDeps {
  return {
    config: c,
    adapter: createBackendModelAdapter(post, c.endpointPath, c.thresholds),
    isOnline: () => true,
    ...over,
  };
}

describe('classifyWastePhoto never throws and never blocks', () => {
  it('returns the mapped result on success', async () => {
    const post = jest.fn(async () => respond(200, SERVICE_BODY));
    const r = await classifyWastePhoto(PHOTO, deps(post));
    expect(r.status).toBe('PREDICTED');
    expect(r.primary?.adaniCategoryCode).toBe('PLA_PET');
    expect(r.modelVersion).toBe('circularnet-v1-onnx@cd8256350a44');
    expect(post).toHaveBeenCalledWith('/api/v1/waste-classifications', expect.anything(), expect.objectContaining({ signal: expect.anything() }));
  });

  it('is UNAVAILABLE/AI_DISABLED when off, without any request', async () => {
    const post = jest.fn();
    const c = cfg({ mode: 'off' });
    const r = await classifyWastePhoto(PHOTO, deps(post as any, {}, c));
    expect(r).toMatchObject({ status: 'UNAVAILABLE', unavailableReason: 'AI_DISABLED' });
    expect(post).not.toHaveBeenCalled();
  });

  it('refuses SCALE photos so the OCR flow is never touched', async () => {
    const post = jest.fn();
    const r = await classifyWastePhoto(SCALE, deps(post as any));
    expect(r).toMatchObject({ status: 'ERROR', errorReason: 'NOT_A_WASTE_PHOTO' });
    expect(post).not.toHaveBeenCalled();
  });

  it('is OFFLINE without a request when there is no network', async () => {
    const post = jest.fn();
    const r = await classifyWastePhoto(PHOTO, deps(post as any, { isOnline: async () => false }));
    expect(r).toMatchObject({ status: 'UNAVAILABLE', unavailableReason: 'OFFLINE' });
    expect(post).not.toHaveBeenCalled();
  });

  it('treats a failing connectivity check as offline', async () => {
    const r = await classifyWastePhoto(PHOTO, deps(jest.fn() as any, { isOnline: () => { throw new Error('x'); } }));
    expect(r.unavailableReason).toBe('OFFLINE');
  });

  it('times out to UNAVAILABLE/TIMEOUT and aborts the request', async () => {
    jest.useFakeTimers();
    let seen: AbortSignal | undefined;
    const post: MultipartPost = (_p, _b, { signal }) => {
      seen = signal;
      return new Promise(() => {}); // hangs forever
    };
    const pending = classifyWastePhoto(PHOTO, deps(post));
    await jest.advanceTimersByTimeAsync(1001);
    await expect(pending).resolves.toMatchObject({ status: 'UNAVAILABLE', unavailableReason: 'TIMEOUT' });
    expect(seen?.aborted).toBe(true);
    jest.useRealTimers();
  });

  it.each([502, 503, 504])('HTTP %i is SERVICE_UNAVAILABLE', async code => {
    const r = await classifyWastePhoto(PHOTO, deps(async () => respond(code)));
    expect(r).toMatchObject({ status: 'UNAVAILABLE', unavailableReason: 'SERVICE_UNAVAILABLE' });
  });

  it.each([
    [401, 'UNAUTHORIZED'],
    [403, 'UNAUTHORIZED'],
    [400, 'INVALID_IMAGE'],
    [413, 'INVALID_IMAGE'],
    [500, 'HTTP_ERROR'],
  ])('HTTP %i is ERROR/%s', async (code, reason) => {
    const r = await classifyWastePhoto(PHOTO, deps(async () => respond(code)));
    expect(r).toMatchObject({ status: 'ERROR', errorReason: reason });
  });

  it('non-JSON body is ERROR/BAD_RESPONSE', async () => {
    const r = await classifyWastePhoto(PHOTO, deps(async () => respond(200, null, true)));
    expect(r).toMatchObject({ status: 'ERROR', errorReason: 'BAD_RESPONSE' });
  });

  it('network failure (fetch TypeError) is SERVICE_UNAVAILABLE', async () => {
    const r = await classifyWastePhoto(PHOTO, deps(async () => { throw new TypeError('Network request failed'); }));
    expect(r).toMatchObject({ status: 'UNAVAILABLE', unavailableReason: 'SERVICE_UNAVAILABLE' });
  });

  it('an unexpected adapter error becomes ERROR/UNEXPECTED', async () => {
    const r = await classifyWastePhoto(PHOTO, deps(async () => { throw new Error('boom'); }));
    expect(r).toMatchObject({ status: 'ERROR', errorReason: 'UNEXPECTED', errorMessage: 'boom' });
  });

  it('caller cancellation (photo retaken) is INTERRUPTED', async () => {
    const controller = new AbortController();
    const post: MultipartPost = (_p, _b, { signal }) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
    const pending = classifyWastePhoto(PHOTO, deps(post, { signal: controller.signal }));
    controller.abort();
    await expect(pending).resolves.toMatchObject({ status: 'UNAVAILABLE', unavailableReason: 'INTERRUPTED' });
  });
});

it('cancellation wins even if the adapter ignores abort', async () => {
  const controller = new AbortController();
  const post: MultipartPost = () => new Promise(() => {}); // never settles, ignores signal
  const pending = classifyWastePhoto(PHOTO, deps(post, { signal: controller.signal }));
  await new Promise(r => setTimeout(r, 5)); // listener is attached by now
  controller.abort();
  await expect(pending).resolves.toMatchObject({ status: 'UNAVAILABLE', unavailableReason: 'INTERRUPTED' });
});

describe('request construction', () => {
  it('sends the existing photo file read-only, with correlation ids', () => {
    // Jest runs on Node's FormData; the app runs on React Native's, which accepts
    // {uri, name, type} file parts. Use React Native's here.
    const RNFormData = require('react-native/Libraries/Network/FormData').default;
    const original = (global as any).FormData;
    (global as any).FormData = RNFormData;
    let parts: unknown;
    try {
      parts = (buildClassificationForm(PHOTO) as any).getParts();
    } finally {
      (global as any).FormData = original;
    }
    const flat = JSON.stringify(parts);
    expect(flat).toContain('"type":"image/jpeg"');
    expect(flat).toContain('file:///data/user/0/app/files/photos/p-1.jpg');
    expect(flat).toContain('client_entry_uuid');
    expect(flat).toContain('local_photo_id');
  });

  it('keeps existing URI schemes', () => {
    expect(fileUri('content://media/1')).toBe('content://media/1');
    expect(fileUri('/x.jpg')).toBe('file:///x.jpg');
  });

  it('fetch transport adds the existing JWT and never a model-service key', async () => {
    const fetchImpl = jest.fn(async () => ({ status: 200, json: async () => ({}) })) as any;
    const post = createFetchMultipartPost('https://host/aiml/adanibackend/', () => 'jwt-token', fetchImpl);
    await post('/api/v1/waste-classifications', new FormData(), { signal: new AbortController().signal });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://host/aiml/adanibackend/api/v1/waste-classifications');
    expect(init.headers.Authorization).toBe('Bearer jwt-token');
    expect(JSON.stringify(init.headers)).not.toMatch(/Model-Service/i);
  });
});

describe('mock adapter (test mode)', () => {
  it('labels its output SIMULATED', async () => {
    jest.useFakeTimers();
    const c = cfg({ mode: 'mock' });
    const pending = classifyWastePhoto(PHOTO, {
      config: c,
      adapter: createMockModelAdapter(c.thresholds, 'MIXED', 10),
      isOnline: () => false, // mock mode does not need the network
    });
    await jest.advanceTimersByTimeAsync(20);
    const r = await pending;
    expect(r.bboxSource).toBe('SIMULATED');
    expect(r.modelVersion).toBe('mock');
    expect(r.detections.length).toBe(5);
    jest.useRealTimers();
  });
});

describe('config', () => {
  it('defaults to off with audit sync disabled', () => {
    expect(resolveAiClassificationConfig({}, true)).toMatchObject({ mode: 'off', syncAuditEnabled: false });
  });

  it('refuses mock mode in release builds', () => {
    expect(resolveAiClassificationConfig({ AI_CLASSIFICATION_MODE: 'mock' }, false).mode).toBe('off');
    expect(resolveAiClassificationConfig({ AI_CLASSIFICATION_MODE: 'mock' }, true).mode).toBe('mock');
  });

  it('parses and validates values', () => {
    const c = resolveAiClassificationConfig(
      {
        AI_CLASSIFICATION_MODE: 'BACKEND',
        AI_CLASSIFICATION_TIMEOUT_MS: '5000',
        AI_THRESHOLD_FULL: '0.7',
        AI_THRESHOLD_PARTIAL: '0.8',
        AI_SYNC_AUDIT_ENABLED: 'true',
      },
      false,
    );
    expect(c).toMatchObject({ mode: 'backend', timeoutMs: 5000, syncAuditEnabled: true });
    expect(c.thresholds).toEqual({ floor: 0.3, full: 0.7, partial: 0.8 });
  });

  it('falls back on invalid values', () => {
    const c = resolveAiClassificationConfig(
      { AI_CLASSIFICATION_TIMEOUT_MS: 'abc', AI_THRESHOLD_FLOOR: '0.9', AI_CLASSIFICATION_PATH: 'no-slash' },
      false,
    );
    expect(c.timeoutMs).toBe(8000);
    expect(c.thresholds).toEqual(DEFAULT_AI_CLASSIFICATION_CONFIG.thresholds);
    expect(c.endpointPath).toBe('/api/v1/waste-classifications');
  });
});
