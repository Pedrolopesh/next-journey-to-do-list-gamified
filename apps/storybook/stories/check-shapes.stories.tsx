import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { IconCheck } from '@tabler/icons-react-native';
import { type ReactNode, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { CheckBox } from '@/components/check-box';
import { colors, fontSize, ledge, mix, pixelText, radius, size, softGlow } from '@/theme';

/**
 * Candidate shapes for the item check. The round check of the app (first column) is the only
 * control that does not look like the quest buttons; the three options below borrow the ledge,
 * the corner radius and the pixel font of the rest of the layout. Stories only: the app is untouched.
 */

type ShapeProps = { checked: boolean; loading?: boolean; onPress: () => void };

const SIZE = size.touchTarget;

/** Option 1: square key. Same corner and ledge as a quest button; it sinks when checked. */
function KeyCheck({ checked, loading = false, onPress }: ShapeProps) {
  const face = checked ? colors.status.success : colors.bg.raised;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, busy: loading }}
      accessibilityLabel="Beber água"
      onPress={onPress}
      style={({ pressed }) => [
        shape.base,
        { backgroundColor: face, borderRadius: radius.button },
        ledge(face, checked || pressed),
        { borderColor: checked ? mix(face, '#ffffff', 0.25) : colors.border.strong },
        checked && softGlow(colors.status.success, { strength: 0.5 }),
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text.onPrimary} />
      ) : checked ? (
        <IconCheck size={24} color={colors.text.onPrimary} strokeWidth={3.5} />
      ) : null}
    </Pressable>
  );
}

/** The check mark drawn with blocks, like the pixel art icons of the app. */
const PIXEL_CHECK: [number, number][] = [
  [0, 3],
  [1, 4],
  [2, 5],
  [3, 4],
  [4, 3],
  [5, 2],
  [6, 1],
  [7, 0],
];

/** Option 2: blocky square with a pixel check mark, hard corners and a stepped border. */
function PixelCheck({ checked, loading = false, onPress }: ShapeProps) {
  const unit = 3;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, busy: loading }}
      accessibilityLabel="Beber água"
      onPress={onPress}
      style={({ pressed }) => [
        shape.base,
        pixel.box,
        {
          backgroundColor: checked ? colors.status.success : colors.bg.sunken,
          borderColor: checked ? mix(colors.status.success, '#ffffff', 0.35) : colors.border.strong,
          transform: [{ translateY: pressed ? 2 : 0 }],
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text.onPrimary} />
      ) : checked ? (
        <View style={{ width: 8 * unit, height: 6 * unit }}>
          {PIXEL_CHECK.map(([x, y]) => (
            <View
              key={`${x}-${y}`}
              style={{
                position: 'absolute',
                left: x * unit,
                top: y * unit,
                width: unit,
                height: unit * 2,
                backgroundColor: colors.text.onPrimary,
              }}
            />
          ))}
        </View>
      ) : null}
      <View pointerEvents="none" style={[pixel.corner, pixel.cornerTop]} />
      <View pointerEvents="none" style={[pixel.corner, pixel.cornerBottom]} />
    </Pressable>
  );
}

/** Option 3: small labelled key ("Fazer" / "Feito"), the same pill-with-ledge of the quest buttons. */
function LabelCheck({ checked, loading = false, onPress }: ShapeProps) {
  const face = checked ? colors.status.success : colors.brand.primary;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, busy: loading }}
      accessibilityLabel="Beber água"
      onPress={onPress}
      style={({ pressed }) => [
        label.base,
        { backgroundColor: face, borderColor: mix(face, '#ffffff', 0.2) },
        ledge(face, checked || pressed),
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text.onPrimary} />
      ) : (
        <>
          {checked ? <IconCheck size={14} color={colors.text.onPrimary} strokeWidth={3.5} /> : null}
          <Text style={label.text}>{pixelText(checked ? 'Feito' : 'Fazer')}</Text>
        </>
      )}
    </Pressable>
  );
}

type Variant = (props: ShapeProps) => ReactNode;

const VARIANTS: { name: string; note: string; Shape: Variant }[] = [
  {
    name: 'Atual (círculo)',
    note: 'Check redondo de hoje',
    Shape: ({ checked, loading, onPress }) => (
      <CheckBox checked={checked} loading={loading ?? false} label="Beber água" onPress={onPress} />
    ),
  },
  { name: 'Opção 1 · Tecla quadrada', note: 'Canto e borda de baixo dos botões', Shape: KeyCheck },
  {
    name: 'Opção 2 · Bloco pixel',
    note: 'Cantos duros e marca desenhada em blocos',
    Shape: PixelCheck,
  },
  {
    name: 'Opção 3 · Tecla com texto',
    note: 'Fazer / Feito, igual aos botões de ação',
    Shape: LabelCheck,
  },
];

function Row({ Shape, title, done }: { Shape: Variant; title: string; done: boolean }) {
  const [checked, setChecked] = useState(done);
  return (
    <View style={row.row}>
      <Shape
        checked={checked}
        onPress={() => {
          setChecked((value) => !value);
        }}
      />
      <Text style={[row.title, checked && row.titleDone]} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

const meta = { title: 'Experiments/Check shapes' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Each shape unchecked, checked and loading, side by side. Tap to toggle. */
export const Compare: Story = {
  render: () => (
    <View style={{ gap: 24 }}>
      {VARIANTS.map(({ name, note, Shape }) => (
        <View key={name} style={{ gap: 8 }}>
          <Text style={row.heading}>{name}</Text>
          <Text style={row.note}>{note}</Text>
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            <Shape checked={false} onPress={() => undefined} />
            <Shape checked onPress={() => undefined} />
            <Shape checked={false} loading onPress={() => undefined} />
          </View>
        </View>
      ))}
    </View>
  ),
};

/** The same shapes inside list rows, as in Diários and Tarefas. */
export const InAList: Story = {
  name: 'In a list',
  render: () => (
    <View style={{ gap: 28, maxWidth: 420 }}>
      {VARIANTS.map(({ name, Shape }) => (
        <View key={name} style={{ gap: 8 }}>
          <Text style={row.heading}>{name}</Text>
          <Row Shape={Shape} title="Beber água" done={false} />
          <Row Shape={Shape} title="Estudar inglês por 20 minutos" done />
          <Row Shape={Shape} title="Enviar o relatório" done={false} />
        </View>
      ))}
    </View>
  ),
};

const shape = StyleSheet.create({
  base: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
});
const pixel = StyleSheet.create({
  box: { borderRadius: 2, borderWidth: 3 },
  corner: { position: 'absolute', width: 3, height: 3, backgroundColor: colors.bg.base },
  cornerTop: { top: -3, left: -3 },
  cornerBottom: { bottom: -3, right: -3 },
});
const label = StyleSheet.create({
  base: {
    width: 84,
    height: 36,
    borderRadius: radius.button,
    borderWidth: 2,
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: colors.text.onPrimary,
    fontFamily: 'PixelifySans_500Medium',
    fontSize: fontSize[14],
  },
});
const row = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: radius.card,
    backgroundColor: colors.bg.surface,
  },
  title: { flex: 1, color: colors.text.primary, fontSize: fontSize[16] },
  titleDone: { color: colors.text.muted, textDecorationLine: 'line-through' },
  heading: { color: colors.text.primary, fontSize: fontSize[16], fontWeight: '700' },
  note: { color: colors.text.muted, fontSize: fontSize[14] },
});
