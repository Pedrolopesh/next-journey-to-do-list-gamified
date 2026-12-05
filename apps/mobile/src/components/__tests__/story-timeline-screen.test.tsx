import { fireEvent, render, screen } from '@testing-library/react-native';

import TimelineScreen from '@/app/story/timeline';

const mockRouter = { back: jest.fn() };
let mockParams: { chapter?: string } = {};

jest.mock('expo-router', () => ({
  useFocusEffect: () => undefined,
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({}) }));
jest.mock('@/api/endpoints', () => ({ chooseStory: jest.fn() }));
jest.mock('@/api/errors', () => ({ toApiError: () => null }));
jest.mock('@/features/feedback/use-action', () => ({
  useAction: () => ({ run: jest.fn(), loading: false }),
}));
jest.mock('@/components/tab-screen', () => {
  // The factory can only use what it requires itself
  const { Pressable, Text, View } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return {
    TabScreen: ({
      previewStory,
      onBack,
      children,
    }: {
      previewStory: string;
      onBack: () => void;
      children: React.ReactNode;
    }) => (
      <View>
        <Text testID="map">{previewStory}</Text>
        <Pressable onPress={onBack}>
          <Text>voltar</Text>
        </Pressable>
        {children}
      </View>
    ),
  };
});
jest.mock('@/api/queries', () => {
  const chapter = (number: number, title: string, text: string | null) => ({
    number,
    title,
    state: text ? 'completed' : 'locked',
    expInLevel: null,
    expForNextLevel: null,
    text,
    hook: null,
  });
  const stories = [
    {
      slug: 'beach',
      name: 'Praia',
      themeColor: '#0ea5e9',
      description: 'Sol e mar.',
      chapterCount: 5,
      currentChapter: 2,
      chaptersCompleted: 1,
      isActive: true,
    },
    {
      slug: 'castle',
      name: 'Castelo',
      themeColor: '#dc2626',
      description: 'Pedra e tochas.',
      chapterCount: 5,
      currentChapter: 1,
      chaptersCompleted: 0,
      isActive: false,
    },
  ];
  return {
    refreshGameData: jest.fn(),
    useMe: () => ({ data: { story: { slug: 'beach' } } }),
    useStories: () => ({ data: stories, isPending: false, isError: false }),
    useStoryTimeline: () => ({
      data: {
        chapters: [
          chapter(1, 'Cinco reais por um desejo', 'O carro morreu.'),
          chapter(2, 'Se nada conta', null),
        ],
      },
      isPending: false,
      isError: false,
    }),
  };
});

describe('TimelineScreen', () => {
  beforeEach(() => {
    mockParams = {};
    mockRouter.back.mockClear();
  });

  it('reads a chapter in place of the list and goes back to it before leaving', async () => {
    await render(<TimelineScreen />);
    await fireEvent.press(screen.getByText('Ler'));
    expect(screen.getByText('Praia · Capítulo 1')).toBeTruthy();
    expect(screen.getByText('O carro morreu.')).toBeTruthy();
    expect(screen.queryByText('Se nada conta')).toBeNull();

    await fireEvent.press(screen.getByText('voltar'));
    expect(screen.getByText('Se nada conta')).toBeTruthy();
    expect(mockRouter.back).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('voltar'));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });

  it('changes the map when another story is picked', async () => {
    await render(<TimelineScreen />);
    expect(screen.getByTestId('map').props.children).toBe('beach');
    await fireEvent.press(screen.getByRole('radio', { name: /Castelo/ }));
    expect(screen.getByTestId('map').props.children).toBe('castle');
  });

  it('opens straight on the chapter asked by the completion modal', async () => {
    mockParams = { chapter: '1' };
    await render(<TimelineScreen />);
    expect(screen.getByText('O carro morreu.')).toBeTruthy();
  });

  it('shows the list when the chapter asked for is still locked', async () => {
    mockParams = { chapter: '2' };
    await render(<TimelineScreen />);
    expect(screen.getByText('Se nada conta')).toBeTruthy();
    await fireEvent.press(screen.getByText('voltar'));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });
});
