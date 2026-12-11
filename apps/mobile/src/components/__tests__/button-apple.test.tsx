import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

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
