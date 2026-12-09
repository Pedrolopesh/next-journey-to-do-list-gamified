import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { StyleSheet, Text, View } from 'react-native';

import { ledge } from '@/theme';
import { colors } from '@/theme/colors';
import { radius, size, space } from '@/theme/layout';
import { fontSize } from '@/theme/scale';

const meta = { title: 'Foundations/Tokens' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Swatch({ name, value }: { name: string; value: string }) {
  return (
    <View style={styles.swatch}>
      <View style={[styles.chip, { backgroundColor: value }]} />
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export const Colors: Story = {
  render: () => (
    <View style={styles.stack}>
      {Object.entries(colors).map(([group, tokens]) => (
        <View key={group} style={styles.stack}>
          <Text style={styles.title}>{group}</Text>
          <View style={styles.row}>
            {Object.entries(tokens).map(([name, value]) => (
              <Swatch key={name} name={`${group}.${name}`} value={value} />
            ))}
          </View>
        </View>
      ))}
    </View>
  ),
};

export const Typography: Story = {
  render: () => (
    <View style={styles.stack}>
      {Object.entries(fontSize).map(([step, value]) => (
        <View key={step} style={styles.line}>
          <Text style={styles.value}>{`fontSize[${step}] = ${String(value)}`}</Text>
          <Text style={[styles.sample, { fontSize: value }]}>
            Cada tarefa é um passo da sua história
          </Text>
          <Text style={[styles.sample, styles.pixel, { fontSize: value }]}>Next Journey</Text>
        </View>
      ))}
    </View>
  ),
};

export const SpacingAndRadius: Story = {
  name: 'Spacing, radius and sizes',
  render: () => (
    <View style={styles.stack}>
      <Text style={styles.title}>space</Text>
      <View style={styles.row}>
        {Object.entries(space).map(([name, value]) => (
          <View key={name} style={styles.swatch}>
            <View
              style={{ width: value, height: value, backgroundColor: colors.brand.primaryLight }}
            />
            <Text style={styles.value}>{`${name}: ${String(value)}`}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.title}>radius</Text>
      <View style={styles.row}>
        {Object.entries(radius).map(([name, value]) => (
          <View key={name} style={styles.swatch}>
            <View style={[styles.box, { borderRadius: value }]} />
            <Text style={styles.value}>{`${name}: ${String(value)}`}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.title}>size</Text>
      <View style={styles.row}>
        {Object.entries(size).map(([name, value]) => (
          <Text key={name} style={styles.value}>{`${name}: ${String(value)}`}</Text>
        ))}
      </View>
    </View>
  ),
};

export const Ledge: Story = {
  name: 'Ledge (the pressed-key edge)',
  render: () => (
    <View style={styles.row}>
      {[false, true].map((sunk) => (
        <View key={String(sunk)} style={styles.swatch}>
          <View style={[styles.box, ledge(colors.brand.primary, sunk), styles.ledgeFace]} />
          <Text style={styles.value}>{sunk ? 'sunk (pressed / chosen)' : 'raised'}</Text>
        </View>
      ))}
    </View>
  ),
};

const styles = StyleSheet.create({
  stack: { gap: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  title: { color: colors.text.primary, fontSize: 18, fontWeight: '700' },
  swatch: { width: 150, gap: 6 },
  chip: { height: 56, borderRadius: 8, borderWidth: 1, borderColor: colors.border.strong },
  name: { color: colors.text.primary, fontSize: 13 },
  value: { color: colors.text.secondary, fontSize: 12 },
  line: { gap: 4 },
  sample: { color: colors.text.primary },
  pixel: { fontFamily: 'PixelifySans_700Bold', color: colors.brand.primaryLight },
  box: { width: 64, height: 64, backgroundColor: colors.bg.raised },
  ledgeFace: { backgroundColor: colors.brand.primary, borderColor: colors.brand.primary },
});
