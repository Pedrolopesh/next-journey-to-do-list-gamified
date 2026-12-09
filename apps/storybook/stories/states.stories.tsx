import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { IconTrophy } from '@tabler/icons-react-native';
import { View } from 'react-native';

import {
  EmptyState,
  ErrorState,
  SkeletonBlock,
  SkeletonGrid,
  SkeletonList,
} from '@/components/states';

const meta = { title: 'Components/Loading, empty and error states' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const SkeletonRows: Story = {
  name: 'Skeleton list',
  render: () => <SkeletonList rows={4} />,
};
export const SkeletonTiles: Story = { name: 'Skeleton grid', render: () => <SkeletonGrid /> };
export const SkeletonArea: Story = {
  name: 'Skeleton block',
  render: () => <SkeletonBlock style={{ height: 160, width: '100%' }} />,
};
export const Empty: Story = {
  render: () => (
    <EmptyState title="Nada por aqui ainda" hint="Crie o seu primeiro item." icon={IconTrophy} />
  ),
};
export const Error: Story = {
  render: () => (
    <View style={{ maxWidth: 420 }}>
      <ErrorState
        message="Não foi possível carregar."
        retryLabel="Tentar de novo"
        onRetry={() => undefined}
      />
    </View>
  ),
};
