import type { Item, ItemType } from '@nextjourney/contracts';
import { usePathname, useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { chapterProgress, useHome, useItems, useMe } from '@/api/queries';
import type { BannerViewHandle } from '@/banner/banner-view';
import { CharacterPreview } from '@/components/character-preview';
import { CoinsInfoModal } from '@/components/info-modals';
import { TabScreen } from '@/components/tab-screen';
import { useBoardStore } from '@/features/desktop/board-store';
import { useTablet } from '@/features/desktop/use-desktop';
import { useGain } from '@/features/desktop/use-gain';
import { characterLayers } from '@/features/qg/character-layers';
import { useTourTarget } from '@/features/tour/tour-targets';
import { colors, ledge, radius } from '@/theme';

import { BoardColumn } from './board-column';
import { BoardPanel, type PanelState } from './board-panel';
import { IndicatorCard } from './indicator-card';
import { QuestButton } from './quest-button';
import { TopBar } from './top-bar';

/** The scenery strip takes the whole width, this tall, with the summary and counters over it. */
const SCENE_HEIGHT = 200;
const STRIP_MARGIN = 16;
const DRAWER_WIDTH = 380;
/** Top bar, scenery strip with its margins, the gap between the rows and the bottom margin. */
const TABLET_CHROME = 64 + SCENE_HEIGHT + STRIP_MARGIN * 2 + 12 + 16;
const UPPER_MIN = 468;
const LOWER_MIN = 320;
/** Narrower than this, the portrait leaves so the card does not cover the hero. */
const PORTRAIT_MIN_WIDTH = 1280;

/** Desktop home: top navigation, a low scenery strip, the three lists side by side and a side panel. */
export function DesktopBoard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: me } = useMe();
  const home = useHome();
  const { width, height } = useWindowDimensions();
  const tablet = useTablet();
  const insets = useSafeAreaInsets();
  const [coinsInfo, setCoinsInfo] = useState(false);
  const banner = useRef<BannerViewHandle>(null);
  const searchField = useRef<ComponentRef<typeof TextInput>>(null);
  const search = useBoardStore((state) => state.search);
  const newRequested = useBoardStore((state) => state.newRequested);
  // The board stays mounted under the other pages: its shortcuts only work when it is in view
  const inView = usePathname() === '/';
  const expGain = useGain(me?.player.expInLevel);
  const coinGain = useGain(me?.player.coins);
  const [panel, setPanel] = useState<PanelState>({ kind: 'idle' });
  const expTarget = useTourTarget('exp');
  const hqTarget = useTourTarget('hq');
  const columnsTarget = useTourTarget('desktop-columns');
  const newTarget = useTourTarget('desktop-new');
  const linksTarget = useTourTarget('desktop-links');

  // The chosen item follows the cache, so the panel never shows a deleted or stale one
  const dailies = useItems('daily');
  const todos = useItems('todo');
  const habits = useItems('habit');
  const all = [...(dailies.data ?? []), ...(todos.data ?? []), ...(habits.data ?? [])];
  const selectedId = panel.kind === 'edit' ? panel.item.id : null;
  const selected = all.find((item) => item.id === selectedId);
  const shown: PanelState =
    panel.kind === 'edit'
      ? selected
        ? { kind: 'edit', item: selected }
        : { kind: 'idle' }
      : panel;

  // "New item" pressed on another page (adjusted during render, then the request is cleared)
  if (newRequested && panel.kind !== 'new') setPanel({ kind: 'new' });
  useEffect(() => {
    if (newRequested) useBoardStore.getState().requestNew(false);
  }, [newRequested]);

  // Keyboard: N creates, / searches, Escape closes the panel
  useEffect(() => {
    if (!inView || Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPanel({ kind: 'idle' });
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea') || event.metaKey || event.ctrlKey) return;
      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        setPanel({ kind: 'new' });
      }
      if (event.key === '/') {
        event.preventDefault();
        searchField.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [inView]);

  const select = (item: Item): void => {
    setPanel({ kind: 'edit', item });
  };

  const column = (type: ItemType, title: string, addLabel: string, emptyTitle: string) => (
    <BoardColumn
      type={type}
      title={title}
      addLabel={addLabel}
      emptyTitle={emptyTitle}
      bannerRef={banner}
      search={search}
      selectedId={selectedId}
      onSelect={select}
    />
  );

  // The lists use the height of a taller tablet; a shorter one scrolls
  const room = height - insets.top - TABLET_CHROME;
  const upperHeight = Math.max(UPPER_MIN, Math.round(room * 0.6));
  const lowerHeight = Math.max(LOWER_MIN, room - upperHeight - 12);
  const closePanel = (): void => {
    setPanel({ kind: 'idle' });
  };
  const panelView = (
    <BoardPanel
      state={shown}
      newType="todo"
      onClose={closePanel}
      {...(tablet ? { width: DRAWER_WIDTH } : {})}
    />
  );

  return (
    <View style={styles.page}>
      <TopBar
        linksRef={linksTarget}
        newRef={newTarget}
        searchRef={searchField}
        onNew={() => {
          setPanel({ kind: 'new' });
        }}
      />

      <View style={styles.main}>
        <TabScreen
          title={t('desktop.board')}
          bannerRef={banner}
          bannerAspectRatio={(width - STRIP_MARGIN * 2) / SCENE_HEIGHT}
          frameBanner={(scene) => (
            <View style={styles.strip}>
              {scene}
              <View style={styles.overlay} pointerEvents="box-none">
                <View ref={expTarget} style={[styles.hero, ledge(colors.brand.primary, false)]}>
                  {width >= PORTRAIT_MIN_WIDTH ? (
                    <View style={styles.portrait}>
                      <View style={styles.portraitArt}>
                        <CharacterPreview layers={characterLayers(me?.character ?? null)} />
                      </View>
                    </View>
                  ) : null}
                  <View style={[styles.heroInfo, tablet && styles.heroInfoTablet]}>
                    <Text style={styles.heroName} accessibilityRole="header" numberOfLines={1}>
                      {me?.character?.name ?? me?.user.name ?? ''}
                    </Text>
                    {expGain > 0 ? <Text style={styles.expGain}>{`+${expGain} EXP`}</Text> : null}
                    <Text style={styles.heroLevel} numberOfLines={1}>
                      {t('desktop.level', {
                        level: me?.player.level ?? 1,
                        current: me?.player.expInLevel ?? 0,
                        target: me?.player.expForNextLevel ?? 0,
                      })}
                    </Text>
                    <View style={styles.track}>
                      <View style={[styles.fill, { width: `${chapterProgress(me) * 100}%` }]} />
                    </View>
                    {me ? (
                      <Text style={styles.heroLeft} numberOfLines={1}>
                        {t('desktop.expLeft', {
                          left: me.player.expForNextLevel - me.player.expInLevel,
                          level: me.player.level + 1,
                        })}
                      </Text>
                    ) : null}
                    <View ref={hqTarget} style={styles.heroLinks}>
                      <QuestButton
                        link
                        small
                        label={t('desktop.character')}
                        accessibilityLabel={t('qg.changeCharacter')}
                        onPress={() => {
                          router.push('/settings/character');
                        }}
                      />
                      <QuestButton
                        link
                        small
                        label={t('desktop.changeStory')}
                        accessibilityLabel={t('qg.changeStory')}
                        onPress={() => {
                          router.push('/story/change');
                        }}
                      />
                    </View>
                  </View>
                </View>
                <View style={[styles.counters, tablet && styles.countersTablet]}>
                  <IndicatorCard
                    compact={tablet}
                    art="dailies"
                    value={home.data?.counters.pendingDailies ?? 0}
                    label={t('home.pendingDailies')}
                  />
                  <IndicatorCard
                    compact={tablet}
                    art="streak"
                    value={home.data?.counters.bestStreak ?? 0}
                    label={t('home.bestStreak')}
                  />
                  <IndicatorCard
                    compact={tablet}
                    art="coin"
                    gold
                    gain={coinGain}
                    value={me?.player.coins ?? 0}
                    label={t('home.coins')}
                    onPress={() => {
                      setCoinsInfo(true);
                    }}
                  />
                </View>
              </View>
            </View>
          )}
          debug={false}
          flush
        >
          {tablet ? (
            <ScrollView contentContainerStyle={styles.stacked}>
              <View ref={columnsTarget} style={styles.stacked}>
                <View style={[styles.upperRow, { height: upperHeight }]}>
                  {column('daily', t('dailies.title'), t('desktop.newDaily'), t('dailies.empty'))}
                  {column('todo', t('todos.title'), t('desktop.newTodo'), t('todos.empty'))}
                </View>
                <View style={[styles.lowerRow, { height: lowerHeight }]}>
                  {column('habit', t('habits.title'), t('desktop.newHabit'), t('habits.empty'))}
                </View>
              </View>
            </ScrollView>
          ) : (
            <View ref={columnsTarget} style={styles.columns}>
              {column('daily', t('dailies.title'), t('desktop.newDaily'), t('dailies.empty'))}
              {column('todo', t('todos.title'), t('desktop.newTodo'), t('todos.empty'))}
              {column('habit', t('habits.title'), t('desktop.newHabit'), t('habits.empty'))}
              {panelView}
            </View>
          )}
        </TabScreen>
      </View>
      {/* On a tablet the form slides over the lists, and only while there is something to edit */}
      {tablet && shown.kind !== 'idle' ? (
        <View style={styles.drawerLayer}>
          <Pressable
            style={styles.scrim}
            accessibilityLabel={t('story.close')}
            onPress={closePanel}
          />
          <View style={[styles.drawer, { paddingTop: insets.top }]}>{panelView}</View>
        </View>
      ) : null}
      <CoinsInfoModal
        visible={coinsInfo}
        coins={me?.player.coins ?? 0}
        onClose={() => {
          setCoinsInfo(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg.base },
  main: { flex: 1 },
  strip: {
    height: SCENE_HEIGHT,
    marginHorizontal: STRIP_MARGIN,
    marginTop: STRIP_MARGIN,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.bg.sunken,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 6,
    borderColor: colors.border.strong,
    backgroundColor: 'rgba(18, 18, 42, 0.92)',
  },
  // the preview is wider than the portrait: only its middle, where the hero stands, shows
  portrait: {
    width: 80,
    height: 104,
    overflow: 'hidden',
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.brand.primary,
  },
  portraitArt: { width: 184 },
  heroInfo: { width: 210, gap: 5 },
  expGain: {
    position: 'absolute',
    top: 4,
    right: 0,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    color: colors.text.onPrimary,
    backgroundColor: colors.brand.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  heroName: { color: colors.text.primary, fontSize: 22, fontFamily: 'PixelifySans_700Bold' },
  heroLevel: { color: colors.brand.primaryLight, fontSize: 13, fontWeight: '700' },
  track: { height: 14, borderRadius: 3, backgroundColor: colors.border.subtle, overflow: 'hidden' },
  fill: { height: 14, backgroundColor: colors.brand.primaryLight },
  heroLeft: { color: colors.text.secondary, fontSize: 12 },
  heroLinks: { flexDirection: 'row', gap: 8, marginTop: 4 },
  counters: { flexDirection: 'row', gap: 12 },
  columns: { flex: 1, flexDirection: 'row', gap: 12, minHeight: 0 },
  heroInfoTablet: { width: 196 },
  countersTablet: { gap: 8 },
  stacked: { gap: 12 },
  upperRow: { flexDirection: 'row', gap: 12 },
  lowerRow: { flexDirection: 'row' },
  drawerLayer: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  scrim: { flex: 1, backgroundColor: 'rgba(8, 8, 20, 0.7)' },
  // a row, so the panel stretches to the full height as it does beside the columns
  drawer: { width: DRAWER_WIDTH, flexDirection: 'row', backgroundColor: colors.bg.surface },
});
