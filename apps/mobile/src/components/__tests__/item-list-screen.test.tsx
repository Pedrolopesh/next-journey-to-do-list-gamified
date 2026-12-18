import type { Item } from '@nextjourney/contracts';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ItemListScreen } from '@/components/item-list-screen';
import { LEAVE_MS } from '@/components/leaving-row';

let mockItems: Item[] = [];
let mockRefused: (() => void) | undefined;
const mockRefetch = jest.fn(() => Promise.resolve());
const mockDelete = jest.fn();
const mockReorderItems = jest.fn();
const mockReorderCategories = jest.fn();
/** The draggable lists on screen: what a drop would call, and the function that picks a row up. */
const drag = (): {
  rows: { onReorder: (event: { from: number; to: number }) => void };
  pills: { onReorder: (event: { from: number; to: number }) => void };
  startDrag: jest.Mock;
} => jest.requireMock('react-native-reorderable-list').reorderMock;

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/logging', () => ({
  log: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/api/queries', () => ({
  useItems: () => ({
    data: mockItems,
    isPending: false,
    isError: false,
    isSuccess: true,
    // a refetch after a check is running
    isRefetching: true,
    refetch: mockRefetch,
  }),
  useDeleteItem: () => ({ mutate: mockDelete }),
  useReorderItems: () => ({ mutate: mockReorderItems }),
  useReorderCategories: () => ({ mutate: mockReorderCategories }),
  useCategories: () => ({
    data: [
      { id: 'home', name: 'Casa', color: '#fff' },
      { id: 'work', name: 'Trabalho', color: '#000' },
    ],
  }),
}));
jest.mock('@/features/check/use-check-flow', () => ({
  useCheckFlow: () => ({
    // the answer of the API changes the data right away, like the optimistic update
    handleCheck: (item: Item, onRefused?: () => void) => {
      mockRefused = onRefused;
      mockItems = mockItems.map((other) =>
        other.id === item.id ? { ...other, doneToday: true } : other,
      );
    },
    handleUndo: jest.fn(),
    toast: null,
    setToast: jest.fn(),
    error: null,
    setError: jest.fn(),
  }),
}));
jest.mock('@/features/tour/tour-targets', () => ({ useTourTarget: () => ({ current: null }) }));
jest.mock('@/components/tab-screen', () => ({
  TabScreen: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/components/story-progress-card', () => ({ StoryProgressCard: () => null }));
jest.mock('@/components/progress-mini-bar', () => ({ ProgressMiniBar: () => null }));
jest.mock('@/components/exp-toast', () => ({ ExpToast: () => null }));
jest.mock('@/components/fab', () => ({ Fab: () => null }));

const item = (id: string, categoryId: string, extra: Partial<Item> = {}) =>
  ({
    id,
    title: `Item ${id}`,
    categoryId,
    type: 'todo',
    difficulty: 'easy',
    doneToday: false,
    overdue: false,
    streak: 0,
    checksToday: 0,
    checksThisWeek: 0,
    ...extra,
  }) as Item;

/** Titles and headings in the order they are on screen. */
const shown = (): string[] =>
  screen.queryAllByText(/^(Item .|Casa|Trabalho)$/).map((node) => String(node.props.children));

const check = (id: string) => fireEvent.press(screen.getByLabelText(`Marcar Item ${id}`));

const wait = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

const EXIT = LEAVE_MS.hold + LEAVE_MS.slide + LEAVE_MS.collapse + 100;

describe('ItemListScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockRefused = undefined;
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps a checked daily in its place until it has left, then puts it at the end', async () => {
    mockItems = ['a', 'b', 'c'].map((id) => item(id, 'home', { type: 'daily' }));
    await render(<ItemListScreen type="daily" title="Diários" emptyTitle="" emptyHint="" />);
    await check('a');
    await wait(LEAVE_MS.hold);
    expect(shown()).toEqual(['Item a', 'Item b', 'Item c']);
    await wait(EXIT);
    expect(shown()).toEqual(['Item b', 'Item c', 'Item a']);
  });

  it('swiping a row to the right completes it, as the check does', async () => {
    mockItems = ['a', 'b'].map((id) => item(id, 'home', { type: 'daily' }));
    await render(<ItemListScreen type="daily" title="Diários" emptyTitle="" emptyHint="" />);
    await fireEvent.press(screen.getAllByLabelText('Concluir')[0] as never);
    expect(mockItems.find((other) => other.id === 'a')?.doneToday).toBe(true);
    expect(mockItems.find((other) => other.id === 'b')?.doneToday).toBe(false);
  });

  it('deleting from the swipe takes a second tap and removes that item only', async () => {
    mockDelete.mockClear();
    mockItems = ['a', 'b'].map((id) => item(id, 'home'));
    await render(<ItemListScreen type="todo" title="Tarefas" emptyTitle="" emptyHint="" />);
    await fireEvent.press(screen.getAllByLabelText('Excluir')[1] as never);
    expect(mockDelete).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('Confirmar?'));
    expect(mockDelete).toHaveBeenCalledWith('b', expect.anything());
  });

  it('moves a checked habit to the end the same way, already showing the new count', async () => {
    mockItems = ['a', 'b', 'c'].map((id) => item(id, 'home', { type: 'habit' }));
    await render(
      <ItemListScreen type="habit" title="Hábitos" emptyTitle="" emptyHint="" counters />,
    );
    await check('a');
    await wait(LEAVE_MS.hold);
    expect(shown()).toEqual(['Item a', 'Item b', 'Item c']);
    expect(screen.getByText(/Hoje 1 · Semana 1/)).toBeTruthy();
    await wait(EXIT);
    expect(shown()).toEqual(['Item b', 'Item c', 'Item a']);
  });

  it('takes a checked to-do out of the list, without swapping the categories', async () => {
    mockItems = [item('a', 'home'), item('b', 'work'), item('c', 'home')];
    await render(
      <ItemListScreen type="todo" title="Tarefas" emptyTitle="" emptyHint="" groupByCategory />,
    );
    // the first two are the filter pills; what comes after is the list
    const rows = () => shown().slice(2);
    await check('a');
    expect(rows()).toEqual(['Casa', 'Item a', 'Item c', 'Trabalho', 'Item b']);
    await wait(EXIT);
    expect(rows()).toEqual(['Casa', 'Item c', 'Trabalho', 'Item b']);
  });

  it('brings the row back when the check is refused', async () => {
    mockItems = [item('a', 'home'), item('b', 'home')];
    await render(<ItemListScreen type="todo" title="Tarefas" emptyTitle="" emptyHint="" />);
    await check('a');
    mockItems = [item('a', 'home'), item('b', 'home')];
    await act(async () => {
      mockRefused?.();
    });
    await wait(EXIT);
    expect(shown()).toEqual(['Item a', 'Item b']);
    expect(screen.getByLabelText('Marcar Item a')).toBeTruthy();
  });

  it('shows the pull spinner only for the gesture, not for background refetches', async () => {
    mockItems = [item('a', 'home')];
    await render(<ItemListScreen type="todo" title="Tarefas" emptyTitle="" emptyHint="" />);
    // `root` is the outermost host element: the list, which carries the refresh control
    expect(screen.root?.props.refreshControl.props.refreshing).toBe(false);
  });
  describe('changing the order', () => {
    const grouped = async () => {
      mockItems = [item('a', 'home'), item('b', 'work'), item('c', 'home')];
      mockReorderItems.mockClear();
      mockReorderCategories.mockClear();
      await render(
        <ItemListScreen type="todo" title="Tarefas" emptyTitle="" emptyHint="" groupByCategory />,
      );
    };

    it('saves the order of the whole list when a row is dropped inside its category', async () => {
      await grouped();
      // rows: [Casa, a, c, Trabalho, b]: the first item of Casa goes below the second
      await act(async () => {
        drag().rows.onReorder({ from: 1, to: 2 });
      });
      // c takes the place a held, and b (another category) stays where it was
      expect(mockReorderItems).toHaveBeenCalledWith(['c', 'b', 'a'], expect.anything());
    });

    it('keeps a row inside its own category when it is dropped over another one', async () => {
      await grouped();
      // dropped on the "Trabalho" row: it stays at the end of "Casa", which is where it was
      await act(async () => {
        drag().rows.onReorder({ from: 2, to: 4 });
      });
      expect(mockReorderItems).not.toHaveBeenCalled();
    });

    it('ignores a drop of the category title', async () => {
      await grouped();
      await act(async () => {
        drag().rows.onReorder({ from: 0, to: 2 });
      });
      expect(mockReorderItems).not.toHaveBeenCalled();
    });

    it('saves the order of the categories when a pill is dropped (the "all" pill stays first)', async () => {
      await grouped();
      await act(async () => {
        drag().pills.onReorder({ from: 0, to: 1 });
      });
      expect(mockReorderCategories).toHaveBeenCalledWith(['work', 'home'], expect.anything());
    });

    it('holding a row picks it up', async () => {
      await grouped();
      drag().startDrag.mockClear();
      await fireEvent(screen.getByLabelText('Abrir Item a'), 'longPress');
      expect(drag().startDrag).toHaveBeenCalledTimes(1);
    });
  });
});
