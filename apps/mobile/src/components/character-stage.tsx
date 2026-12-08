import type { CharacterLayers, TimeOfDay } from '@nextjourney/contracts';
import {
  IconMoon,
  IconRotate,
  IconRotateClockwise,
  IconSun,
  IconSunrise,
} from '@tabler/icons-react-native';
import { type ComponentType, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CharacterPreview, useDefaultPreviewTime } from '@/components/character-preview';
import { useArtPanel } from '@/features/desktop/entry-column';
import { DAY_MOMENTS, type Direction, turn } from '@/features/qg/options';
import { colors, fontSize, ledge, radius, size, space } from '@/theme';

const MOMENT_ICONS: Record<
  (typeof DAY_MOMENTS)[number],
  ComponentType<{ size?: number; color?: string }>
> = { morning: IconSunrise, afternoon: IconSun, night: IconMoon };

type Props = {
  layers: CharacterLayers;
};

/**
 * The character preview with the two ways of looking at it: the moment of the day (morning,
 * afternoon or night) and a turn to see every side. What is chosen here is only for looking: it is not
 * saved and does not change the QG.
 */
export function CharacterStage({ layers }: Props) {
  const { t } = useTranslation();
  const defaultTime = useDefaultPreviewTime();
  const [chosen, setChosen] = useState<TimeOfDay | null>(null);
  const [direction, setDirection] = useState<Direction>('down');
  const time = chosen ?? defaultTime;
  const panel = useArtPanel();

  return (
    <View style={panel ? { height: panel.height } : undefined}>
      <CharacterPreview layers={layers} time={time} direction={direction} />
      <View style={[styles.bar, panel && styles.barOverArt]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('character.rotateLeft')}
          onPress={() => {
            setDirection(turn(direction, -1));
          }}
          style={styles.rotate}
        >
          <IconRotate size={size.iconSize} color={colors.text.primary} />
        </Pressable>
        <View style={styles.moments}>
          {DAY_MOMENTS.map((moment) => {
            const selected = moment === time;
            const Icon = MOMENT_ICONS[moment];
            const label = t(`qg.times.${moment}`);
            return (
              <Pressable
                key={moment}
                accessibilityRole="button"
                accessibilityLabel={`${t('character.timeOfDay')}: ${label}`}
                accessibilityState={{ selected }}
                onPress={() => {
                  setChosen(moment);
                }}
                style={({ pressed }) => [
                  styles.moment,
                  ledge(
                    selected ? colors.brand.primary : colors.border.strong,
                    selected || pressed,
                  ),
                  selected && styles.momentSelected,
                ]}
              >
                <Icon size={16} color={selected ? colors.text.onPrimary : colors.text.secondary} />
                <Text style={[styles.momentText, selected && styles.momentTextSelected]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('character.rotateRight')}
          onPress={() => {
            setDirection(turn(direction, 1));
          }}
          style={styles.rotate}
        >
          <IconRotateClockwise size={size.iconSize} color={colors.text.primary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
    paddingHorizontal: space[8],
    paddingVertical: space[8],
    backgroundColor: colors.bg.base,
  },
  barOverArt: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  rotate: {
    width: size.touchTarget,
    height: size.touchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.surface,
  },
  moments: { flexDirection: 'row', gap: space[4] },
  moment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    minHeight: size.touchTarget,
    paddingHorizontal: space[12],
    borderRadius: radius.sm,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.surface,
  },
  momentSelected: { backgroundColor: colors.brand.primary, borderColor: colors.brand.primary },
  momentText: {
    color: colors.text.secondary,
    fontSize: fontSize[15],
    fontFamily: 'PixelifySans_500Medium',
  },
  momentTextSelected: { color: colors.text.onPrimary },
});
