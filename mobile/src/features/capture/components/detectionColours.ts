import type { DetectionStatus } from '../../../services/wasteClassification/types';

/** Status colours (adjust to the app theme). Solid = suggested, dashed = not suggested. */
export function detectionColour(status: DetectionStatus): string {
  switch (status) {
    case 'SUGGESTED':
      return '#15803D';
    case 'LOW_CONFIDENCE':
      return '#B45309';
    case 'REJECTED':
      return '#B91C1C';
  }
}
