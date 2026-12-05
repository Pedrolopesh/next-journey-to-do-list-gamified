import { type AudioPlayer, createAudioPlayer } from 'expo-audio';

import { log } from '@/logging';

import { useAudioStore } from './audio-store';

const SOURCES = {
  login: require('../../../assets/audio/sfx/login.m4a') as number,
  check: require('../../../assets/audio/sfx/check.m4a') as number,
  uncheck: require('../../../assets/audio/sfx/uncheck.m4a') as number,
  create: require('../../../assets/audio/sfx/create.m4a') as number,
  confirm: require('../../../assets/audio/sfx/confirm.m4a') as number,
  open: require('../../../assets/audio/sfx/open.m4a') as number,
  error: require('../../../assets/audio/sfx/error.m4a') as number,
  level: require('../../../assets/audio/sfx/level.m4a') as number,
  chapter: require('../../../assets/audio/sfx/chapter.m4a') as number,
  achievement: require('../../../assets/audio/sfx/achievement.m4a') as number,
};
export type Sfx = keyof typeof SOURCES;

const FANFARES: readonly Sfx[] = ['level', 'chapter', 'achievement'];
const players = new Map<Sfx, AudioPlayer>();
let duckTimer: ReturnType<typeof setTimeout> | undefined;

function playerFor(name: Sfx): AudioPlayer {
  let player = players.get(name);
  if (!player) {
    player = createAudioPlayer(SOURCES[name]);
    players.set(name, player);
  }
  return player;
}

/** Loads every effect ahead of time, so the first one is not late. */
export function preloadSfx(): void {
  (Object.keys(SOURCES) as Sfx[]).forEach(playerFor);
}

/** A sound never breaks the action that asked for it. */
export function playSfx(name: Sfx): void {
  const { sfxOn, setDucked } = useAudioStore.getState();
  if (!sfxOn) return;
  try {
    const player = playerFor(name);
    player
      .seekTo(0)
      .then(() => {
        player.play();
      })
      .catch((cause: unknown) => {
        log.warn('audio.sfx_failed', { name, message: String(cause) });
      });
    if (FANFARES.includes(name)) {
      setDucked(true);
      clearTimeout(duckTimer);
      duckTimer = setTimeout(() => {
        useAudioStore.getState().setDucked(false);
      }, 1800);
    }
  } catch (cause) {
    log.warn('audio.sfx_failed', { name, message: String(cause) });
  }
}
