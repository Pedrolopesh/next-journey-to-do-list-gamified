import type { PersonalToken } from '@nextjourney/contracts';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createPersonalToken, revokePersonalToken } from '@/api/endpoints';
import { usePersonalTokens } from '@/api/queries';
import { useToastStore } from '@/features/feedback/toast-store';
import { createTestQueryClient } from '@/test-support/query-client';

import TokensScreen from '../../app/settings/tokens';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), replace: jest.fn() }) }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
jest.mock('@/api/endpoints', () => ({
  createPersonalToken: jest.fn(),
  revokePersonalToken: jest.fn(),
}));
jest.mock('@/api/queries', () => ({
  usePersonalTokens: jest.fn(),
  queryKeys: { personalTokens: ['personal-tokens'] },
}));

// scan-allow: fake token shape used only by this test
const TOKEN_VALUE = `nj_pat_5f0f4d4e-6b43-4f5e-9f55-0d1c1b8a8b11.${'A'.repeat(43)}`;

const stored = (over: Partial<PersonalToken>): PersonalToken => ({
  id: '5f0f4d4e-6b43-4f5e-9f55-0d1c1b8a8b11',
  name: 'Meu script',
  prefix: 'nj_pat_5f0f4d4e',
  scopes: ['items:read'],
  createdAt: '2026-12-20T10:00:00.000Z',
  expiresAt: '2027-03-20T10:00:00.000Z',
  lastUsedAt: null,
  ...over,
});

const loaded = (tokens: PersonalToken[]) => ({
  data: tokens,
  isError: false,
  isLoading: false,
  refetch: jest.fn(),
});

const renderScreen = () =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 800 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={createTestQueryClient()}>
        <TokensScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );

describe('TokensScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useToastStore.setState({ current: null });
  });

  it('lists the tokens without any secret and shows when each was last used', async () => {
    (usePersonalTokens as jest.Mock).mockReturnValue(
      loaded([
        stored({}),
        stored({ id: 'b', name: 'Outro', lastUsedAt: '2026-12-25T10:00:00.000Z' }),
      ]),
    );
    await renderScreen();
    expect(screen.getByText('Meu script')).toBeTruthy();
    expect(screen.getByText('Nunca usado')).toBeTruthy();
    expect(screen.getAllByText(/Último uso:/)).toHaveLength(1);
  });

  it('keeps the create button disabled until there is a name and one permission', async () => {
    (usePersonalTokens as jest.Mock).mockReturnValue(loaded([]));
    await renderScreen();
    await fireEvent.press(screen.getByLabelText('Criar token'));
    expect(createPersonalToken).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Nome'), 'CI');
    await fireEvent.press(screen.getByLabelText('Ler tarefas'));
    await fireEvent.press(screen.getByLabelText('Criar token'));
    await waitFor(() => {
      expect(createPersonalToken).toHaveBeenCalled();
    });
  });

  it('creates a token, shows the value once with a warning and copies it', async () => {
    (usePersonalTokens as jest.Mock).mockReturnValue(loaded([]));
    (createPersonalToken as jest.Mock).mockResolvedValue({
      token: TOKEN_VALUE,
      personalToken: stored({ name: 'CI' }),
    });
    (Clipboard.setStringAsync as jest.Mock).mockResolvedValue(true);
    await renderScreen();
    await fireEvent.changeText(screen.getByLabelText('Nome'), '  CI  ');
    await fireEvent.press(screen.getByLabelText('Ler tarefas'));
    await fireEvent.press(screen.getByLabelText('Ler progresso, conquistas e histórias'));
    await fireEvent.press(screen.getByLabelText('Criar token'));

    expect(await screen.findByText(TOKEN_VALUE)).toBeTruthy();
    expect(screen.getByText(/não aparece de novo/)).toBeTruthy();
    expect(createPersonalToken).toHaveBeenCalledWith({
      name: 'CI',
      scopes: ['items:read', 'progress:read'],
      expiresInDays: 90,
    });

    await fireEvent.press(screen.getByLabelText('Copiar token'));
    await waitFor(() => {
      expect(Clipboard.setStringAsync).toHaveBeenCalledWith(TOKEN_VALUE);
    });
    expect(useToastStore.getState().current?.message).toBe('Token copiado.');

    // While the value is on screen the form is hidden, so a second token cannot replace it unseen
    expect(screen.queryByLabelText('Criar token')).toBeNull();

    // Confirming that it was saved removes the value from the screen
    await fireEvent.press(screen.getByLabelText('Já guardei o token'));
    expect(screen.queryByText(TOKEN_VALUE)).toBeNull();
    expect(screen.getByLabelText('Criar token')).toBeTruthy();
  });

  it('explains the limit when the account already has ten tokens', async () => {
    (usePersonalTokens as jest.Mock).mockReturnValue(loaded([]));
    (createPersonalToken as jest.Mock).mockRejectedValue({
      isAxiosError: true,
      response: { status: 409, data: { code: 'TOKEN_LIMIT_REACHED', message: 'x' } },
    });
    await renderScreen();
    await fireEvent.changeText(screen.getByLabelText('Nome'), 'CI');
    await fireEvent.press(screen.getByLabelText('Ler tarefas'));
    await fireEvent.press(screen.getByLabelText('Criar token'));
    await waitFor(() => {
      expect(useToastStore.getState().current?.message).toMatch(/10 tokens ativos/);
    });
    expect(screen.queryByText(/Token "CI" criado/)).toBeNull();
  });

  it('revokes a token and confirms with a toast', async () => {
    (usePersonalTokens as jest.Mock).mockReturnValue(loaded([stored({ id: 'b' })]));
    (revokePersonalToken as jest.Mock).mockResolvedValue(undefined);
    await renderScreen();
    await fireEvent.press(screen.getByLabelText('Revogar'));
    // The first tap only asks for confirmation
    expect(revokePersonalToken).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('Toque de novo para revogar'));
    await waitFor(() => {
      expect(useToastStore.getState().current?.message).toBe('Token revogado.');
    });
    expect(revokePersonalToken).toHaveBeenCalledWith('b');
  });

  it('a load failure shows the warning and allows a retry', async () => {
    const refetch = jest.fn();
    (usePersonalTokens as jest.Mock).mockReturnValue({
      data: undefined,
      isError: true,
      isLoading: false,
      refetch,
    });
    await renderScreen();
    expect(screen.getByText(/Não foi possível carregar os tokens/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Tentar de novo'));
    expect(refetch).toHaveBeenCalled();
  });
});
