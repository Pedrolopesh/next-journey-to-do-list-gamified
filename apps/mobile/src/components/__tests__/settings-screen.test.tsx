import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import SettingsScreen from '@/app/settings';
import { useTourStore } from '@/features/tour/tour-store';

const mockRouter = { push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() };

jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({}) }));
jest.mock('@/api/endpoints', () => ({
  patchMe: jest.fn(),
  sendAppEvent: jest.fn(),
  fetchDataExport: jest.fn(),
}));
jest.mock('@/api/queries', () => ({ useMe: () => ({ data: undefined }) }));
jest.mock('@/features/settings/reminder', () => ({ syncDailyReminder: jest.fn() }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

describe('SettingsScreen', () => {
  it('goes back to the Home and asks for the tutorial again', async () => {
    useTourStore.setState({ replaying: false });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <SettingsScreen />
      </SafeAreaProvider>,
    );
    await fireEvent.press(screen.getByText('Ver o tutorial'));
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/');
    expect(useTourStore.getState().replaying).toBe(true);
  });
});
