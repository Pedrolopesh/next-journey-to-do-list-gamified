import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TOUR_STEPS, type TourStep } from '@/features/tour/tour-steps';
import { shouldShowTour } from '@/features/tour/tour-store';
import { setTourTarget } from '@/features/tour/tour-targets';
import ptBR from '@/i18n/pt-BR.json';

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

const step = (extra: Pick<TourStep, 'key'> & Partial<TourStep>): TourStep => ({
  art: 'story',
  route: '/',
  ...extra,
});

const STEPS: TourStep[] = [
  step({ key: 'exp' }),
  step({ key: 'menu', tabs: [1, 2, 3] }),
  step({ key: 'hq' }),
];

// The hints are decoration: they sit outside the card, which is the only accessible part
const hints = () => screen.queryAllByTestId('tour-tap-hint', { includeHiddenElements: true });

describe('GuidedTour', () => {
  afterEach(() => {
    setTourTarget('exp', null);
    jest.useRealTimers();
  });

  it('moves with the Next button and finishes on the last step', async () => {
    const onFinish = jest.fn();
    await inProvider(<GuidedTour steps={STEPS} onOpen={jest.fn()} onFinish={onFinish} />);
    expect(screen.getByText('1 de 3')).toBeTruthy();

    await fireEvent.press(screen.getByText('Próximo'));
    expect(screen.getByText('Seu dia a dia')).toBeTruthy();
    await fireEvent.press(screen.getByText('Próximo'));
    expect(onFinish).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText('Começar a jornada'));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('shows that each lit tab can be touched, without asking for the touch', async () => {
    await inProvider(<GuidedTour steps={STEPS} onOpen={jest.fn()} onFinish={jest.fn()} />);
    expect(hints()).toHaveLength(0);
    await fireEvent.press(screen.getByText('Próximo'));
    expect(hints()).toHaveLength(3);
    // The hand is enough: no sentence over it
    expect(screen.queryByText(/é só tocar aqui/)).toBeNull();
    expect(screen.getByText('Próximo')).toBeTruthy();
  });

  it('goes back one step at a time, and not before the first', async () => {
    const onOpen = jest.fn();
    await inProvider(<GuidedTour steps={STEPS} onOpen={onOpen} onFinish={jest.fn()} />);
    expect(screen.queryByText('Voltar')).toBeNull();

    await fireEvent.press(screen.getByText('Próximo'));
    await fireEvent.press(screen.getByText('Próximo'));
    expect(screen.getByText('3 de 3')).toBeTruthy();
    await fireEvent.press(screen.getByText('Voltar'));
    expect(screen.getByText('2 de 3')).toBeTruthy();
    expect(onOpen).toHaveBeenLastCalledWith(STEPS[1]);
    await fireEvent.press(screen.getByText('Voltar'));
    expect(screen.getByText('1 de 3')).toBeTruthy();
    expect(screen.queryByText('Voltar')).toBeNull();
  });

  it('tells the app which step opened, so it can go to its tab', async () => {
    const onOpen = jest.fn();
    await inProvider(<GuidedTour steps={STEPS} onOpen={onOpen} onFinish={jest.fn()} />);
    expect(onOpen).toHaveBeenLastCalledWith(STEPS[0]);
    await fireEvent.press(screen.getByText('Próximo'));
    expect(onOpen).toHaveBeenLastCalledWith(STEPS[1]);
  });

  it('lights an element that a screen registered', async () => {
    jest.useFakeTimers();
    setTourTarget('exp', {
      measureInWindow: (callback) => {
        callback(20, 300, 160, 70);
      },
    });
    const steps = [step({ key: 'exp', target: 'exp' })];
    await inProvider(<GuidedTour steps={steps} onOpen={jest.fn()} onFinish={jest.fn()} />);
    await act(() => {
      jest.advanceTimersByTime(200);
    });
    expect(hints()).toHaveLength(1);
  });

  it('can be skipped, and offers to create the first task only at the end', async () => {
    const onFinish = jest.fn();
    const onCreateFirst = jest.fn();
    await inProvider(
      <GuidedTour
        steps={STEPS}
        onOpen={jest.fn()}
        onFinish={onFinish}
        onCreateFirst={onCreateFirst}
      />,
    );
    expect(screen.queryByText('Criar minha primeira tarefa')).toBeNull();
    await fireEvent.press(screen.getByText('Próximo'));
    await fireEvent.press(screen.getByText('Pular tutorial'));
    expect(onFinish).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Próximo'));
    expect(screen.queryByText('Pular tutorial')).toBeNull();
    await fireEvent.press(screen.getByText('Criar minha primeira tarefa'));
    expect(onCreateFirst).toHaveBeenCalledTimes(1);
  });
});

describe('TOUR_STEPS', () => {
  it('has six steps, each with its texts and something to light', () => {
    const texts: Record<string, unknown> = ptBR.tour;
    expect(TOUR_STEPS).toHaveLength(6);
    for (const entry of TOUR_STEPS) {
      expect(texts[entry.key]).toBeTruthy();
      expect(entry.target ?? entry.tabs).toBeDefined();
    }
  });

  it('shows the Home steps first, so the tour does not come back to it at the end', () => {
    const routes = TOUR_STEPS.map((entry) => entry.route);
    const lastHome = routes.lastIndexOf('/');
    expect(routes.slice(0, lastHome + 1).every((route) => route === '/')).toBe(true);
    expect(TOUR_STEPS.map((entry) => entry.key).slice(0, 2)).toEqual(['exp', 'hq']);
    expect(routes.at(-1)).toBe('/profile');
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
