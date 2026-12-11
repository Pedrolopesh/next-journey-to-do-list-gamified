import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { useConfettiStore } from '@/features/feedback/confetti-store';

import { CheckBox } from '../check-box';
import { ConfettiHost, makeBurst } from '../pixel-confetti';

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

describe('pixel confetti', () => {
  it('bursts when a press checks the box, not when it unchecks or data arrives checked', async () => {
    // Keep the burst on screen: real timers would end the animation before the assertion
    jest.useFakeTimers();
    const { rerender } = await render(
      <CheckBox checked={false} label="Beber água" onPress={() => undefined} />,
    );
    await rerender(<CheckBox checked label="Beber água" onPress={() => undefined} />);
    expect(screen.queryByTestId('pixel-confetti')).toBeNull();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Beber água' }));
    expect(screen.queryByTestId('pixel-confetti')).toBeNull();

    await rerender(<CheckBox checked={false} label="Beber água" onPress={() => undefined} />);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Beber água' }));
    expect(screen.getByTestId('pixel-confetti').children.length).toBeGreaterThan(0);
    jest.useRealTimers();
  });

  it('sends the burst to the host above the screen when one is mounted', async () => {
    jest.useFakeTimers();
    await render(
      <>
        <CheckBox checked={false} label="Beber água" onPress={() => undefined} />
        <ConfettiHost />
      </>,
    );
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Beber água' }));
    // The row may leave its list: with a host, nothing is drawn inside the row
    expect(screen.queryByTestId('pixel-confetti')).toBeNull();

    await act(() => {
      useConfettiStore.getState().burstAt(120, 300);
    });
    const id = useConfettiStore.getState().bursts.at(-1)?.id ?? 0;
    expect(screen.getByTestId('confetti-host')).toBeTruthy();
    await act(() => {
      useConfettiStore.getState().done(id);
    });
    expect(screen.queryByTestId('confetti-host')).toBeNull();
    jest.useRealTimers();
  });

  it('makes square pieces that fly up and sideways', () => {
    let seed = 1;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const pieces = makeBurst(random);
    expect(pieces).toHaveLength(16);
    for (const piece of pieces) {
      expect(piece.rise).toBeLessThanOrEqual(0);
      expect([3, 4, 6]).toContain(piece.size);
    }
    expect(pieces.some((piece) => piece.dx < 0)).toBe(true);
    expect(pieces.some((piece) => piece.dx > 0)).toBe(true);
  });
});

describe('hover', () => {
  it('keeps the empty box dark while the faint mark is drawn', async () => {
    jest.useFakeTimers();
    await render(<CheckBox checked={false} label="Beber água" onPress={() => undefined} />);
    const box = screen.getByRole('checkbox', { name: 'Beber água' });
    await fireEvent(box, 'hoverIn');
    await act(() => {
      jest.advanceTimersByTime(400);
    });
    const style = StyleSheet.flatten(
      screen.getByRole('checkbox', { name: 'Beber água' }).props.style,
    );
    expect(style.experimental_backgroundImage).toBeUndefined();
    jest.useRealTimers();
  });
});
