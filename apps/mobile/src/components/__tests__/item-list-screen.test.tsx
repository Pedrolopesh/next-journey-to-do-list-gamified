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
/** The draggable entries on screen by id: what gives their size and what a drop calls. */
const entry = (id: string) =>
  (
    jest.requireMock('@/components/hold-drag').holdDragMock.byId as Record<
      string,
      Record<string, (...args: number[]) => void>
    >
  )[id] as {
    onSize: (size: number) => void;
    onDrop: (translation: number) => void;
  };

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
      // every row is 100 tall (plus the gap the screen adds)
      for (const id of ['a', 'b', 'c']) entry(`item-${id}`).onSize(100);
    };

    it('saves the order of the whole list when a row is dropped lower inside its category', async () => {
      await grouped();
      await act(async () => {
        entry('item-a').onDrop(120);
      });
      // a goes after c; b (another category) keeps its place
      expect(mockReorderItems).toHaveBeenCalledWith(['c', 'b', 'a'], expect.anything());
    });

    it('does nothing for a small move or a drop past the edge of its category', async () => {
      await grouped();
      await act(async () => {
        entry('item-a').onDrop(20);
        entry('item-a').onDrop(-500);
      });
      expect(mockReorderItems).not.toHaveBeenCalled();
    });

    it('keeps a row in its own category however far it is dragged', async () => {
      await grouped();
      await act(async () => {
        entry('item-c').onDrop(900);
      });
      // c is the last of its category: far below is still the end of "Casa"
      expect(mockReorderItems).not.toHaveBeenCalled();
    });

    it('saves the order of the categories when a pill is dropped', async () => {
      await grouped();
      for (const value of ['home', 'work']) entry(`pill-${value}`).onSize(100);
      await act(async () => {
        entry('pill-home').onDrop(150);
      });
      expect(mockReorderCategories).toHaveBeenCalledWith(['work', 'home'], expect.anything());
    });
  });
});
