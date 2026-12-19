import type { MeResponse } from '@nextjourney/contracts';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { useProgressCardPrefs } from '@/features/progress/card-prefs';

import { StoryProgressCard } from '../story-progress-card';

const base = {
  user: { id: 'u', name: 'P', email: 'p@exemplo.com', timezone: 'UTC', notifyAt: null },
  player: {
    level: 3,
    expInLevel: 50,
    expTotal: 300,
    coins: 42,
    totalChecks: 30,
    story: { chapter: 3, completed: false, expInChapter: 0 },
    expForNextLevel: 200,
  },
  character: null,
  story: { slug: 'beach', name: 'Praia', themeColor: '#0ea5e9', chapterTitle: 'O barco' },
  onboarding: { tutorialSeen: true, hasCharacter: true, hasStory: true },
} as unknown as MeResponse;

let mockMe: MeResponse | undefined = base;
jest.mock('@/api/queries', () => ({
  ...jest.requireActual<object>('@/api/queries'),
  useMe: () => ({ data: mockMe }),
}));

describe('StoryProgressCard', () => {
  it('shows name, chapter, level, coins and the level EXP', async () => {
    mockMe = base;
    await render(<StoryProgressCard showCoins />);
    expect(screen.getByText('Praia')).toBeTruthy();
    expect(screen.getByText('Capítulo 3: O barco')).toBeTruthy();
    expect(screen.getByText('Nível 3')).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
    expect(screen.getByText('50/200 EXP')).toBeTruthy();
    expect(screen.getByRole('progressbar').props.accessibilityValue).toMatchObject({ now: 25 });
  });

  it('without showCoins it does not show the balance (the Home already has the indicator)', async () => {
    mockMe = base;
    await render(<StoryProgressCard />);
    expect(screen.queryByText('42')).toBeNull();
  });

  it('a completed story shows the full bar', async () => {
    mockMe = {
      ...base,
      player: { ...base.player, story: { chapter: 5, completed: true, expInChapter: 0 } },
    };
    await render(<StoryProgressCard />);
    expect(screen.getByText('História concluída')).toBeTruthy();
    expect(screen.getByRole('progressbar').props.accessibilityValue).toMatchObject({ now: 100 });
  });

  it('without data it draws nothing', async () => {
    mockMe = undefined;
    await render(<StoryProgressCard />);
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('minimizes to one compact row and brings the full card back', async () => {
    mockMe = base;
    useProgressCardPrefs.setState({ collapsed: false });
    await render(<StoryProgressCard showCoins collapsible />);
    expect(screen.getByText('Capítulo 3: O barco')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Minimizar o progresso'));
    expect(screen.queryByText('Capítulo 3: O barco')).toBeNull();
    // The compact row keeps the level and the coins
    expect(screen.getByText('Nível 3')).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Mostrar o progresso completo'));
    expect(screen.getByText('Capítulo 3: O barco')).toBeTruthy();
  });

  it('never offers to minimize when it is not collapsible (the Home)', async () => {
    mockMe = base;
    useProgressCardPrefs.setState({ collapsed: true });
    await render(<StoryProgressCard />);
    expect(screen.queryByLabelText('Minimizar o progresso')).toBeNull();
    expect(screen.getByText('Capítulo 3: O barco')).toBeTruthy();
    useProgressCardPrefs.setState({ collapsed: false });
  });
});
