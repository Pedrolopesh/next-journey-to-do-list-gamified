import { renderHook } from '@testing-library/react-native';

import { useGo } from '../use-go';

const mockNavigate = jest.fn();
let mockPath = '/';

jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: mockNavigate }),
  usePathname: () => mockPath,
}));

beforeEach(() => {
  mockNavigate.mockClear();
});

describe('useGo', () => {
  it('goes back to the board from the profile tab, where the stack holds no other screen', async () => {
    mockPath = '/profile';
    const { result } = await renderHook(() => useGo());
    result.current('/');
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('goes from one page to another with a single navigation', async () => {
    mockPath = '/history';
    const { result } = await renderHook(() => useGo());
    result.current('/story/timeline');
    expect(mockNavigate).toHaveBeenCalledWith('/story/timeline');
  });

  it('does nothing when the page is already the open one', async () => {
    mockPath = '/achievements';
    const { result } = await renderHook(() => useGo());
    result.current('/achievements');
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
