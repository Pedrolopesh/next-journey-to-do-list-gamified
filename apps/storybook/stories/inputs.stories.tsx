import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { View } from 'react-native';

import { CheckBox } from '@/components/check-box';
import { CodeInput } from '@/components/code-input';
import { QuestInput } from '@/components/desktop/quest-input';
import { DifficultySelector } from '@/components/difficulty-selector';
import { Pills } from '@/components/pills';

const meta = {
  title: 'Components/Inputs',
  decorators: [
    (Story) => (
      <View style={{ maxWidth: 420, gap: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Field: Story = {
  render: () => <QuestInput placeholder="Novo diário" accessibilityLabel="Novo diário" />,
};

export const SingleChoice: Story = {
  name: 'Pills (single choice)',
  render: () => {
    const [value, setValue] = useState<string | null>('work');
    return (
      <Pills
        label="Categoria"
        value={value}
        onChange={setValue}
        options={[
          { value: 'work', label: 'Trabalho', color: '#7c3aed' },
          { value: 'health', label: 'Saúde', color: '#10b981' },
          { value: 'study', label: 'Estudo', color: '#3b82f6' },
        ]}
      />
    );
  },
};

export const Difficulty: Story = {
  render: () => {
    const [value, setValue] = useState<'easy' | 'medium' | 'hard'>('medium');
    return <DifficultySelector value={value} onChange={setValue} />;
  },
};

export const Check: Story = {
  render: () => {
    const [checked, setChecked] = useState(false);
    return (
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <CheckBox label="Marcar tarefa" checked={checked} onPress={() => setChecked(!checked)} />
        <CheckBox label="Feito" checked onPress={() => undefined} />
        <CheckBox label="Carregando" checked={false} loading onPress={() => undefined} />
      </View>
    );
  },
};

export const SixDigitCode: Story = {
  name: 'Code input',
  render: () => {
    const [value, setValue] = useState('');
    return <CodeInput value={value} onChange={setValue} length={6} autoFocus={false} />;
  },
};
