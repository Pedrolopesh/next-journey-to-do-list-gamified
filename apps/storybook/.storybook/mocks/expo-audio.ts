const player = {
  play: () => undefined,
  pause: () => undefined,
  remove: () => undefined,
  seekTo: () => Promise.resolve(),
  volume: 1,
  loop: false,
  muted: false,
  playing: false,
};
export const createAudioPlayer = () => player;
export const useAudioPlayer = () => player;
export const setAudioModeAsync = (): Promise<void> => Promise.resolve();
