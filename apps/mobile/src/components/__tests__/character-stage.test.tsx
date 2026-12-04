import { fireEvent, render, screen } from '@testing-library/react-native';

import { CharacterStage } from '../character-stage';

const mockPreview = jest.fn();
jest.mock('@/components/character-preview', () => ({
  CharacterPreview: (props: unknown) => {
    mockPreview(props);
    return null;
  },
  useDefaultPreviewTime: () => 'afternoon',
}));

const layers = { skin: 'light', hair: 'short-brown', outfit: 'tunic-purple' };
const last = () => mockPreview.mock.calls.at(-1)?.[0] as { time: string; direction: string };

describe('CharacterStage', () => {
  beforeEach(() => {
    mockPreview.mockClear();
  });

  it('starts by day and facing the front', async () => {
    await render(<CharacterStage layers={layers} />);
    expect(last()).toMatchObject({ time: 'afternoon', direction: 'down' });
    expect(
      screen.getByRole('button', { name: 'Momento do dia: Tarde' }).props.accessibilityState,
    ).toMatchObject({ selected: true });
  });

  it('lets the person look at the character in the morning, afternoon and night', async () => {
    await render(<CharacterStage layers={layers} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Momento do dia: Noite' }));
    expect(last().time).toBe('night');
    await fireEvent.press(screen.getByRole('button', { name: 'Momento do dia: Manhã' }));
    expect(last().time).toBe('morning');
  });

  it('turns the character through every side, in both ways', async () => {
    await render(<CharacterStage layers={layers} />);
    const right = screen.getByRole('button', { name: 'Girar o personagem para a direita' });
    const left = screen.getByRole('button', { name: 'Girar o personagem para a esquerda' });
    const sides: string[] = [];
    for (let turn = 0; turn < 4; turn += 1) {
      await fireEvent.press(right);
      sides.push(last().direction);
    }
    expect(sides).toEqual(['left', 'up', 'right', 'down']);
    await fireEvent.press(left);
    expect(last().direction).toBe('right');
  });
});
