import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CategoryChip } from '@/components/category-chip';
import { IndicatorCard } from '@/components/desktop/indicator-card';
import { PixelArt } from '@/components/pixel-art';
import { PIXEL_ART } from '@/components/pixel-art-data';
import { StoryCards } from '@/components/story-cards';
import { colors } from '@/theme';

const meta = { title: 'Components/Gamified' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Indicators: Story = {
  render: () => (
    <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
      <IndicatorCard art="dailies" value={12} label="Diários pendentes" />
      <IndicatorCard art="streak" value={4} label="Maior sequência" />
      <IndicatorCard art="coin" gold gain={5} value={320} label="Moedas" />
    </View>
  ),
};

export const Categories: Story = {
  render: () => (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <CategoryChip name="Trabalho" color="#7c3aed" />
      <CategoryChip name="Saúde" color="#10b981" />
      <CategoryChip name="Estudo" color="#3b82f6" />
    </View>
  ),
};

export const PixelArtIcons: Story = {
  name: 'Pixel art icons',
  render: () => (
    <View style={styles.grid}>
      {(Object.keys(PIXEL_ART) as (keyof typeof PIXEL_ART)[]).map((name) => (
        <View key={name} style={styles.icon}>
          <PixelArt name={name} size={48} />
          <Text style={styles.label}>{name}</Text>
        </View>
      ))}
    </View>
  ),
};

const STORIES = [
  ['beach', 'Praia', '#38bdf8'],
  ['rooftop', 'Cidade', '#818cf8'],
  ['zombie', 'Apocalipse zumbi', '#a3e635'],
  ['castle', 'Castelo', '#ef4444'],
  ['paradise', 'Floresta', '#22c55e'],
  ['hell', 'Inferno', '#f97316'],
] as const;

export const StoryGrid: Story = {
  name: 'Story cards (grid)',
  render: () => {
    const [selected, setSelected] = useState<string | null>('beach');
    return (
      <StoryCards
        stories={STORIES.map(([slug, name, themeColor]) => ({
          slug,
          name,
          themeColor,
          description: 'Descrição curta da história.',
        }))}
        selected={selected}
        onSelect={setSelected}
        onInfo={() => undefined}
        grid
      />
    );
  },
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  icon: { width: 96, alignItems: 'center', gap: 6 },
  label: { color: colors.text.secondary, fontSize: 12 },
});
