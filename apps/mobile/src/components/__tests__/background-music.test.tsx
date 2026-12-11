import { render } from '@testing-library/react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { useSessionStore } from '@/auth/session-store';
import { useAudioStore } from '@/features/audio/audio-store';
import { BackgroundMusic } from '@/features/audio/background-music';
import { ENTRY } from '@/features/audio/tracks';
import { useIntroStore } from '@/features/entry/intro-store';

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
const mockSource = jest.fn<number | string | null, [string | null | undefined]>(() => 1);
jest.mock('@/features/audio/use-track-source', () => ({
  useTrackSource: (scene: string | null | undefined) => mockSource(scene),
}));
const mockMe = jest.fn(() => ({ data: undefined, isLoading: false }));
jest.mock('@/api/queries', () => ({ useMe: () => mockMe() }));

describe('BackgroundMusic', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSource.mockReturnValue(1);
    useSessionStore.setState({ status: 'signedIn' });
    useIntroStore.setState({ ended: false });
    mockMe.mockReturnValue({ data: undefined, isLoading: false });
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

  it('asks for the theme only when no scenery is saved', async () => {
    useAudioStore.setState({ musicOn: true, preview: null });
    await render(<BackgroundMusic />);
    expect(mockSource).toHaveBeenLastCalledWith(null);
  });

  it('asks for the saved scenery, not the theme', async () => {
    useAudioStore.setState({ musicOn: true, preview: null });
    mockMe.mockReturnValue({ data: { story: { slug: 'rooftop' } } as never, isLoading: false });
    await render(<BackgroundMusic />);
    expect(mockSource).toHaveBeenLastCalledWith('rooftop');
  });

  it('plays nothing while the profile is loading or the track is not there yet', async () => {
    useAudioStore.setState({ musicOn: true, preview: null });
    mockMe.mockReturnValue({ data: undefined, isLoading: true });
    mockSource.mockReturnValue(null);
    await render(<BackgroundMusic />);
    expect(mockSource).toHaveBeenLastCalledWith(undefined);
    expect(createAudioPlayer).not.toHaveBeenCalled();
  });

  it('waits while the saved session is being restored', async () => {
    useAudioStore.setState({ musicOn: true, preview: null });
    useSessionStore.setState({ status: 'loading' });
    await render(<BackgroundMusic />);
    expect(mockSource).toHaveBeenLastCalledWith(undefined);
  });

  it('signed out, stays silent while the entry video plays its own sound', async () => {
    useAudioStore.setState({ musicOn: true, preview: null });
    useSessionStore.setState({ status: 'signedOut' });
    await render(<BackgroundMusic />);
    expect(createAudioPlayer).not.toHaveBeenCalled();
  });

  it('signed out, loops the entry ambience once the video ends', async () => {
    useAudioStore.setState({ musicOn: true, preview: null });
    useSessionStore.setState({ status: 'signedOut' });
    useIntroStore.setState({ ended: true });
    await render(<BackgroundMusic />);
    expect(createAudioPlayer).toHaveBeenCalledWith(ENTRY);
    expect(mockPlayer.play).toHaveBeenCalled();
  });

  it('stays quiet when the person turned the music off', async () => {
    useAudioStore.setState({ musicOn: false });
    await render(<BackgroundMusic />);
    expect(mockPlayer.play).not.toHaveBeenCalled();
  });
});
