import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { useSessionStore } from '@/auth/session-store';

import { useIntroStore } from '../intro-store';
import { LaunchSplash, SPLASH_FADE_MS, SPLASH_WAIT_MS } from '../launch-splash';

let mockProfilePending = true;
let mockFetchStatus = 'fetching';
// The fade runs in JavaScript here, so the fake timers drive it
jest.mock('@/theme/native-driver', () => ({ NATIVE_DRIVER: false }));
jest.mock('@/api/queries', () => ({
  useMe: () => ({ isPending: mockProfilePending, isError: false, fetchStatus: mockFetchStatus }),
}));

const wait = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

const setSession = (status: 'loading' | 'signedIn' | 'signedOut') =>
  act(async () => {
    useSessionStore.setState({ status });
  });

beforeEach(() => {
  jest.useFakeTimers();
  mockProfilePending = true;
  mockFetchStatus = 'fetching';
  useIntroStore.setState({ phase: 'waiting', ended: false });
  useSessionStore.setState({ status: 'loading' });
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('LaunchSplash', () => {
  it('plays the video when the launch has a session', async () => {
    await render(<LaunchSplash />);
    expect(screen.queryByTestId('launch-splash')).toBeNull();
    await setSession('signedIn');
    expect(screen.getByTestId('launch-splash')).toBeTruthy();
    expect(screen.getByTestId('entry-intro-skip')).toBeTruthy();
  });

  it('stays out of the way when the launch has no session, and after a later sign-in', async () => {
    await render(<LaunchSplash />);
    await setSession('signedOut');
    expect(screen.queryByTestId('launch-splash')).toBeNull();
    await act(async () => {
      useIntroStore.getState().finish();
    });
    await setSession('signedIn');
    expect(screen.queryByTestId('launch-splash')).toBeNull();
  });

  it('holds the last frame until the profile is loaded, then fades out and goes away', async () => {
    const { rerender } = await render(<LaunchSplash />);
    await setSession('signedIn');
    await act(async () => {
      useIntroStore.getState().finish();
    });
    await wait(SPLASH_FADE_MS * 3);
    expect(screen.getByTestId('launch-splash')).toBeTruthy();

    mockProfilePending = false;
    await rerender(<LaunchSplash />);
    await wait(SPLASH_FADE_MS * 2 + 100);
    expect(screen.queryByTestId('launch-splash')).toBeNull();
  });

  it('leaves even if the profile never answers, or while offline', async () => {
    await render(<LaunchSplash />);
    await setSession('signedIn');
    await act(async () => {
      useIntroStore.getState().finish();
    });
    await wait(SPLASH_WAIT_MS + 100);
    await wait(SPLASH_FADE_MS * 2 + 100);
    expect(screen.queryByTestId('launch-splash')).toBeNull();
  });

  it('with reduce motion there is no video and no fade', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    mockProfilePending = false;
    await render(<LaunchSplash />);
    await setSession('signedIn');
    await wait(50);
    expect(screen.queryByTestId('launch-splash')).toBeNull();
  });
});
