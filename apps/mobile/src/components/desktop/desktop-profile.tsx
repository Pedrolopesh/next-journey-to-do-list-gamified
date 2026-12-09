import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAchievements, useMe, useStories } from '@/api/queries';
import { AchievementCard } from '@/components/achievement-card';
import { AchievementSheet } from '@/components/achievement-sheet';
import { CharacterPreview } from '@/components/character-preview';
import { useTablet } from '@/features/desktop/use-desktop';
import { useGo } from '@/features/desktop/use-go';
import { STORY_IMAGES } from '@/features/onboarding/story-art';
import { characterLayers } from '@/features/qg/character-layers';
import { colors, ledge, pixelText, radius } from '@/theme';

import { DesktopShell } from './desktop-shell';
import { QuestButton } from './quest-button';

const ACHIEVEMENTS_SHOWN = 6;

/** Profile on desktop: who the hero is, the latest achievements and the stories. */
export function DesktopProfile() {
  const { t } = useTranslation();
  const router = useRouter();
  const go = useGo();
  const tablet = useTablet();
  const { data: me } = useMe();
  const achievements = useAchievements();
  const stories = useStories();
  const [selected, setSelected] = useState<string | null>(null);
  const list = achievements.data ?? [];
  // unlocked first, so what was earned is what shows
  const shown = [...list]
    .sort((a, b) => Number(b.unlocked) - Number(a.unlocked))
    .slice(0, ACHIEVEMENTS_SHOWN);
  const ratio = me?.player.expForNextLevel ? me.player.expInLevel / me.player.expForNextLevel : 0;

  return (
    <DesktopShell>
      <ScrollView
        style={styles.panel}
        contentContainerStyle={[styles.content, tablet && styles.contentTablet]}
      >
        <Text style={styles.title} accessibilityRole="header">
          {pixelText(t('tabs.profile'))}
        </Text>
        <View style={styles.hero}>
          <View style={styles.portrait}>
            <View style={styles.portraitArt}>
              <CharacterPreview layers={characterLayers(me?.character ?? null)} />
            </View>
          </View>
          <View style={styles.info}>
            <Text style={styles.name}>{me?.character?.name ?? me?.user.name ?? ''}</Text>
            {me?.character ? <Text style={styles.rank}>{me.character.title}</Text> : null}
            {me ? (
              <Text style={styles.stats}>
                {t('profile.stats', {
                  level: me.player.level,
                  exp: me.player.expInLevel,
                  next: me.player.expForNextLevel,
                  coins: me.player.coins,
                })}
              </Text>
            ) : null}
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.min(100, ratio * 100)}%` }]} />
            </View>
          </View>
          <QuestButton
            label={t('desktop.edit')}
            onPress={() => {
              go('/settings/character');
            }}
          />
        </View>

        <Text style={styles.section}>{pixelText(t('profile.achievements'))}</Text>
        <View style={styles.grid}>
          {shown.map((achievement) => (
            <AchievementCard
              key={achievement.slug}
              achievement={achievement}
              onPress={() => {
                setSelected(achievement.slug);
              }}
            />
          ))}
        </View>

        <Text style={styles.section}>{pixelText(t('profile.myStory'))}</Text>
        <View style={styles.grid}>
          {(stories.data ?? []).map((story) => (
            <Pressable
              key={story.slug}
              accessibilityRole="link"
              accessibilityLabel={t('timeline.storyTab', { name: story.name })}
              onPress={() => {
                router.push('/story/timeline');
              }}
              style={({ pressed }) => [
                styles.story,
                ledge(story.isActive ? colors.brand.primaryLight : colors.brand.primary, pressed),
              ]}
            >
              <Image
                source={STORY_IMAGES[story.slug]}
                style={styles.storyArt}
                accessibilityIgnoresInvertColors
              />
              <View style={styles.storyText}>
                <Text style={styles.storyName}>{story.name}</Text>
                <Text style={styles.stats}>
                  {t('timeline.chaptersDone', {
                    done: story.chaptersCompleted,
                    total: story.chapterCount,
                  })}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <AchievementSheet
        achievement={list.find((entry) => entry.slug === selected) ?? null}
        onClose={() => {
          setSelected(null);
        }}
      />
    </DesktopShell>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, borderRadius: radius.sm, backgroundColor: colors.bg.surface },
  content: { padding: 32, gap: 16 },
  contentTablet: { padding: 16 },
  title: { color: colors.text.primary, fontSize: 22, fontFamily: 'PixelifySans_700Bold' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 24 },
  portrait: {
    width: 112,
    height: 112,
    overflow: 'hidden',
    alignItems: 'center',
    borderRadius: 56,
    borderWidth: 3,
    borderColor: colors.brand.primary,
  },
  portraitArt: { width: 220 },
  info: { flex: 1, gap: 4, maxWidth: 360 },
  name: { color: colors.text.primary, fontSize: 24, fontWeight: '700' },
  rank: { color: colors.brand.primaryLight, fontSize: 14, fontWeight: '700' },
  stats: { color: colors.text.secondary, fontSize: 13 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.bg.sunken },
  fill: { height: 8, backgroundColor: colors.brand.primary },
  section: { color: colors.text.primary, fontSize: 16, fontFamily: 'PixelifySans_700Bold' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  story: {
    width: 240,
    overflow: 'hidden',
    borderRadius: radius.sm,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.sunken,
  },
  storyArt: { width: '100%', height: 100 },
  storyText: { padding: 12, gap: 2 },
  storyName: { color: colors.text.primary, fontSize: 14, fontWeight: '700' },
});
