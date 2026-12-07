/**
 * AI suggestion card, rendered ABOVE the existing 34-category list on
 * SelectCategoryScreen. It never selects anything by itself:
 *
 *  - "Confirm suggestion" calls onSelectCategory(code): exactly what tapping that
 *    category in the existing list does. The operator still commits with the
 *    screen's existing button.
 *  - "Select another category" hands focus back to the full list (all 34 codes).
 *  - RDF_REJECTED / LOW_CONFIDENCE / UNAVAILABLE / ERROR show an explanation and
 *    nothing is suggested. RDF_REJECTED is never shown as DRY_INERTS_RDF.
 *
 * Renders nothing when AI is off, so the screen is unchanged in that case.
 */
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ADANI_CATEGORY_NAMES,
  REJECTION_REASON_TEXT,
  isAdaniCategoryCode,
} from '../../../config/adaniClassMapping';
import type { AiClassificationRecord } from '../../../store/aiClassificationSlice';
import type { UnavailableReason, WasteClassificationResult } from '../../../services/wasteClassification/types';
import { DetectionList } from './DetectionList';
import { DetectionOverlay } from './DetectionOverlay';
import { formatConfidence } from './overlayGeometry';

export interface AiSuggestionPanelProps {
  record: AiClassificationRecord | null;
  /** The WASTE photo's URI (file://…), for the detection overlay. */
  photoUri?: string;
  /** Current selection in the existing single-select list. */
  selectedCategoryCode: string | null;
  /** Same handler the existing category rows use. */
  onSelectCategory: (code: string) => void;
  /** Move focus/scroll to the full category list. */
  onChooseAnother?: () => void;
  /** Re-run classification (shown only when it did not run). */
  onRetry?: () => void;
  /** Name from the app's master data; falls back to the official names. */
  categoryName?: (code: string) => string;
}

const UNAVAILABLE_TEXT: Record<UnavailableReason, string> = {
  AI_DISABLED: 'AI suggestions are turned off.',
  OFFLINE: 'No network, so no AI suggestion.',
  TIMEOUT: 'The AI took too long to respond.',
  SERVICE_UNAVAILABLE: 'The AI service is not reachable right now.',
  INTERRUPTED: 'The AI check was interrupted (the app was closed).',
};

const defaultName = (code: string) =>
  isAdaniCategoryCode(code) ? ADANI_CATEGORY_NAMES[code] : code;

export function AiSuggestionPanel(props: AiSuggestionPanelProps) {
  const { record } = props;
  if (!record) return null;
  const result = record.result;
  if (record.phase === 'PENDING' || !result) return <Pending />;
  if (result.unavailableReason === 'AI_DISABLED') return null;
  return <Completed {...props} result={result} />;
}

function Pending() {
  return (
    <View style={[styles.card, styles.neutral]} testID="ai-panel-pending" accessibilityLiveRegion="polite">
      <View style={styles.inline}>
        <ActivityIndicator size="small" />
        <Text style={styles.body}>  Checking the photo with AI… You can select a category now.</Text>
      </View>
    </View>
  );
}

