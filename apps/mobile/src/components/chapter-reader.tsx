import { IconArrowRight, IconBook2 } from '@tabler/icons-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { colors, fontSize, radius, space } from '@/theme';

type Props = {
  storyName: string;
  number: number;
  title: string;
  text: string;
  /** Closing line that leads to the next chapter (stories without a final script have none). */
  hook: string | null;
  /** The next chapter is already unlocked, so it can be opened from here. */
  hasNext: boolean;
  /** Color of the story, for the number and the hook. */
  accent: string;
  onNext: () => void;
  /** Without it (desktop, where the list stays beside the text) there is nothing to go back to. */
  onClose?: () => void;
};

/**
 * Chapter reading: takes the place of the chapter list in "My story". Only unlocked chapters get
 * here (the API only sends the text for those), and it ends with the hook to the next phase.
 */
export function ChapterReader({
  storyName,
  number,
  title,
  text,
  hook,
  hasNext,
  accent,
  onNext,
  onClose,
}: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <IconBook2 size={18} color={accent} strokeWidth={2} />
        <Text style={[styles.number, { color: accent }]}>
          {t('timeline.readerLabel', { story: storyName, number })}
        </Text>
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {text.split('\n\n').map((paragraph, index) => (
        <Text key={index} style={styles.text}>
          {paragraph}
        </Text>
      ))}
      {hook ? (
        <View style={[styles.hook, { borderColor: accent }]}>
          <View style={styles.hookHeader}>
            <IconArrowRight size={14} color={accent} strokeWidth={2.5} />
            <Text style={[styles.hookLabel, { color: accent }]}>{t('timeline.hookLabel')}</Text>
          </View>
          <Text style={styles.hookText}>{hook}</Text>
        </View>
      ) : null}
      <View style={styles.actions}>
        {hasNext ? <Button label={t('timeline.nextChapter')} onPress={onNext} /> : null}
        {onClose ? (
          <Button
            label={t('timeline.backToChapters')}
            variant={hasNext ? 'ghost' : 'primary'}
            onPress={onClose}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space[12],
    backgroundColor: colors.bg.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: space[16],
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  number: { fontSize: fontSize[12], fontWeight: '700' },
  title: {
    color: colors.text.primary,
    fontSize: fontSize[22],
    fontWeight: '700',
    marginBottom: space[4],
  },
  text: { color: colors.text.secondary, fontSize: fontSize[16], lineHeight: 26 },
  hook: {
    gap: space[4],
    borderLeftWidth: 3,
    paddingLeft: space[12],
    paddingVertical: space[4],
  },
  hookHeader: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  hookLabel: { fontSize: fontSize[11], fontWeight: '700' },
  hookText: {
    color: colors.text.primary,
    fontSize: fontSize[14],
    fontStyle: 'italic',
    lineHeight: 22,
  },
  actions: { gap: space[8], marginTop: space[4] },
});
