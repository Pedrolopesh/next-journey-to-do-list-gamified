import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { shouldShowTour } from '@/features/tour/tour-store';

import { GuidedTour } from '../guided-tour';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const inProvider = (ui: ReactElement) =>
  render(<SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>);

describe('GuidedTour', () => {
  it('walks through the steps and finishes on the last one', async () => {
    const onFinish = jest.fn();
    await inProvider(<GuidedTour visible onFinish={onFinish} />);
    expect(screen.getByText('Este é o seu QG')).toBeTruthy();
    expect(screen.getByText('1 de 5')).toBeTruthy();

    for (let i = 0; i < 4; i += 1) await fireEvent.press(screen.getByText('Próximo'));
    expect(screen.getByText('Conquistas e novidades')).toBeTruthy();
    expect(screen.queryByText('Pular tutorial')).toBeNull();
    expect(onFinish).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText('Começar a jornada'));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('can be skipped from any step', async () => {
    const onFinish = jest.fn();
    await inProvider(<GuidedTour visible onFinish={onFinish} />);
    await fireEvent.press(screen.getByText('Próximo'));
    await fireEvent.press(screen.getByText('Pular tutorial'));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});

describe('shouldShowTour', () => {
  const state = { doneFor: null, replaying: false, complete: jest.fn(), replay: jest.fn() };

  it('shows once per account, and again when asked to replay', () => {
    expect(shouldShowTour(state, 'a')).toBe(true);
    expect(shouldShowTour({ ...state, doneFor: 'a' }, 'a')).toBe(false);
    expect(shouldShowTour({ ...state, doneFor: 'a' }, 'b')).toBe(true);
    expect(shouldShowTour({ ...state, doneFor: 'a', replaying: true }, 'a')).toBe(true);
  });
});
