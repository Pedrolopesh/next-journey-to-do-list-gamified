import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { IconPlus, IconSearch } from '@tabler/icons-react-native';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { QuestButton } from '@/components/desktop/quest-button';
import { colors } from '@/theme';

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { label: 'Escolher esta história', onPress: () => undefined },
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary', 'ghost', 'danger', 'google'] },
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <View style={{ maxWidth: 360 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Ghost: Story = { args: { variant: 'ghost' } };
export const Danger: Story = { args: { variant: 'danger', label: 'Excluir conta' } };
export const Loading: Story = { args: { loading: true } };
export const Disabled: Story = { args: { disabled: true } };

export const QuestButtons: StoryObj = {
  name: 'Quest button (wide layout)',
  render: () => (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
      <QuestButton label="Quadro" link onPress={() => undefined} />
      <QuestButton label="Histórico" link selected onPress={() => undefined} />
      <QuestButton
        primary
        label="Novo item"
        icon={<IconPlus size={16} color={colors.text.onPrimary} strokeWidth={2.5} />}
        onPress={() => undefined}
      />
      <QuestButton
        accessibilityLabel="Buscar"
        icon={<IconSearch size={18} color={colors.text.primary} strokeWidth={2} />}
        onPress={() => undefined}
      />
    </View>
  ),
};
