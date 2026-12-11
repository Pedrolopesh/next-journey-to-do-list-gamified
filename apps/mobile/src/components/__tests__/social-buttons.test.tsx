import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { useToastStore } from '@/features/feedback/toast-store';

import { SocialButtons } from '../social-buttons';

const mockSocial = {
  googleEnabled: false,
  isExpoGo: false,
  isAppleAvailable: jest.fn(() => Promise.resolve(false)),
  configureGoogle: jest.fn(),
  getGoogleIdToken: jest.fn(),
  getAppleIdToken: jest.fn(),
};
jest.mock('@/features/auth/social-id-token', () => ({
  get googleEnabled() {
    return mockSocial.googleEnabled;
  },
  get isExpoGo() {
    return mockSocial.isExpoGo;
  },
  isAppleAvailable: () => mockSocial.isAppleAvailable(),
  configureGoogle: () => {
    mockSocial.configureGoogle();
  },
  getGoogleIdToken: () => mockSocial.getGoogleIdToken(),
  getAppleIdToken: () => mockSocial.getAppleIdToken(),
}));
jest.mock('@/api/endpoints', () => ({ socialLogin: jest.fn() }));

beforeEach(() => {
  useToastStore.setState({ current: null });
  mockSocial.googleEnabled = false;
  mockSocial.isExpoGo = false;
  mockSocial.getAppleIdToken.mockReset();
  mockSocial.getGoogleIdToken.mockReset();
});

describe('SocialButtons', () => {
  it('shows nothing when neither provider is available in a real build', async () => {
    await render(<SocialButtons />);
    await act(async () => {});
    expect(screen.queryByText('Continuar com Apple')).toBeNull();
    expect(screen.queryByText('Começar com o Google')).toBeNull();
  });

  it('in Expo Go both buttons show for the look and explain themselves when pressed', async () => {
    mockSocial.isExpoGo = true;
    await render(<SocialButtons />);
    await act(async () => {});
    expect(screen.getByText('Começar com o Google')).toBeTruthy();
    await fireEvent.press(screen.getByText('Continuar com Apple'));
    expect(mockSocial.getAppleIdToken).not.toHaveBeenCalled();
    expect(useToastStore.getState().current?.message).toContain('só funciona no app instalado');
    // The Google press explains itself too (the previous toast is cleared first)
    useToastStore.setState({ current: null });
    await fireEvent.press(screen.getByText('Começar com o Google'));
    expect(mockSocial.getGoogleIdToken).not.toHaveBeenCalled();
    expect(useToastStore.getState().current?.message).toContain('só funciona no app instalado');
  });
});
