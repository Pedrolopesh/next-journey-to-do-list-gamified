import type { HistoryItem } from '@nextjourney/contracts';
import { IconHistory } from '@tabler/icons-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CheckBox } from '@/components/check-box';
import { DifficultyIcon } from '@/components/difficulty-icon';
import { EmptyState, ErrorState, SkeletonList } from '@/components/states';
import { useTablet } from '@/features/desktop/use-desktop';
import { colors, pixelText, radius } from '@/theme';

import { DesktopShell } from './desktop-shell';
import { QuestButton } from './quest-button';

type Props = {
  rows: HistoryItem[];
  /** Rows still completed on the server; the others were undone in this visit. */
  done: ReadonlySet<string>;
  sending: ReadonlySet<string>;
  pending: boolean;
  failed: boolean;
  onRetry: () => void;
  onMore: (() => void) | null;
  onToggle: (row: HistoryItem) => void;
  categoryName: (id: string) => string;
  date: (iso: string, withTime?: boolean) => string;
};

/** History on desktop: the completed tasks as a table, with the chosen one detailed beside it. */
export function HistoryTable(props: Props) {
  const { t } = useTranslation();
  const { rows, done, sending, categoryName, date, onToggle } = props;
  const [picked, setPicked] = useState<string | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  // A tablet has no room for the extra columns: they are in the details below
  const tablet = useTablet();
  const current = rows.find((row) => row.id === picked) ?? rows[0] ?? null;

  const toggle = (row: HistoryItem) => (
    <QuestButton
      small
      label={sending.has(row.id) ? '…' : done.has(row.id) ? t('history.undo') : t('history.redo')}
      accessibilityLabel={`${done.has(row.id) ? t('history.undo') : t('history.redo')}: ${row.title}`}
      onPress={() => {
        if (!sending.has(row.id)) onToggle(row);
      }}
    />
  );

  return (
    <DesktopShell stacked={tablet}>
      <View style={styles.table}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {pixelText(t('history.title'))}
          </Text>
          <Text style={styles.hint}>{t('history.undoHint')}</Text>
        </View>
        {props.pending ? (
          <SkeletonList rows={6} />
        ) : props.failed ? (
          <ErrorState
            message={t('history.load')}
            retryLabel={t('items.retry')}
            onRetry={props.onRetry}
          />
        ) : rows.length === 0 ? (
          <EmptyState icon={IconHistory} title={t('history.empty')} hint={t('history.emptyHint')} />
        ) : (
          <>
            <View style={[styles.row, styles.head]}>
              <Text style={[styles.headText, styles.name]}>{t('desktop.historyTitle')}</Text>
              {tablet ? null : (
                <>
                  <Text style={[styles.headText, styles.category]}>{t('history.category')}</Text>
                  <Text style={[styles.headText, styles.difficulty]}>
                    {t('history.difficultyField')}
                  </Text>
                </>
              )}
              <Text style={[styles.headText, styles.when]}>{t('history.completedAtField')}</Text>
            </View>
            <ScrollView>
              {rows.map((row) => (
                <View
                  key={row.id}
                  onPointerEnter={() => {
                    if (!tablet) setPointed(row.id);
                  }}
                  onPointerLeave={() => {
                    setPointed(null);
                  }}
                >
                  <Pressable
                    accessibilityLabel={`${row.title}. ${t('history.expand')}`}
                    onPress={() => {
                      setPicked(row.id);
                    }}
                    style={[
                      styles.row,
                      pointed === row.id && styles.rowHover,
                      current?.id === row.id && styles.rowSelected,
                    ]}
                  >
                    <View style={[styles.name, styles.nameRow]}>
                      <CheckBox
                        checked={done.has(row.id)}
                        loading={sending.has(row.id)}
                        label={`${done.has(row.id) ? t('history.undo') : t('history.redo')}: ${row.title}`}
                        onPress={() => {
                          onToggle(row);
                        }}
                      />
                      <Text
                        style={[styles.text, !done.has(row.id) && styles.undone]}
                        numberOfLines={1}
                      >
                        {row.title}
                      </Text>
                    </View>
                    {tablet ? null : (
                      <>
                        <Text style={[styles.meta, styles.category]} numberOfLines={1}>
                          {categoryName(row.categoryId)}
                        </Text>
                        <View style={[styles.difficulty, styles.nameRow]}>
                          <DifficultyIcon difficulty={row.difficulty} />
                          <Text style={styles.meta}>{t(`difficulty.${row.difficulty}`)}</Text>
                        </View>
                      </>
                    )}
                    <View style={[styles.when, styles.whenBox]}>
                      {pointed === row.id ? (
                        toggle(row)
                      ) : (
                        <Text style={styles.meta}>{date(row.completedAt, true)}</Text>
                      )}
                    </View>
                  </Pressable>
                </View>
              ))}
              {props.onMore ? (
                <View style={styles.more}>
                  <QuestButton label={t('history.more')} onPress={props.onMore} />
                </View>
              ) : null}
            </ScrollView>
          </>
        )}
      </View>
      {current ? (
        <ScrollView
          style={[styles.details, tablet && styles.detailsBelow]}
          contentContainerStyle={styles.detailsContent}
        >
          <Text style={styles.title} accessibilityRole="header">
            {pixelText(t('desktop.historyDetails'))}
          </Text>
          <Text style={styles.chosen}>{current.title}</Text>
          {[
            [t('history.category'), categoryName(current.categoryId)],
            [t('history.difficultyField'), t(`difficulty.${current.difficulty}`)],
            [t('history.createdOn'), current.createdAt ? date(current.createdAt) : null],
            [t('history.dueOn'), current.dueAt ? date(current.dueAt) : t('history.noDue')],
            [t('history.completedAtField'), date(current.completedAt, true)],
            [t('history.notes'), current.notes ? current.notes : t('history.noNotes')],
          ].map(([label, value]) =>
            value ? (
              <View key={label}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.text}>{value}</Text>
              </View>
            ) : null,
          )}
          {toggle(current)}
        </ScrollView>
      ) : null}
    </DesktopShell>
  );
}

const styles = StyleSheet.create({
  table: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: radius.sm,
    backgroundColor: colors.bg.surface,
  },
  header: { padding: 16, gap: 8 },
  title: { color: colors.text.primary, fontSize: 18, fontFamily: 'PixelifySans_700Bold' },
  hint: { color: colors.text.muted, fontSize: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  head: { minHeight: 32, backgroundColor: colors.bg.sunken },
  headText: {
    color: colors.text.muted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  rowHover: { backgroundColor: colors.bg.base },
  rowSelected: { backgroundColor: colors.bg.selected },
  name: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  category: { width: 130 },
  difficulty: { width: 110 },
  when: { width: 150, textAlign: 'right' },
  whenBox: { alignItems: 'flex-end' },
  text: { flexShrink: 1, color: colors.text.primary, fontSize: 14 },
  undone: { color: colors.text.secondary },
  meta: { color: colors.text.secondary, fontSize: 13 },
  more: { alignItems: 'center', padding: 16 },
  details: {
    width: 340,
    flexGrow: 0,
    borderRadius: radius.sm,
    backgroundColor: colors.bg.surface,
  },
  detailsBelow: { width: '100%', maxHeight: 440 },
  detailsContent: { padding: 16, gap: 12 },
  chosen: { color: colors.text.primary, fontSize: 16, fontWeight: '700' },
  label: { color: colors.text.muted, fontSize: 12, fontWeight: '600' },
});
