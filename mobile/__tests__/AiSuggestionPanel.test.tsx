import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AiSuggestionPanel } from '../src/features/capture/components/AiSuggestionPanel';
import { bboxToView, containRect } from '../src/features/capture/components/overlayGeometry';
import { buildClassificationResult, errorResult, unavailableResult } from '../src/services/wasteClassification/resultBuilder';
import type { RawDetection, WasteClassificationResult } from '../src/services/wasteClassification/types';
import type { AiClassificationRecord } from '../src/store/aiClassificationSlice';

const rec = (result: WasteClassificationResult | null, phase: 'PENDING' | 'COMPLETE' = 'COMPLETE'): AiClassificationRecord => ({
  localPhotoId: 'p-1', clientEntryUuid: 'e-1', fileHash: 'h', phase, requestedAt: '2026-12-03T00:00:00Z',
  completedAt: null, result, decision: null,
});
const box = (x: number) => ({ x, y: 0.1, width: 0.2, height: 0.3 });
const raw = (sourceClass: string, confidence: number, x = 0.1): RawDetection => ({ sourceClass, confidence, bbox: box(x) });
const withImage = (dets: RawDetection[], sim = false) =>
  buildClassificationResult(dets, { image: { width: 1000, height: 800 }, bboxSource: sim ? 'SIMULATED' : 'MODEL' });

async function setup(record: AiClassificationRecord | null, selected: string | null = null) {
  const onSelectCategory = jest.fn();
  const onChooseAnother = jest.fn();
  const onRetry = jest.fn();
  const utils = await render(
    <AiSuggestionPanel
      record={record}
      photoUri="file:///p-1.jpg"
      selectedCategoryCode={selected}
      onSelectCategory={onSelectCategory}
      onChooseAnother={onChooseAnother}
      onRetry={onRetry}
    />,
  );
  return { ...utils, onSelectCategory, onChooseAnother, onRetry };
}

