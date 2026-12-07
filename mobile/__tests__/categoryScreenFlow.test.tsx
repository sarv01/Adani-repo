/**
 * End-to-end flow on a STAND-IN for SelectCategoryScreen, wired exactly as described
 * in INTEGRATION_PATCHES.md: capture -> classify (non-blocking) -> suggestion above the
 * full 34-category list -> operator confirms or overrides -> commit -> decision + audit.
 * The real screen is not in this repository; this verifies the wiring pattern.
 */
import React, { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ADANI_CATEGORY_NAMES, type AdaniCategoryCode } from '../src/config/adaniClassMapping';
import { AiSuggestionPanel } from '../src/features/capture/components/AiSuggestionPanel';
import { DEFAULT_AI_CLASSIFICATION_CONFIG } from '../src/services/wasteClassification/config';
import { buildClassificationResult, unavailableResult } from '../src/services/wasteClassification/resultBuilder';
import type { LocalPhotoRef, WasteClassificationResult } from '../src/services/wasteClassification/types';
import type { WasteModelAdapter } from '../src/services/wasteClassification/modelAdapter';
import { buildAiAuditPayload } from '../src/services/sync/aiAuditPayload';
import { aiClassificationReducer, operatorDecided, selectAiRecordForPhoto } from '../src/store/aiClassificationSlice';
import { classifyDraftPhoto } from '../src/store/aiClassificationThunks';

// The app's master data (34 rows, each with a numeric category_id from the server).
const MASTER = (Object.keys(ADANI_CATEGORY_NAMES) as AdaniCategoryCode[]).map((code, i) => ({
  category_id: 101 + i, code, name: ADANI_CATEGORY_NAMES[code],
}));

const PHOTO: LocalPhotoRef = {
  local_photo_id: 'p-1', client_entry_uuid: 'e-1', photo_type: 'WASTE', file_path: '/p-1.jpg', file_hash: 'h1',
};

// Minimal stand-in for captureSlice's draft category.
const draftReducer = (state = { category_code: null as string | null }, a: any) =>
  a.type === 'capture/setDraftCategory' ? { category_code: a.payload } : state;

function makeStore() {
  return configureStore({ reducer: { aiClassification: aiClassificationReducer, draft: draftReducer } });
}
type Store = ReturnType<typeof makeStore>;
type State = ReturnType<Store['getState']>;

function StandInSelectCategoryScreen({ onCommitted }: { onCommitted: (entry: object) => void }) {
  const dispatch = useDispatch();
  const record = useSelector((s: State) => selectAiRecordForPhoto(s, PHOTO));
  const [selected, setSelected] = useState<string | null>(null);
  const commit = () => {
    if (!selected) return;
    dispatch({ type: 'capture/setDraftCategory', payload: selected }); // existing behaviour
    dispatch(operatorDecided({ localPhotoId: PHOTO.local_photo_id, confirmedCategoryCode: selected as AdaniCategoryCode }));
    onCommitted({ category_id: MASTER.find(m => m.code === selected)!.category_id });
  };
  return (
    <View>
      <AiSuggestionPanel
        record={record}
        photoUri="file:///p-1.jpg"
        selectedCategoryCode={selected}
        onSelectCategory={setSelected}
      />
      <FlatList
        data={MASTER}
        keyExtractor={m => m.code}
        initialNumToRender={34}
        renderItem={({ item }) => (
          <Pressable testID={`cat-${item.code}`} onPress={() => setSelected(item.code)}>
            <Text>{item.name}{selected === item.code ? ' (selected)' : ''}</Text>
          </Pressable>
        )}
      />
      <Pressable testID="next" disabled={!selected} onPress={commit}><Text>Next</Text></Pressable>
    </View>
  );
}

const adapterReturning = (result: WasteClassificationResult): WasteModelAdapter => ({ id: 't', classify: async () => result });
const deps = (result: WasteClassificationResult) => ({
  config: { ...DEFAULT_AI_CLASSIFICATION_CONFIG, mode: 'backend' as const },
  adapter: adapterReturning(result),
  isOnline: () => true,
});

async function captureAndOpen(result: WasteClassificationResult) {
  const store = makeStore();
  const committed: object[] = [];
  // CaptureWasteScreen: setDraftPhoto(...) then fire-and-forget, then navigate.
  const classification = store.dispatch(classifyDraftPhoto(PHOTO, deps(result)));
  await render(
    <Provider store={store}>
      <StandInSelectCategoryScreen onCommitted={e => committed.push(e)} />
    </Provider>,
  );
  await act(async () => { await classification; });
  return { store, committed };
}

it('keeps all 34 official categories selectable', async () => {
  await captureAndOpen(buildClassificationResult([{ sourceClass: 'Footwear', confidence: 0.9 }]));
  for (const m of MASTER) expect(screen.getByTestId(`cat-${m.code}`)).toBeTruthy();
});

it('accept path: one tap confirms, operator commits, correct category_id is sent', async () => {
  const { store, committed } = await captureAndOpen(
    buildClassificationResult([{ sourceClass: 'Plastics-PET_Bottle', confidence: 0.9 }]),
  );
  expect(store.getState().draft.category_code).toBeNull(); // nothing pre-selected or committed
  await fireEvent.press(screen.getByTestId('ai-confirm'));
  expect(screen.getByText('PET (selected)')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('next'));
  expect(store.getState().draft.category_code).toBe('PLA_PET');
  expect(committed).toEqual([{ category_id: MASTER.find(m => m.code === 'PLA_PET')!.category_id }]);
  const record = selectAiRecordForPhoto(store.getState(), PHOTO);
  expect(buildAiAuditPayload(record, 'PLA_PET')).toMatchObject({ operator_decision: 'ACCEPTED_SUGGESTION' });
});

it('override path: operator picks a different category from the full list', async () => {
  const { store } = await captureAndOpen(buildClassificationResult([{ sourceClass: 'Plastics-PET_Bottle', confidence: 0.9 }]));
  await fireEvent.press(screen.getByTestId('cat-DRY_GLASS'));
  await fireEvent.press(screen.getByTestId('next'));
  expect(store.getState().draft.category_code).toBe('DRY_GLASS');
  expect(selectAiRecordForPhoto(store.getState(), PHOTO)!.decision).toMatchObject({
    kind: 'OVERRODE_SUGGESTION', suggestedCategoryCode: 'PLA_PET', confirmedCategoryCode: 'DRY_GLASS',
  });
});

it('RDF_REJECTED: manual selection of an unsupported category; never converted to DRY_INERTS_RDF', async () => {
  const { store } = await captureAndOpen(buildClassificationResult([]));
  expect(screen.getByTestId('ai-panel-rejected')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('cat-WET_FOOD'));
  await fireEvent.press(screen.getByTestId('next'));
  expect(store.getState().draft.category_code).toBe('WET_FOOD');
  const audit = buildAiAuditPayload(selectAiRecordForPhoto(store.getState(), PHOTO), 'WET_FOOD')!;
  expect(audit).toMatchObject({
    classification_status: 'RDF_REJECTED', suggested_category_code: null, operator_decision: 'MANUAL_NO_SUGGESTION',
  });
});

it('offline: entry is still recorded manually', async () => {
  const { store } = await captureAndOpen(unavailableResult('OFFLINE'));
  expect(screen.getByTestId('ai-panel-unavailable')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('cat-DRY_PAPER'));
  await fireEvent.press(screen.getByTestId('next'));
  expect(store.getState().draft.category_code).toBe('DRY_PAPER');
});
