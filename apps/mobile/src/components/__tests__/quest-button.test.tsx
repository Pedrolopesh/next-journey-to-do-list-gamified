import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors } from '@/theme';

import { QuestButton } from '../desktop/quest-button';

function styleOf(name: string) {
  const node = screen.getByRole('button', { name });
  const style = typeof node.props.style === 'function' ? node.props.style({}) : node.props.style;
  return StyleSheet.flatten(style);
}

describe('QuestButton tint', () => {
  it('uses the category color as the face when selected', async () => {
    await render(<QuestButton label="Casa" tint="#2f9e44" selected onPress={() => undefined} />);
    expect(styleOf('Casa').backgroundColor).toBe('#2f9e44');
  });

  it('keeps the neutral face and shows the color only on the edge when not selected', async () => {
    await render(<QuestButton label="Casa" tint="#2f9e44" onPress={() => undefined} />);
    const style = styleOf('Casa');
    expect(style.backgroundColor).toBe(colors.bg.raised);
    expect(style.borderBottomColor).toBe('#2f9e44');
  });

  it('keeps the default look without a tint', async () => {
    await render(<QuestButton label="Todas" selected onPress={() => undefined} />);
    expect(styleOf('Todas').backgroundColor).toBe(colors.bg.selected);
  });
});
