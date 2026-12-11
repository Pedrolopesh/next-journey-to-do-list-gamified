import { fireEvent, render, screen } from '@testing-library/react-native';

import { CheckBox } from '../check-box';

describe('CheckBox', () => {
  it('reports its state and toggles on press', async () => {
    const onPress = jest.fn();
    await render(<CheckBox checked={false} label="Beber água" onPress={onPress} />);
    const box = screen.getByRole('checkbox', { name: 'Beber água' });
    expect(box.props.accessibilityState).toMatchObject({ checked: false, busy: false });
    await fireEvent.press(box);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores presses while loading or disabled', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(
      <CheckBox checked loading label="Beber água" onPress={onPress} />,
    );
    const busy = screen.getByRole('checkbox', { name: 'Beber água' });
    expect(busy.props.accessibilityState).toMatchObject({ checked: true, busy: true });
    await fireEvent.press(busy);
    await rerender(<CheckBox checked={false} disabled label="Beber água" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Beber água' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
