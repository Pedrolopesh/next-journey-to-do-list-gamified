import { renderHook } from '@testing-library/react-native';
import { Dimensions, Platform } from 'react-native';

import { useEntrySplit } from '../use-desktop';

const setWidth = (width: number, height = 1000) => {
  const size = { width, height, scale: 2, fontScale: 1 };
  Dimensions.set({ window: size, screen: size });
};

describe('useEntrySplit', () => {
  const original = Platform.OS;
  afterEach(() => {
    Platform.OS = original;
    setWidth(390);
  });

  it('is off on a phone', async () => {
    setWidth(390);
    const { result } = await renderHook(() => useEntrySplit());
    expect(result.current).toBe(false);
  });

  it('keeps a small tablet in the phone column', async () => {
    setWidth(744);
    const { result } = await renderHook(() => useEntrySplit());
    expect(result.current).toBe(false);
  });

  it('keeps a big phone held sideways out', async () => {
    setWidth(932, 430);
    const { result } = await renderHook(() => useEntrySplit());
    expect(result.current).toBe(false);
  });

  it('stays on when a keyboard shrinks the window of a tablet', async () => {
    Dimensions.set({
      window: { width: 820, height: 560, scale: 2, fontScale: 1 },
      screen: { width: 820, height: 1180, scale: 2, fontScale: 1 },
    });
    const { result } = await renderHook(() => useEntrySplit());
    expect(result.current).toBe(true);
  });

  it('is on for an 11-inch tablet held upright', async () => {
    setWidth(820, 1180);
    const { result } = await renderHook(() => useEntrySplit());
    expect(result.current).toBe(true);
  });

  it('is on for a large tablet in the app', async () => {
    setWidth(1032);
    const { result } = await renderHook(() => useEntrySplit());
    expect(result.current).toBe(true);
  });

  it('follows the desktop rule in a browser', async () => {
    Platform.OS = 'web';
    setWidth(1032);
    expect((await renderHook(() => useEntrySplit())).result.current).toBe(false);
    setWidth(1200);
    expect((await renderHook(() => useEntrySplit())).result.current).toBe(true);
  });
});
