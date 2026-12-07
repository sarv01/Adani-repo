/** Per-object table: detection, Adani category (or RDF / Rejected), confidence, status. */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ClassifiedDetection } from '../../../services/wasteClassification/types';
import { detectionColour } from './detectionColours';
import { formatConfidence } from './overlayGeometry';

const STATUS_TEXT = {
  SUGGESTED: 'Supported',
  LOW_CONFIDENCE: 'Low confidence',
  REJECTED: 'RDF / Rejected',
} as const;

export interface DetectionListProps {
  detections: ClassifiedDetection[];
  categoryName: (code: string) => string;
}

export function DetectionList({ detections, categoryName }: DetectionListProps) {
  if (detections.length === 0) {
    return <Text style={styles.empty}>No objects detected.</Text>;
  }
  return (
    <View testID="ai-detection-list" accessibilityRole="list">
      <View style={[styles.row, styles.header]}>
        <Text style={[styles.cell, styles.id, styles.headText]}>Object</Text>
        <Text style={[styles.cell, styles.cat, styles.headText]}>Category</Text>
        <Text style={[styles.cell, styles.conf, styles.headText]}>Confidence</Text>
      </View>
      {detections.map(d => (
        <View
          key={d.detectionId}
          style={styles.row}
          testID={`ai-detection-row-${d.detectionId}`}
          accessible
          accessibilityLabel={`${d.detectionId}: ${
            d.adaniCategoryCode ? categoryName(d.adaniCategoryCode) : 'RDF, rejected'
          }, ${formatConfidence(d.confidence)}, ${STATUS_TEXT[d.detectionStatus]}`}
        >
          <Text style={[styles.cell, styles.id]}>{d.detectionId}</Text>
          <View style={[styles.cell, styles.cat]}>
            <Text style={styles.catName}>
              {d.adaniCategoryCode ? categoryName(d.adaniCategoryCode) : 'RDF / Rejected'}
            </Text>
            <Text style={styles.sub}>
              {d.adaniCategoryCode ?? 'Not separately classified by AI'} · model: {d.sourceClass}
            </Text>
            <Text style={[styles.badge, { color: detectionColour(d.detectionStatus) }]}>
              {STATUS_TEXT[d.detectionStatus]}
              {d.mappingStatus === 'PARTIAL' ? ' · partial mapping' : ''}
            </Text>
          </View>
          <Text style={[styles.cell, styles.conf]}>{formatConfidence(d.confidence)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#D4D4D4' },
  header: { paddingVertical: 4 },
  headText: { fontWeight: '700', fontSize: 12, color: '#525252' },
  cell: { paddingHorizontal: 4 },
  id: { width: 56, fontWeight: '600' },
  cat: { flex: 1 },
  conf: { width: 76, textAlign: 'right' },
  catName: { fontWeight: '600' },
  sub: { fontSize: 11, color: '#737373' },
  badge: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  empty: { color: '#737373', paddingVertical: 8 },
});
