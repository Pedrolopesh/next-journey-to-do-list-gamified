import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useMe } from '@/api/queries';

import { useAudioStore } from './audio-store';
import { preloadSfx } from './sfx';
import { useTrackSource } from './use-track-source';

const VOLUME = 0.25;
const DUCKED_VOLUME = 0.08;
const FADE_STEPS = 10;
const FADE_STEP_MS = 60;

const targetVolume = (): number => (useAudioStore.getState().ducked ? DUCKED_VOLUME : VOLUME);

/** Theme or story track, low and in loop, crossfading when the scenery changes. */
export function BackgroundMusic() {
  const musicOn = useAudioStore((state) => state.musicOn);
  const ducked = useAudioStore((state) => state.ducked);
  const preview = useAudioStore((state) => state.preview);
  const { data: me } = useMe();
  const scene = preview ?? me?.story?.slug ?? null;
  const source = useTrackSource(scene, musicOn);
  const current = useRef<AudioPlayer | null>(null);
  /** Players on their way out; each one is released when its fade ends. */
  const leaving = useRef(new Set<AudioPlayer>());

  useEffect(() => {
    // Respects the silent switch and does not stop what the person is already listening to
    void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
    preloadSfx();
    const old = leaving.current;
    return () => {
      old.forEach((player) => {
        player.remove();
      });
      old.clear();
      current.current?.remove();
      current.current = null;
    };
  }, []);

  useEffect(() => {
    const previous = current.current;
    if (previous) leaving.current.add(previous);
    const next = createAudioPlayer(source);
    Object.assign(next, { loop: true, volume: 0 });
    current.current = next;
    // A play asked before the file is loaded is dropped: ask again once it is ready
    let started = false;
    const status = next.addListener('playbackStatusUpdate', ({ isLoaded, playing }) => {
      if (started || !isLoaded) return;
      if (playing) started = true;
      else if (useAudioStore.getState().musicOn) next.play();
    });
    if (useAudioStore.getState().musicOn) next.play();

    let step = 0;
    const fade = setInterval(() => {
      step += 1;
      const ratio = Math.min(1, step / FADE_STEPS);
      Object.assign(next, { volume: targetVolume() * ratio });
      leaving.current.forEach((player) => {
        Object.assign(player, { volume: targetVolume() * (1 - ratio) });
      });
      if (step < FADE_STEPS) return;
      clearInterval(fade);
      leaving.current.forEach((player) => {
        player.remove();
      });
      leaving.current.clear();
    }, FADE_STEP_MS);

    return () => {
      clearInterval(fade);
      status.remove();
    };
  }, [source]);

  useEffect(() => {
    if (current.current)
      Object.assign(current.current, { volume: ducked ? DUCKED_VOLUME : VOLUME });
  }, [ducked]);

  useEffect(() => {
    if (!musicOn) {
      current.current?.pause();
      leaving.current.forEach((player) => {
        player.pause();
      });
      return;
    }
    current.current?.play();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') current.current?.play();
      else current.current?.pause();
    });
    return () => {
      subscription.remove();
    };
  }, [musicOn]);

  return null;
}