function Completed({
  result,
  photoUri,
  selectedCategoryCode,
  onSelectCategory,
  onChooseAnother,
  onRetry,
  categoryName = defaultName,
}: AiSuggestionPanelProps & { result: WasteClassificationResult }) {
  const [showObjects, setShowObjects] = useState(false);
  const objects = result.detections.length;

  const objectsToggle =
    objects > 0 ? (
      <Pressable
        testID="ai-toggle-objects"
        accessibilityRole="button"
        onPress={() => setShowObjects(v => !v)}
        style={styles.linkBtn}
      >
        <Text style={styles.link}>
          {showObjects ? 'Hide detected objects' : `View ${objects} detected object${objects === 1 ? '' : 's'}`}
        </Text>
      </Pressable>
    ) : null;

  const objectsView = showObjects ? (
    <View style={styles.objects}>
      {photoUri ? (
        <DetectionOverlay photoUri={photoUri} result={result} highlightIds={result.primary?.detectionIds} />
      ) : null}
      <DetectionList detections={result.detections} categoryName={categoryName} />
    </View>
  ) : null;

  if (result.status === 'PREDICTED' && result.primary) {
    const p = result.primary;
    const selected = selectedCategoryCode === p.adaniCategoryCode;
    return (
      <View style={[styles.card, styles.suggested]} testID="ai-panel-predicted">
        <Text style={styles.kicker}>AI Suggested Category</Text>
        <Text style={styles.title} testID="ai-suggested-name">{categoryName(p.adaniCategoryCode)}</Text>
        <Text style={styles.code} testID="ai-suggested-code">{p.adaniCategoryCode}</Text>
        <Text style={styles.body} testID="ai-suggested-meta">
          Confidence: {formatConfidence(p.confidence)}  ·  Mapping: {p.mappingStatus === 'FULL' ? 'Full' : 'Partial'}
        </Text>
        {p.verificationNotes.map(n => (
          <Text key={n} style={styles.warn} testID="ai-verification-note">⚠ {n}</Text>
        ))}
        {result.isMixed ? (
          <Text style={styles.note} testID="ai-mixed-note">
            Several categories were detected. Confirm the category this entry will be weighed as; record
            other categories as separate entries with their own weights.
          </Text>
        ) : null}
        {result.bboxSource === 'SIMULATED' ? (
          <Text style={styles.warn}>TEST MODE — simulated result, not model output.</Text>
        ) : null}
        <View style={styles.actions}>
          <Pressable
            testID="ai-confirm"
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelectCategory(p.adaniCategoryCode)}
            style={[styles.primaryBtn, selected && styles.primaryBtnDone]}
          >
            <Text style={styles.primaryBtnText}>{selected ? 'Suggestion selected ✓' : 'Confirm suggestion'}</Text>
          </Pressable>
          <Pressable testID="ai-choose-another" accessibilityRole="button" onPress={onChooseAnother} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>Select another category</Text>
          </Pressable>
        </View>
        {p.alternativeCodes.length > 0 ? (
          <View style={styles.altRow}>
            <Text style={styles.note}>Also consider: </Text>
            {p.alternativeCodes.map(code => (
              <Pressable
                key={code}
                testID={`ai-alt-${code}`}
                accessibilityRole="button"
                onPress={() => onSelectCategory(code)}
                style={[styles.chip, selectedCategoryCode === code && styles.chipOn]}
              >
                <Text style={styles.chipText}>{categoryName(code)}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {objectsToggle}
        {objectsView}
      </View>
    );
  }

  if (result.status === 'RDF_REJECTED') {
    return (
      <View style={[styles.card, styles.rejected]} testID="ai-panel-rejected">
        <Text style={styles.title}>RDF / Rejected — AI unable to separately classify this item</Text>
        {result.rejectionReason ? (
          <Text style={styles.body} testID="ai-rejection-reason">{REJECTION_REASON_TEXT[result.rejectionReason]}</Text>
        ) : null}
        <Text style={styles.body}>Select the correct category from the full list below.</Text>
        {objectsToggle}
        {objectsView}
      </View>
    );
  }

  if (result.status === 'LOW_CONFIDENCE') {
    return (
      <View style={[styles.card, styles.neutral]} testID="ai-panel-low-confidence">
        <Text style={styles.title}>No AI suggestion</Text>
        <Text style={styles.body}>The AI is not confident enough to suggest a category. Select it from the list below.</Text>
        {objectsToggle}
        {objectsView}
      </View>
    );
  }

  // UNAVAILABLE or ERROR: never blocks; manual selection continues as before.
  const reason = result.unavailableReason
    ? UNAVAILABLE_TEXT[result.unavailableReason]
    : 'The AI check failed.';
  return (
    <View style={[styles.card, styles.neutral]} testID="ai-panel-unavailable">
      <Text style={styles.body}>{reason} Select the category from the list below.</Text>
      {onRetry && result.unavailableReason !== 'AI_DISABLED' ? (
        <Pressable testID="ai-retry" accessibilityRole="button" onPress={onRetry} style={styles.linkBtn}>
          <Text style={styles.link}>Try AI again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 10, padding: 12, marginBottom: 12, borderWidth: 1 },
  suggested: { borderColor: '#15803D', backgroundColor: '#F0FDF4' },
  rejected: { borderColor: '#B91C1C', backgroundColor: '#FEF2F2' },
  neutral: { borderColor: '#D4D4D4', backgroundColor: '#FAFAFA' },
  inline: { flexDirection: 'row', alignItems: 'center' },
  kicker: { fontSize: 12, fontWeight: '700', color: '#15803D', textTransform: 'uppercase' },
  title: { fontSize: 18, fontWeight: '700', color: '#171717', marginTop: 2 },
  code: { fontFamily: 'monospace', fontSize: 13, color: '#404040', marginBottom: 4 },
  body: { fontSize: 14, color: '#262626', marginTop: 4 },
  note: { fontSize: 13, color: '#525252', marginTop: 6 },
  warn: { fontSize: 13, color: '#92400E', marginTop: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, gap: 8 },
  primaryBtn: { backgroundColor: '#15803D', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  primaryBtnDone: { backgroundColor: '#166534' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700' },
  secondaryBtn: { borderWidth: 1, borderColor: '#737373', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  secondaryBtnText: { color: '#262626', fontWeight: '600' },
  altRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 8, gap: 6 },
  chip: { borderWidth: 1, borderColor: '#A3A3A3', borderRadius: 14, paddingVertical: 4, paddingHorizontal: 10 },
  chipOn: { borderColor: '#15803D', backgroundColor: '#DCFCE7' },
  chipText: { fontSize: 13 },
  linkBtn: { marginTop: 10, paddingVertical: 4 },
  link: { color: '#1D4ED8', fontWeight: '600' },
  objects: { marginTop: 8, gap: 8 },
});
