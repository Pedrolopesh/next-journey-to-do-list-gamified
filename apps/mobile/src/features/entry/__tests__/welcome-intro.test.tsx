import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { emailStart } from '@/api/endpoints';
import { useEmailFlow } from '@/auth/email-flow-store';

import WelcomeScreen from '../../../app/(auth)/welcome';
import { useIntroStore } from '../intro-store';

jest.mock('@/api/endpoints', () => ({
  emailStart: jest.fn(),
  emailConfirm: jest.fn(),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

const mockInsets = { top: 0, bottom: 0, left: 0, right: 0 };
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => mockInsets,
}));

// The sign-in buttons and the music toggle have their own tests; here only their place matters
jest.mock('@/components/social-buttons', () => ({ SocialButtons: () => null }));
jest.mock('@/features/audio/music-toggle', () => ({ MusicToggle: () => null }));

beforeEach(() => {
  mockInsets.top = 0;
  useEmailFlow.getState().clear();
  useIntroStore.setState({ phase: 'waiting', ended: false });
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('welcome intro', () => {
  it('plays the video alone: no banner, button or text until it ends', async () => {
    await render(<WelcomeScreen />);
    await act(async () => {});
    expect(screen.getByTestId('entry-intro-still')).toBeTruthy();
    expect(screen.getByTestId('entry-intro-skip')).toBeTruthy();
    expect(screen.queryByTestId('welcome-ribbon')).toBeNull();
    expect(screen.queryByTestId('welcome-start')).toBeNull();
    expect(screen.queryByTestId('welcome-actions')).toBeNull();
  });

  it('a tap skips the video, keeps the still and offers only Começar', async () => {
    await render(<WelcomeScreen />);
    await act(async () => {});
    await fireEvent.press(screen.getByLabelText('Pular a introdução'));
    expect(useIntroStore.getState().ended).toBe(true);
    expect(screen.queryByTestId('entry-intro-skip')).toBeNull();
    expect(screen.getByTestId('entry-intro-still')).toBeTruthy();
    expect(screen.getByTestId('welcome-start').props.pointerEvents).toBe('auto');
    expect(screen.queryByTestId('welcome-actions')).toBeNull();
  });

  it('Começar opens the sign-in buttons at the bottom', async () => {
    useIntroStore.setState({ phase: 'ended', ended: true });
    await render(<WelcomeScreen />);
    await act(async () => {});
    await fireEvent.press(screen.getByText('Começar'));
    expect(screen.queryByTestId('welcome-start')).toBeNull();
    expect(screen.getByTestId('welcome-actions').props.pointerEvents).toBe('auto');
  });

  it('the sound icon sits below the status bar', async () => {
    mockInsets.top = 59;
    useIntroStore.setState({ phase: 'ended', ended: true });
    await render(<WelcomeScreen />);
    await act(async () => {});
    expect(screen.getByTestId('welcome-sound')).toHaveStyle({ top: 59 + 16 });
  });

  it('with reduce motion on there is no video: the still and Começar come at once', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await render(<WelcomeScreen />);
    await act(async () => {});
    expect(useIntroStore.getState().ended).toBe(true);
    expect(screen.queryByTestId('entry-intro-skip')).toBeNull();
    expect(screen.getByTestId('welcome-start').props.pointerEvents).toBe('auto');
  });

  it('the app music takes over 1.5 s before the 8 s video ends', async () => {
    jest.useFakeTimers();
    await render(<WelcomeScreen />);
    await act(async () => {});
    await act(async () => {
      useIntroStore.getState().start();
    });
    await act(async () => {
      jest.advanceTimersByTime(6400);
    });
    expect(useIntroStore.getState().phase).toBe('playing');
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    expect(useIntroStore.getState().phase).toBe('outro');
    jest.useRealTimers();
  });

  it('the buttons come anyway when the video never ends', async () => {
    jest.useFakeTimers();
    await render(<WelcomeScreen />);
    await act(async () => {});
    await act(async () => {
      jest.advanceTimersByTime(11000);
    });
    expect(useIntroStore.getState().ended).toBe(true);
    jest.useRealTimers();
  });

  it('the email and the code open in place: the banner stays and the panel swaps its content', async () => {
    jest.mocked(emailStart).mockResolvedValue(undefined as never);
    useIntroStore.setState({ phase: 'ended', ended: true });
    await render(<WelcomeScreen />);
    await act(async () => {});
    await fireEvent.press(screen.getByText('Começar'));
    await fireEvent.press(screen.getByText('Entrar com e-mail'));
    expect(screen.getByTestId('welcome-ribbon')).toBeTruthy();
    expect(screen.getByText('Seu e-mail')).toBeTruthy();
    expect(screen.queryByText('Entrar com e-mail')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
    await fireEvent.press(screen.getByText('Enviar código'));
    await act(async () => {});
    expect(emailStart).toHaveBeenCalledWith(expect.objectContaining({ email: 'ana@exemplo.com' }));
    expect(screen.getByText('Digite o código')).toBeTruthy();
    expect(screen.getByTestId('welcome-ribbon')).toBeTruthy();

    // Another email goes back one step with the address still filled in
    await fireEvent.press(screen.getByText('Usar outro e-mail'));
    expect(screen.getByLabelText('E-mail').props.value).toBe('ana@exemplo.com');
  });

  it('the back button of the panel returns to the sign-in options', async () => {
    useIntroStore.setState({ phase: 'ended', ended: true });
    await render(<WelcomeScreen />);
    await act(async () => {});
    await fireEvent.press(screen.getByText('Começar'));
    await fireEvent.press(screen.getByText('Entrar com e-mail'));
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByText('Entrar com e-mail')).toBeTruthy();
    expect(screen.queryByText('Seu e-mail')).toBeNull();
  });
});
