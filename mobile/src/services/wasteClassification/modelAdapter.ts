/**
 * Model adapters: how a WASTE photo reaches a model. Each returns a result built by
 * the app's own mapping (resultBuilder.ts).
 *
 * BackendModelAdapter  -> POST {API base}/api/v1/waste-classifications on the Adani
 *                         backend with the operator's existing JWT. The backend holds
 *                         the model-service URL and key; the app never does.
 * MockModelAdapter     -> canned results, bboxSource = 'SIMULATED'. Dev builds only.
 *
 * An on-device adapter would implement the same interface and return RawDetection[]
 * through buildClassificationResult; see docs/PHASE_3_CLASSIFICATION_SERVICE.md for
 * why it is not built yet (139 MB fp32 ONNX graph, no mobile runtime in the app).
 */
import type { ConfidenceThresholds } from '../../config/adaniClassMapping';
import {
  buildClassificationResult,
  errorResult,
  resultFromServiceResponse,
  unavailableResult,
} from './resultBuilder';
import type { LocalPhotoRef, RawDetection, WasteClassificationResult } from './types';

export interface WasteModelAdapter {
  readonly id: string;
  classify(photo: LocalPhotoRef, signal: AbortSignal): Promise<WasteClassificationResult>;
}

/** Minimal HTTP surface so the adapter can sit on the app's existing api client. */
export interface HttpResponseLike {
  status: number;
  json(): Promise<unknown>;
}

export type MultipartPost = (
  path: string,
  body: FormData,
  options: { signal: AbortSignal },
) => Promise<HttpResponseLike>;

/**
 * A MultipartPost on fetch, for apps whose api client cannot send FormData.
 * `getAccessToken` should return the same JWT the existing client uses.
 */
export function createFetchMultipartPost(
  baseUrl: string,
  getAccessToken: () => Promise<string | null> | string | null,
  fetchImpl: typeof fetch = fetch,
): MultipartPost {
  const base = baseUrl.replace(/\/+$/, '');
  return async (path, body, { signal }) => {
    const token = await getAccessToken();
    return fetchImpl(`${base}${path}`, {
      method: 'POST',
      body,
      signal,
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  };
}

export function fileUri(path: string): string {
  return /^[a-z]+:\/\//i.test(path) ? path : `file://${path}`;
}

export function buildClassificationForm(photo: LocalPhotoRef): FormData {
  const form = new FormData();
  // React Native's FormData accepts {uri, name, type} file parts. The file is read,
  // never modified: file_hash and the upload queue are unaffected.
  form.append('image', {
    uri: fileUri(photo.file_path),
    name: `${photo.local_photo_id}.jpg`,
    type: photo.mime_type ?? 'image/jpeg',
  } as unknown as Blob);
  form.append('client_entry_uuid', photo.client_entry_uuid);
  form.append('local_photo_id', photo.local_photo_id);
  return form;
}

export function createBackendModelAdapter(
  post: MultipartPost,
  endpointPath: string,
  thresholds: ConfidenceThresholds,
): WasteModelAdapter {
  return {
    id: 'backend',
    async classify(photo, signal) {
      const response = await post(endpointPath, buildClassificationForm(photo), { signal });
      if (response.status === 503 || response.status === 502 || response.status === 504) {
        return unavailableResult('SERVICE_UNAVAILABLE', thresholds);
      }
      if (response.status === 401 || response.status === 403) {
        return errorResult('UNAUTHORIZED', `HTTP ${response.status}`, thresholds);
      }
      if (response.status === 400 || response.status === 413 || response.status === 415) {
        return errorResult('INVALID_IMAGE', `HTTP ${response.status}`, thresholds);
      }
      if (response.status < 200 || response.status >= 300) {
        return errorResult('HTTP_ERROR', `HTTP ${response.status}`, thresholds);
      }
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        return errorResult('BAD_RESPONSE', 'response is not JSON', thresholds);
      }
      return resultFromServiceResponse(body, thresholds);
    },
  };
}

export type MockScenario = 'MIXED' | 'SINGLE_PET' | 'PARTIAL_CFL' | 'RDF_REJECTED' | 'LOW_CONFIDENCE';

const MOCK_DETECTIONS: Record<MockScenario, RawDetection[]> = {
  MIXED: [
    { sourceClass: 'Plastics-PET_Bottle', sourceClassIndex: 27, confidence: 0.91, bbox: { x: 0.08, y: 0.12, width: 0.22, height: 0.55 } },
    { sourceClass: 'Fiber_Cardboard', sourceClassIndex: 5, confidence: 0.84, bbox: { x: 0.4, y: 0.35, width: 0.42, height: 0.4 } },
    { sourceClass: 'Aluminium_Can', sourceClassIndex: 0, confidence: 0.77, bbox: { x: 0.7, y: 0.08, width: 0.14, height: 0.25 } },
    { sourceClass: 'Plastics-PP_Spoon', sourceClassIndex: 35, confidence: 0.66, bbox: { x: 0.32, y: 0.78, width: 0.25, height: 0.08 } },
    { sourceClass: 'Footwear', sourceClassIndex: 8, confidence: 0.58, bbox: { x: 0.05, y: 0.72, width: 0.2, height: 0.2 } },
  ],
  SINGLE_PET: [
    { sourceClass: 'Plastics-PET_Bottle', sourceClassIndex: 27, confidence: 0.93, bbox: { x: 0.3, y: 0.1, width: 0.35, height: 0.8 } },
  ],
  PARTIAL_CFL: [
    { sourceClass: 'Bulb', sourceClassIndex: 4, confidence: 0.72, bbox: { x: 0.25, y: 0.2, width: 0.5, height: 0.6 } },
  ],
  RDF_REJECTED: [],
  LOW_CONFIDENCE: [
    { sourceClass: 'Glass_Bottle', sourceClassIndex: 9, confidence: 0.41, bbox: { x: 0.2, y: 0.2, width: 0.3, height: 0.6 } },
  ],
};

/** Simulated output for UI testing. Never use in production builds. */
export function createMockModelAdapter(
  thresholds: ConfidenceThresholds,
  scenario: MockScenario = 'MIXED',
  delayMs = 400,
): WasteModelAdapter {
  return {
    id: `mock:${scenario}`,
    classify(_photo, signal) {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(
          () =>
            resolve(
              buildClassificationResult(MOCK_DETECTIONS[scenario], {
                thresholds,
                image: { width: 1280, height: 960 },
                bboxSource: 'SIMULATED',
                modelVersion: 'mock',
                processingTimeMs: delayMs,
              }),
            ),
          delayMs,
        );
        signal.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(signal.reason ?? new Error('aborted'));
        });
      });
    },
  };
}
