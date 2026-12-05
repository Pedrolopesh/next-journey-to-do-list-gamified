import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { useAudioStore } from './audio-store';

/** While the screen is in front, the music follows the scenery the person is looking at. */
export function useMusicPreview(scene: string | null): void {
  useFocusEffect(
    useCallback(() => {
      useAudioStore.getState().setPreview(scene);
      return () => {
        useAudioStore.getState().setPreview(null);
      };
    }, [scene]),
  );
}
