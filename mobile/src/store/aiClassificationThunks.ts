/**
 * Kick off classification for a freshly captured WASTE photo without blocking
 * navigation. CaptureWasteScreen dispatches this right after setDraftPhoto and then
 * navigates to SelectCategoryScreen immediately; the suggestion appears when ready.
 */
import type { Dispatch } from '@reduxjs/toolkit';
import {
  classifyWastePhoto,
  type ClassificationDeps,
} from '../services/wasteClassification/classificationService';
import type { LocalPhotoRef, WasteClassificationResult } from '../services/wasteClassification/types';
import { classificationCompleted, classificationStarted } from './aiClassificationSlice';

export function classifyDraftPhoto(photo: LocalPhotoRef, deps: ClassificationDeps) {
  return async (dispatch: Dispatch): Promise<WasteClassificationResult | null> => {
    if (deps.config.mode === 'off' || photo.photo_type !== 'WASTE') return null;
    dispatch(classificationStarted({ photo }));
    const result = await classifyWastePhoto(photo, deps); // never throws
    dispatch(
      classificationCompleted({
        localPhotoId: photo.local_photo_id,
        fileHash: photo.file_hash ?? null,
        result,
      }),
    );
    return result;
  };
}
