/**
 * The captured WASTE photo with the model's boxes drawn over it (react-native-svg).
 * Boxes are only drawn when the result carries real image dimensions. Simulated
 * results are always labelled as such.
 */
import React, { useState } from 'react';
import { Image, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Rect as SvgRect, Text as SvgText } from 'react-native-svg';
import type { WasteClassificationResult } from '../../../services/wasteClassification/types';
import { bboxToView, containRect, formatConfidence } from './overlayGeometry';
import { detectionColour } from './detectionColours';

export interface DetectionOverlayProps {
  photoUri: string;
  result: WasteClassificationResult;
  height?: number;
  highlightIds?: readonly string[];
}

export function DetectionOverlay({ photoUri, result, height = 240, highlightIds }: DetectionOverlayProps) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const img = result.image;
  const fit = img && width > 0 ? containRect(img.width, img.height, width, height) : null;
  const boxed = result.detections.filter(d => d.bbox);

  return (
    <View testID="ai-detection-overlay" style={[styles.frame, { height }]} onLayout={onLayout}>
      <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} resizeMode="contain" />
      {fit && boxed.length > 0 ? (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          {boxed.map(d => {
            const r = bboxToView(d.bbox!, fit);
            const colour = detectionColour(d.detectionStatus);
            const emphasised = !highlightIds || highlightIds.includes(d.detectionId);
            const label = `${d.detectionId} ${d.adaniCategoryCode ?? 'RDF/Rejected'} ${formatConfidence(d.confidence)}`;
            return (
              <React.Fragment key={d.detectionId}>
                <SvgRect
                  testID={`ai-box-${d.detectionId}`}
                  x={r.x}
                  y={r.y}
                  width={r.width}
                  height={r.height}
                  stroke={colour}
                  strokeWidth={emphasised ? 2.5 : 1.5}
                  strokeDasharray={d.detectionStatus === 'SUGGESTED' ? undefined : [5, 4]}
                  fill="none"
                  opacity={emphasised ? 1 : 0.55}
                />
                <SvgRect x={r.x} y={Math.max(0, r.y - 16)} width={Math.min(label.length * 6.2 + 6, width - r.x)} height={16} fill={colour} opacity={0.85} />
                <SvgText x={r.x + 3} y={Math.max(12, r.y - 4)} fill="#FFFFFF" fontSize={11} fontWeight="bold">
                  {label}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      ) : null}
      {result.bboxSource === 'SIMULATED' ? (
        <View style={styles.simBanner} testID="ai-simulated-banner">
          <Text style={styles.simText}>TEST MODE — simulated boxes, not model output</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', backgroundColor: '#111111', borderRadius: 8, overflow: 'hidden' },
  simBanner: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#B45309', paddingVertical: 4 },
  simText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textAlign: 'center' },
});
