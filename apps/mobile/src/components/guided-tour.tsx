import {
  type Icon,
  IconBook2,
  IconChecklist,
  IconHome,
  IconSquareCheck,
  IconTrophy,
} from '@tabler/icons-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { colors, fontSize, radius, space } from '@/theme';

const STEPS: { key: string; icon: Icon }[] = [
  { key: 'home', icon: IconHome },
  { key: 'create', icon: IconChecklist },
  { key: 'check', icon: IconSquareCheck },
  { key: 'story', icon: IconBook2 },
  { key: 'achievements', icon: IconTrophy },
];

type Props = { visible: boolean; onFinish: () => void };

/**
 * Short guided tour of the app, shown once after the intro and the character: where the day is, how
 * to create and check items, what the EXP bar unlocks and where the achievements are. Skippable at
 * any step; Settings can show it again.
 */
export function GuidedTour({ visible, onFinish }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const step = STEPS[index] ?? STEPS[0];
  if (!step) return null;
  const last = index === STEPS.length - 1;
  const StepIcon = step.icon;

  const finish = (): void => {
    setIndex(0);
    onFinish();
  };

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={finish}>
      <View style={styles.root}>
        <View
          style={[styles.card, { marginBottom: insets.bottom + space[16] }]}
          accessibilityViewIsModal
        >
          <View style={styles.header}>
            <StepIcon size={22} color={colors.brand.primaryLight} strokeWidth={2} />
            <Text style={styles.counter}>
              {t('tour.counter', { current: index + 1, total: STEPS.length })}
            </Text>
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {t(`tour.${step.key}.title`)}
          </Text>
          <Text style={styles.text}>{t(`tour.${step.key}.text`)}</Text>
          <View style={styles.dots} accessibilityElementsHidden>
            {STEPS.map((entry, position) => (
              <View key={entry.key} style={[styles.dot, position === index && styles.dotOn]} />
            ))}
          </View>
          <Button
            label={last ? t('tour.start') : t('tour.next')}
            onPress={() => {
              if (last) finish();
              else setIndex(index + 1);
            }}
          />
          {last ? null : <Button label={t('tour.skip')} variant="ghost" onPress={finish} />}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: space.screenMargin,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  card: {
    gap: space[12],
    backgroundColor: colors.bg.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border.strong,
    padding: space[16],
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  counter: { color: colors.text.muted, fontSize: fontSize[12], fontWeight: '600' },
  title: { color: colors.text.primary, fontSize: fontSize[18], fontWeight: '700' },
  text: { color: colors.text.secondary, fontSize: fontSize[14], lineHeight: 21 },
  dots: { flexDirection: 'row', gap: space[4] },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.border.strong },
  dotOn: { backgroundColor: colors.brand.primaryLight },
});
