import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ProgressionModalHost } from '@/components/progression-modal-host';
import { useFeedbackStore } from '@/features/feedback/feedback-store';

const mockRouter = { push: jest.fn() };

let mockPath = '/';
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => mockPath }));
jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({}) }));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(),
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('@/api/endpoints', () => ({ ackAchievements: jest.fn() }));
jest.mock('@/api/errors', () => ({ toApiError: () => null }));
jest.mock('@/api/queries', () => ({
  queryKeys: {},
  showNextPending: jest.fn(),
  useAchievements: () => ({ data: [] }),
}));
jest.mock('@/auth/session-store', () => ({ useSessionStore: () => null }));
jest.mock('@/logging', () => ({ log: { warn: jest.fn() } }));

const chapter = {
  kind: 'chapter' as const,
  number: 2,
  title: 'Se nada conta',
  text: 'O texto inteiro do capítulo.',
  storyCompleted: false,
};

describe('ProgressionModalHost, completed chapter', () => {
  beforeEach(() => {
    mockRouter.push.mockClear();
    useFeedbackStore.setState({ modals: [chapter] });
  });

  it('announces the chapter and opens it in the reader', async () => {
    await render(<ProgressionModalHost />);
    expect(screen.getByText('Se nada conta')).toBeTruthy();
    expect(screen.queryByText(chapter.text)).toBeNull();
    await fireEvent.press(screen.getByText('Ler agora'));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/story/timeline',
      params: { chapter: '2' },
    });
    expect(useFeedbackStore.getState().modals).toHaveLength(0);
  });

  it('can be left for later', async () => {
    await render(<ProgressionModalHost />);
    await act(() => fireEvent.press(screen.getByText('Continuar')));
    expect(mockRouter.push).not.toHaveBeenCalled();
    expect(useFeedbackStore.getState().modals).toHaveLength(0);
  });
});

describe('ProgressionModalHost, item sheet', () => {
  afterEach(() => {
    mockPath = '/';
    jest.useRealTimers();
  });

  it('waits for the sheet to close before opening the modal', async () => {
    jest.useFakeTimers();
    useFeedbackStore.setState({ modals: [chapter] });
    mockPath = '/item/new';
    const view = await render(<ProgressionModalHost />);
    expect(screen.queryByText('Se nada conta')).toBeNull();
    mockPath = '/todos';
    await view.rerender(<ProgressionModalHost />);
    expect(screen.queryByText('Se nada conta')).toBeNull();
    await act(() => {
      jest.advanceTimersByTime(800);
    });
    expect(screen.getByText('Se nada conta')).toBeTruthy();
  });
});
