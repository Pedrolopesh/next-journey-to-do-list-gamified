import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { useMe } from '@/api/queries';
import { useSessionStore } from '@/auth/session-store';
import { useIntroStore } from '@/features/entry/intro-store';
import { log } from '@/logging';

import { useAudioStore } from './audio-store';
import { pickSource } from './pick-source';
import { preloadSfx } from './sfx';
import { STEPS } from './tracks';
import { useTrackSource } from './use-track-source';

const VOLUME = 0.25;
const DUCKED_VOLUME = 0.08;
const FADE_STEPS = 10;
const FADE_STEP_MS = 60;
/** From silence (after the entry video) the music arrives slowly: about 2 s. */
const ARRIVE_STEP_MS = 200;
/** The footsteps start with the first frame of the video: almost no fade. */
const STEPS_STEP_MS = 15;
/** Footsteps → app music, over the last 1.5 s of the video. */
const OUTRO_STEP_MS = 150;

const targetVolume = (): number => (useAudioStore.getState().ducked ? DUCKED_VOLUME : VOLUME);

/** False until the saved choice is read: nothing plays or downloads before it. */
function useSavedChoiceRead(): boolean {
  return useSyncExternalStore(
    (changed) => useAudioStore.persist.onFinishHydration(changed),
    () => useAudioStore.persist.hasHydrated(),
  );
}

/** A track that finishes loading in the background must not start there. */
const mayPlay = (): boolean =>
  useAudioStore.persist.hasHydrated() &&
  useAudioStore.getState().musicOn &&
  AppState.currentState !== 'background';

/**
 * The track of the scenery in use, low and in loop, crossfading when the scenery changes. Signed out,
 * the entry video's footsteps play with it, and the theme crossfades in over its last moments. The theme
 * plays only when there is no scenery saved; while the session, the profile or the track is loading, the music
 * waits (or keeps the previous track) instead of starting with the theme.
 */
export function BackgroundMusic() {
  const choiceRead = useSavedChoiceRead();
  const musicOn = useAudioStore((state) => state.musicOn) && choiceRead;
  const ducked = useAudioStore((state) => state.ducked);
  const preview = useAudioStore((state) => state.preview);
  const { data: me, isLoading: profileLoading } = useMe();
  const restoring = useSessionStore((state) => state.status === 'loading');
  const scene = preview ?? (restoring || profileLoading ? undefined : (me?.story?.slug ?? null));
  const signedOut = useSessionStore((state) => state.status === 'signedOut');
  const intro = useIntroStore((state) => state.phase);
  const sceneSource = useTrackSource(scene, musicOn);
  const source = pickSource({
    signedOut,
    intro,
    sceneSource,
    steps: STEPS,
  });
  const current = useRef<AudioPlayer | null>(null);
  /** What `current` plays, to pick the length of the next crossfade. */
  const playing = useRef<number | string | null>(null);
  /** Players on their way out; each one is released when its fade ends. */
  const leaving = useRef(new Set<AudioPlayer>());

  useEffect(() => {
    // Respects the silent switch and does not stop what the person is already listening to
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(
      (cause: unknown) => {
        log.warn('audio.mode_failed', { message: String(cause) });
      },
    );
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
    if (source === null) return;
    const previous = current.current;
    const fromSteps = playing.current === STEPS;
    playing.current = source;
    const stepMs =
      source === STEPS
        ? STEPS_STEP_MS
        : fromSteps
          ? OUTRO_STEP_MS
          : previous
            ? FADE_STEP_MS
            : ARRIVE_STEP_MS;
    if (previous) leaving.current.add(previous);
    const next = createAudioPlayer(source);
    // The footsteps play once; the music loops
    Object.assign(next, { loop: source !== STEPS, volume: 0 });
    current.current = next;
    // A play asked before the file is loaded is dropped: ask again once it is ready
    let started = false;
    // Asking again on every update loops forever when the browser blocks autoplay: each play() emits an update
    let asked = false;
    const status = next.addListener('playbackStatusUpdate', ({ isLoaded, playing }) => {
      if (started || !isLoaded) return;
      if (playing) {
        started = true;
        return;
      }
      if (asked) return;
      asked = true;
      if (mayPlay()) next.play();
    });
    if (mayPlay()) next.play();
    // A browser only lets sound start after a touch: ask once more then
    const retryOnTouch = () => {
      if (started || !mayPlay()) return;
      next.play();
    };
    if (Platform.OS === 'web')
      document.addEventListener('pointerdown', retryOnTouch, { once: true });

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
    }, stepMs);

    return () => {
      clearInterval(fade);
      status.remove();
      if (Platform.OS === 'web') document.removeEventListener('pointerdown', retryOnTouch);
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
