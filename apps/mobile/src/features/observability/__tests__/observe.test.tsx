import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

const loadObserve = (opts: { expoGo: boolean; variant: string }) => {
  jest.resetModules();
  jest.doMock('@/features/auth/social-id-token', () => ({ isExpoGo: opts.expoGo }));
  jest.doMock('expo-constants', () => ({
    __esModule: true,
    default: { expoConfig: { extra: { appVariant: opts.variant } } },
  }));
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded after the mocks are set
  return require('../observe') as typeof import('../observe');
};

describe('observe wrapper', () => {
  it('is a no-op in Expo Go and still renders the app', async () => {
    const { ObservedRoot, configureObserve, useInteractiveMarker } = loadObserve({
      expoGo: true,
      variant: 'production',
    });
    expect(() => configureObserve()).not.toThrow();
    const Probe = () => <Text>{useInteractiveMarker().markInteractive ? 'on' : 'off'}</Text>;
    const view = await render(
      <ObservedRoot fallback={<Text>crash</Text>}>
        <Probe />
      </ObservedRoot>,
    );
    expect(view.getByText('off')).toBeTruthy();
  });

  it('stays off in development builds', async () => {
    const { useInteractiveMarker } = loadObserve({ expoGo: false, variant: 'development' });
    const Probe = () => <Text>{useInteractiveMarker().markInteractive ? 'on' : 'off'}</Text>;
    const view = await render(<Probe />);
    expect(view.getByText('off')).toBeTruthy();
  });

  it('turns on in a production build', async () => {
    const { useInteractiveMarker } = loadObserve({ expoGo: false, variant: 'production' });
    const Probe = () => <Text>{useInteractiveMarker().markInteractive ? 'on' : 'off'}</Text>;
    const view = await render(<Probe />);
    expect(view.getByText('on')).toBeTruthy();
  });
});
