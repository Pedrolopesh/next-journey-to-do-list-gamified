import { render } from '@testing-library/react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { useAudioStore } from '@/features/audio/audio-store';
import { BackgroundMusic } from '@/features/audio/background-music';

const mockPlayer = {
  play: jest.fn(),
  pause: jest.fn(),
  remove: jest.fn(),
  addListener: () => ({ remove: jest.fn() }),
};
jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(() => mockPlayer),
}));
jest.mock('@/features/audio/sfx', () => ({ preloadSfx: jest.fn() }));
jest.mock('@/features/audio/use-track-source', () => ({ useTrackSource: () => 1 }));
jest.mock('@/api/queries', () => ({ useMe: () => ({ data: undefined }) }));

describe('BackgroundMusic', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('respects the silent switch and other apps, and plays when on', async () => {
    useAudioStore.setState({ musicOn: true });
    await render(<BackgroundMusic />);
    expect(setAudioModeAsync).toHaveBeenCalledWith({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
    });
    expect(createAudioPlayer).toHaveBeenCalled();
    expect(mockPlayer.play).toHaveBeenCalled();
  });

  it('stays quiet when the person turned the music off', async () => {
    useAudioStore.setState({ musicOn: false });
    await render(<BackgroundMusic />);
    expect(mockPlayer.play).not.toHaveBeenCalled();
  });
});
