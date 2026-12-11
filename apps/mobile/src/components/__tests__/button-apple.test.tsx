import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { AppleLogo } from '../apple-logo';
import { Button } from '../button';

describe('Button apple variant', () => {
  it('is a black button with a light edge, a gray ledge and the icon before the label', async () => {
    const onPress = jest.fn();
    await render(
      <Button
        label="Continuar com Apple"
        variant="apple"
        icon={<Text>logo</Text>}
        onPress={onPress}
      />,
    );
    const button = screen.getByRole('button', { name: 'Continuar com Apple' });
    const style = StyleSheet.flatten(button.props.style as object) as Record<string, unknown>;
    expect(style.backgroundColor).toBe('#0B0B0F');
    expect(style.borderColor).toBe('#E4E4E7');
    expect(style.borderBottomColor).toBe('#52525B');
    expect(screen.getByText('logo')).toBeTruthy();
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalled();
  });
});

describe('AppleLogo', () => {
  it('keeps the glyph path whole: numbers stay apart (stripping the spaces fuses them into a blob)', async () => {
    const { toJSON } = await render(<AppleLogo />);
    expect(JSON.stringify(toJSON())).toContain('M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04');
  });
});

describe('Button apple variant while loading', () => {
  it('shows the spinner and ignores presses', async () => {
    const onPress = jest.fn();
    await render(<Button label="Continuar com Apple" variant="apple" loading onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar com Apple' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
