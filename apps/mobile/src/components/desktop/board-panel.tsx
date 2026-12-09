import type { Item, ItemType } from '@nextjourney/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { toApiError } from '@/api/errors';
import { useAchievements, useCreateItem, useDeleteItem, useUpdateItem } from '@/api/queries';
import { ItemForm } from '@/components/item-form';
import { Insignia } from '@/components/pixel-art';
import { StoryProgressCard } from '@/components/story-progress-card';
import { useGo } from '@/features/desktop/use-go';
import { toast } from '@/features/feedback/toast-store';
import { colors, radius } from '@/theme';

import { QuestButton } from './quest-button';

/** What the side panel shows: nothing in edit, a new item, or the chosen one. */
export type PanelState = { kind: 'idle' } | { kind: 'new' } | { kind: 'edit'; item: Item };

type Props = {
  state: PanelState;
  newType: ItemType;
  onClose: () => void;
  /** Wider than the desktop column, for the tablet drawer. */
  width?: number;
};

/** Right column of the board: create and edit without leaving the page, or what comes next. */
export function BoardPanel({ state, newType, onClose, width }: Props) {
  const { t } = useTranslation();
  const create = useCreateItem();
  const update = useUpdateItem();
  const remove = useDeleteItem();
  const [error, setError] = useState<string | null>(null);

  const done = (message: string): void => {
    setError(null);
    toast.success(message);
    onClose();
  };
  const failed = (cause: unknown): void => {
    const message = toApiError(cause)?.message ?? t('itemForm.saveFailed');
    setError(message);
    toast.error(message);
  };

  if (state.kind === 'idle') return <UpNext />;
  const item = state.kind === 'edit' ? state.item : null;

  return (
    <View style={[styles.panel, width !== undefined && { width }]}>
      <ItemForm
        key={item?.id ?? 'new'}
        docked
        item={item}
        initialType={item?.type ?? newType}
        submitting={create.isPending || update.isPending || remove.isPending}
        error={error}
        onClose={() => {
          setError(null);
          onClose();
        }}
        onSubmitCreate={(body) => {
          create.mutate(body, {
            onSuccess: () => {
              done(t('itemForm.created'));
            },
            onError: failed,
          });
        }}
        onSubmitUpdate={(body) => {
          if (!item) return;
          update.mutate(
            { id: item.id, body },
            {
              onSuccess: () => {
                done(t('itemForm.updated'));
              },
              onError: failed,
            },
          );
        }}
        {...(item
          ? {
              onDelete: () => {
                remove.mutate(item.id, {
                  onSuccess: () => {
                    done(t('itemForm.deleted'));
                  },
                  onError: failed,
                });
              },
            }
          : {})}
      />
    </View>
  );
}

function UpNext() {
  const { t } = useTranslation();
  const achievements = useAchievements();
  const go = useGo();
  const next = (achievements.data ?? [])
    .flatMap((entry) =>
      !entry.unlockedAt && entry.progress
        ? [{ slug: entry.slug, name: entry.name, glyph: entry.glyph, ...entry.progress }]
        : [],
    )
    .sort((a, b) => b.current / b.target - a.current / a.target)
    .slice(0, 3);

  return (
    <ScrollView style={styles.panel} contentContainerStyle={styles.upNext}>
      <StoryProgressCard />
      <Text style={styles.title} accessibilityRole="header">
        {t('desktop.nextAchievements')}
      </Text>
      {next.map((entry) => (
        <View key={entry.slug} style={styles.achievement}>
          <Insignia glyph={entry.glyph} size={36} />
          <View style={styles.achievementText}>
            <View style={styles.achievementRow}>
              <Text style={styles.achievementName}>{entry.name}</Text>
              <Text style={styles.achievementCount}>
                {t('achievements.progress', { current: entry.current, target: entry.target })}
              </Text>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${Math.min(100, (entry.current / entry.target) * 100)}%` },
                ]}
              />
            </View>
          </View>
        </View>
      ))}
      <QuestButton
        label={t('desktop.allAchievements')}
        onPress={() => {
          go('/achievements');
        }}
      />
      <Text style={styles.hint}>{t('desktop.shortcuts')}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  panel: {
    width: 340,
    flexGrow: 0,
    minHeight: 0,
    backgroundColor: colors.bg.surface,
    borderRadius: radius.sm,
  },
  upNext: { padding: 14, gap: 12 },
  title: { color: colors.text.primary, fontSize: 15, fontFamily: 'PixelifySans_700Bold' },
  achievement: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  achievementText: { flex: 1, gap: 6 },
  achievementRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  achievementName: { color: colors.text.primary, fontSize: 13, flexShrink: 1 },
  achievementCount: { color: colors.text.muted, fontSize: 12 },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.border.subtle },
  fill: { height: 4, borderRadius: 2, backgroundColor: colors.brand.gold },
  hint: { color: colors.text.muted, fontSize: 12, marginTop: 8 },
});
