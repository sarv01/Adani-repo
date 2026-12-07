# Phase 4: AI suggestion in the existing category screen

`SelectCategoryScreen.tsx` was not available, so the UI is delivered as a component that sits
**above the existing 34-category list** and uses the screen's own selection handler, plus the exact
wiring (`mobile/INTEGRATION_PATCHES.md` §7–8). No new screen, no new navigation.

## Component: `AiSuggestionPanel`

`mobile/src/features/capture/components/AiSuggestionPanel.tsx`

| State | What the operator sees | Actions |
|---|---|---|
| AI off | Nothing; the screen is exactly as before | — |
| Pending | "Checking the photo with AI… You can select a category now." | List usable immediately |
| PREDICTED | **AI Suggested Category**, Adani name (from master data), code, real confidence, Mapping: Full/Partial, verification prompts for PARTIAL, "several categories detected" note when mixed | **Confirm suggestion** (one tap), **Select another category**, "Also consider" chips, **View N detected objects** |
| RDF_REJECTED | **RDF / Rejected — AI unable to separately classify this item**, plus the reason in plain words | Full manual list; view detected objects |
| LOW_CONFIDENCE | "No AI suggestion: not confident enough" | Full manual list; view detected objects |
| UNAVAILABLE / ERROR | Reason (offline, timeout, service down, interrupted, failed) | Full manual list; **Try AI again** |

## Operator confirmation

* Nothing is pre-selected and nothing is committed by the AI. "Confirm suggestion" calls the same
  `onSelectCategory(code)` that tapping a row calls; the operator then commits with the screen's
  existing button.
* The operator can override with any of the 34 master categories. The list is never filtered.
* RDF_REJECTED is never shown as, or converted to, `DRY_INERTS_RDF`.
* Category names come from the app's server-versioned master data (`categoryName` prop), with the
  official names as fallback.

## State: `aiClassificationSlice`

Kept **beside** `captureSlice` instead of inside `EntryDraft`, so the existing draft shape, reducers and
storage format are untouched:

* keyed by the WASTE photo's `local_photo_id` and matched on `file_hash`: a retaken photo can never
  show the previous photo's suggestion, and a late response for a replaced photo is ignored;
* `operatorDecided` is dispatched when the operator **commits** the category, and records
  `ACCEPTED_SUGGESTION`, `OVERRODE_SUGGESTION` or `MANUAL_NO_SUGGESTION` with the suggested and
  confirmed codes;
* persisted to AsyncStorage under its own key (`adani.aiClassification.v1`). On restore, a request that
  was in flight becomes `UNAVAILABLE / INTERRUPTED` (no endless spinner, nothing silently re-sent),
  malformed data is dropped, and a completed suggestion is restored intact.

## Scale OCR preserved

`CaptureScaleScreen.tsx`, `ocrService.ts`, `OcrReviewScreen.tsx`, OCR thresholds, `weight_source` and
the manual weight fallback are not touched by any patch. The classifier refuses SCALE photos
(tested). The two pipelines share nothing but the photo store, which the classifier only reads.

## Tests

* `AiSuggestionPanel.test.tsx` (19): every state above; confirm calls the handler with the code;
  never auto-selects; partial prompts and alternative chips; rejected text never contains
  DRY_INERTS_RDF; retry; detected-object list; real boxes drawn after layout; simulated label.
* `aiClassificationState.test.ts` (18): lifecycle, stale/retake protection, decision kinds,
  restart safety, storage round-trip, corrupt storage, pruning, audit payload.
* `categoryScreenFlow.test.tsx` (5): a stand-in category screen wired as in the patch, with a real
  Redux store: all 34 categories present; accept path (one tap, commit, correct `category_id`);
  override path; RDF_REJECTED → manual WET_FOOD; offline → manual entry still recorded.

Rendered with React 19.2.3, React Native 0.87.1, react-native-svg 15 and Testing Library 14, and
type-checked with `tsc --strict`. Not run on a device or simulator here.
