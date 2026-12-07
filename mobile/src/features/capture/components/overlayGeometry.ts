/** Pure geometry for drawing normalised boxes over an image shown with resizeMode="contain". */
import type { NormalisedBBox } from '../../../services/wasteClassification/types';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where an image of (imgW x imgH) lands inside a (viewW x viewH) box when contained. */
export function containRect(imgW: number, imgH: number, viewW: number, viewH: number): Rect {
  if (imgW <= 0 || imgH <= 0 || viewW <= 0 || viewH <= 0) return { x: 0, y: 0, width: 0, height: 0 };
  const scale = Math.min(viewW / imgW, viewH / imgH);
  const width = imgW * scale;
  const height = imgH * scale;
  return { x: (viewW - width) / 2, y: (viewH - height) / 2, width, height };
}

/** A normalised bbox mapped into view coordinates for the contained image. */
export function bboxToView(b: NormalisedBBox, fit: Rect): Rect {
  return {
    x: fit.x + b.x * fit.width,
    y: fit.y + b.y * fit.height,
    width: b.width * fit.width,
    height: b.height * fit.height,
  };
}

export function formatConfidence(c: number): string {
  return `${Math.round(c * 100)}%`;
}
