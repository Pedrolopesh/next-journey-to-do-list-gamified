import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AxiosError } from 'axios';
import type { PropsWithChildren } from 'react';

import { checkItem } from '@/api/endpoints';
import { queryKeys } from '@/api/queries';
import { useCheckFlow } from '@/features/check/use-check-flow';
import { useFeedbackStore } from '@/features/feedback/feedback-store';
import { useOfflineStore } from '@/features/offline/offline-store';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/api/endpoints', () => ({ checkItem: jest.fn(), fetchMe: jest.fn() }));
jest.mock('@/logging', () => ({
  log: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
let mockId = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `check-${++mockId}` }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light' },
}));

const result = (extra: object = {}) => ({
  expGained: 20,
  coinsGained: 4,
  leveledUp: false,
  level: 1,
  chapterCompleted: false,
  completedChapter: null,
  achievementsUnlocked: [],
  ...extra,
});

const items = ['a', 'b', 'c'].map((id) => ({
  id,
  doneToday: false,
  checksToday: 0,
  checksThisWeek: 0,
}));

type Answer = (itemId: string) => object | Error;

/** Checks three items before the first answer arrives; each answer comes in its own turn. */
async function checkThree(answer: Answer) {
  (checkItem as jest.Mock).mockImplementation(
    (itemId: string) =>
      new Promise((resolve, reject) => {
        setTimeout(
          () => {
            const value = answer(itemId);
            if (value instanceof Error) reject(value);
            else resolve(value);
          },
          10 * ('abc'.indexOf(itemId) + 1),
        );
      }),
  );
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false, gcTime: Infinity } },
  });
  client.setQueryData(queryKeys.items('todo'), items);
  const refetch = jest.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const bannerRef = { current: { send: jest.fn(), reset: jest.fn() } };
  const hook = await renderHook(() => useCheckFlow({ type: 'todo', bannerRef }), { wrapper });
  await act(async () => {
    for (const item of items) hook.result.current.handleCheck(item as never);
    await new Promise((resolve) => setTimeout(resolve, 80));
  });
  const done = () =>
    client.getQueryData<typeof items>(queryKeys.items('todo'))!.map((item) => item.doneToday);
  const itemRefetches = () =>
    refetch.mock.calls.filter(([filter]) => filter?.queryKey?.[0] === 'items').length;
  return { client, done, itemRefetches };
}

describe('several checks before the first answer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useFeedbackStore.getState().clear();
    useOfflineStore.setState({ queue: [] });
  });

  it('handles the answer of every check and refetches the lists only once', async () => {
    const run = await checkThree((id) => result({ leveledUp: true, level: 'abc'.indexOf(id) + 2 }));
    await waitFor(() => {
      expect(Object.keys(useFeedbackStore.getState().checks)).toEqual(['a', 'b', 'c']);
    });
    expect(useFeedbackStore.getState().modals).toEqual([
      { kind: 'level', level: 2 },
      { kind: 'level', level: 3 },
      { kind: 'level', level: 4 },
    ]);
    expect(run.itemRefetches()).toBe(1);
    run.client.clear();
  });

  it('without network, every check goes to the offline queue', async () => {
    const run = await checkThree(() => new AxiosError('Network Error', 'ERR_NETWORK'));
    await waitFor(() => {
      expect(useOfflineStore.getState().queue.map((entry) => entry.itemId)).toEqual([
        'a',
        'b',
        'c',
      ]);
    });
    expect(run.done()).toEqual([true, true, true]);
    run.client.clear();
  });

  it('a refused check goes back alone', async () => {
    const refused = new AxiosError('x', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 409,
      data: { code: 'ALREADY_COMPLETED', message: 'x' },
      statusText: '',
      headers: {},
      config: { headers: {} } as never,
    });
    const run = await checkThree((id) => (id === 'a' ? refused : result()));
    await waitFor(() => {
      expect(run.done()).toEqual([false, true, true]);
    });
    run.client.clear();
  });

  it('a completed chapter holds the modals, the later ones included, until the portal', async () => {
    const chapter = { number: 1, title: 'A chegada', text: 'Texto', storyCompleted: false };
    const run = await checkThree((id) =>
      id === 'a'
        ? result({ chapterCompleted: true, completedChapter: chapter })
        : result(id === 'b' ? { leveledUp: true, level: 2 } : {}),
    );
    await waitFor(() => {
      expect(useFeedbackStore.getState().held).toHaveLength(2);
    });
    expect(useFeedbackStore.getState().modals).toEqual([]);
    await act(async () => {
      useFeedbackStore.getState().release();
    });
    expect(useFeedbackStore.getState().modals.map((modal) => modal.kind)).toEqual([
      'chapter',
      'level',
    ]);
    run.client.clear();
  });
});