describe('AiSuggestionPanel', () => {
  it('renders nothing without a record or when AI is disabled', async () => {
    expect((await setup(null)).toJSON()).toBeNull();
    expect((await setup(rec(unavailableResult('AI_DISABLED')))).toJSON()).toBeNull();
  });

  it('shows a non-blocking pending state', async () => {
    await setup(rec(null, 'PENDING'));
    expect(screen.getByTestId('ai-panel-pending')).toBeTruthy();
    expect(screen.getByText(/You can select a category now/)).toBeTruthy();
  });

  it('shows the suggestion with Adani name, code, real confidence and mapping', async () => {
    const { onSelectCategory } = await setup(rec(withImage([raw('Plastics-PET_Bottle', 0.87)])));
    expect(screen.getByText('AI Suggested Category')).toBeTruthy();
    expect(screen.getByTestId('ai-suggested-name')).toHaveTextContent('PET');
    expect(screen.getByTestId('ai-suggested-code')).toHaveTextContent('PLA_PET');
    expect(screen.getByTestId('ai-suggested-meta')).toHaveTextContent('Confidence: 87%  ·  Mapping: Full');
    expect(onSelectCategory).not.toHaveBeenCalled(); // never auto-selected
  });

  it('confirm selects the suggested category with one tap', async () => {
    const { onSelectCategory } = await setup(rec(withImage([raw('Fiber_Cardboard', 0.9)])));
    await fireEvent.press(screen.getByTestId('ai-confirm'));
    expect(onSelectCategory).toHaveBeenCalledWith('DRY_CARDBOARD');
  });

  it('reflects that the suggestion is the current selection', async () => {
    await setup(rec(withImage([raw('Fiber_Cardboard', 0.9)])), 'DRY_CARDBOARD');
    expect(screen.getByText('Suggestion selected ✓')).toBeTruthy();
  });

  it('"Select another category" hands back to the full list', async () => {
    const { onChooseAnother, onSelectCategory } = await setup(rec(withImage([raw('Wood', 0.9)])));
    await fireEvent.press(screen.getByTestId('ai-choose-another'));
    expect(onChooseAnother).toHaveBeenCalled();
    expect(onSelectCategory).not.toHaveBeenCalled();
  });

  it('partial mappings show the verification prompt and alternatives', async () => {
    const { onSelectCategory } = await setup(rec(withImage([raw('Metals_Container', 0.8)])));
    expect(screen.getByTestId('ai-suggested-meta')).toHaveTextContent(/Mapping: Partial/);
    expect(screen.getByTestId('ai-verification-note')).toHaveTextContent(/paint, pesticide or chemicals/);
    await fireEvent.press(screen.getByTestId('ai-alt-SPC_PAINT_DRUMS'));
    expect(onSelectCategory).toHaveBeenCalledWith('SPC_PAINT_DRUMS');
  });

  it('RDF_REJECTED explains itself and never mentions DRY_INERTS_RDF', async () => {
    await setup(rec(withImage([raw('Footwear', 0.9)])));
    expect(screen.getByText('RDF / Rejected — AI unable to separately classify this item')).toBeTruthy();
    expect(screen.getByTestId('ai-rejection-reason')).toHaveTextContent(/footwear/);
    expect(screen.queryByTestId('ai-confirm')).toBeNull();
    expect(JSON.stringify(screen.toJSON())).not.toContain('DRY_INERTS_RDF');
  });

  it('RDF_REJECTED with nothing detected points at the unsupported categories', async () => {
    await setup(rec(withImage([])));
    expect(screen.getByTestId('ai-rejection-reason')).toHaveTextContent(/wet, sanitary/);
  });

  it('LOW_CONFIDENCE offers no suggestion', async () => {
    await setup(rec(withImage([raw('Glass_Bottle', 0.4)])));
    expect(screen.getByTestId('ai-panel-low-confidence')).toBeTruthy();
    expect(screen.queryByTestId('ai-confirm')).toBeNull();
  });

  it.each([
    [unavailableResult('OFFLINE'), /No network/],
    [unavailableResult('TIMEOUT'), /too long/],
    [errorResult('HTTP_ERROR'), /AI check failed/],
  ])('unavailable/error state %#: manual selection plus retry', async (result, text) => {
    const { onRetry } = await setup(rec(result));
    expect(screen.getByTestId('ai-panel-unavailable')).toHaveTextContent(text);
    await fireEvent.press(screen.getByTestId('ai-retry'));
    expect(onRetry).toHaveBeenCalled();
  });

  it('shows every detected object with its category and confidence', async () => {
    await setup(rec(withImage([
      raw('Plastics-PET_Bottle', 0.91, 0.05), raw('Aluminium_Can', 0.77, 0.4), raw('Footwear', 0.6, 0.7),
    ])));
    expect(screen.getByTestId('ai-mixed-note')).toBeTruthy();
    expect(screen.queryByTestId('ai-detection-list')).toBeNull();
    await fireEvent.press(screen.getByTestId('ai-toggle-objects'));
    expect(screen.getByTestId('ai-detection-list')).toBeTruthy();
    expect(screen.getByTestId('ai-detection-row-D1')).toHaveTextContent(/PET.*91%/);
    expect(screen.getByTestId('ai-detection-row-D2')).toHaveTextContent(/Aluminium.*77%/);
    expect(screen.getByTestId('ai-detection-row-D3')).toHaveTextContent(/RDF \/ Rejected.*60%/);
  });

  it('draws real boxes once laid out', async () => {
    await setup(rec(withImage([raw('Wood', 0.9), raw('Tire', 0.8, 0.5)])));
    await fireEvent.press(screen.getByTestId('ai-toggle-objects'));
    await fireEvent(screen.getByTestId('ai-detection-overlay'), 'layout', { nativeEvent: { layout: { width: 300, height: 240 } } });
    expect(screen.getByTestId('ai-box-D1')).toBeTruthy();
    expect(screen.getByTestId('ai-box-D2')).toBeTruthy();
    expect(screen.queryByTestId('ai-simulated-banner')).toBeNull();
  });

  it('labels simulated boxes as test mode', async () => {
    await setup(rec(withImage([raw('Wood', 0.9)], true)));
    expect(screen.getByText(/simulated result, not model output/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('ai-toggle-objects'));
    expect(screen.getByTestId('ai-simulated-banner')).toBeTruthy();
  });
});

describe('overlay geometry', () => {
  it('letterboxes a landscape image in a portrait view', async () => {
    expect(containRect(1000, 500, 300, 300)).toEqual({ x: 0, y: 75, width: 300, height: 150 });
  });
  it('maps a normalised box into the contained image', async () => {
    const fit = containRect(1000, 500, 300, 300);
    expect(bboxToView({ x: 0.5, y: 0.5, width: 0.1, height: 0.2 }, fit)).toEqual({ x: 150, y: 150, width: 30, height: 30 });
  });
  it('degenerate sizes give an empty rect', async () => {
    expect(containRect(0, 10, 10, 10).width).toBe(0);
  });
});
