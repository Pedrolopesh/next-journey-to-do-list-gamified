import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type AudioState = {
  /** Both start on; the person's choice is kept on the device. */
  musicOn: boolean;
  sfxOn: boolean;
  /** Lowers the music while a fanfare plays. */
  ducked: boolean;
  /** Scenery being previewed (intro and story choice); it wins over the active story. */
  preview: string | null;
  setPreview: (preview: string | null) => void;
  setMusicOn: (on: boolean) => void;
  setSfxOn: (on: boolean) => void;
  setDucked: (ducked: boolean) => void;
};

export const useAudioStore = create<AudioState>()(
  persist(
    (set) => ({
      musicOn: true,
      sfxOn: true,
      ducked: false,
      preview: null,
      setPreview: (preview) => {
        set({ preview });
      },
      setMusicOn: (musicOn) => {
        set({ musicOn });
      },
      setSfxOn: (sfxOn) => {
        set({ sfxOn });
      },
      setDucked: (ducked) => {
        set({ ducked });
      },
    }),
    {
      name: 'audio-prefs',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ musicOn, sfxOn }) => ({ musicOn, sfxOn }),
    },
  ),
);
