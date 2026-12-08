import type { Item, ItemType } from '@nextjourney/contracts';
import { IconPlus, IconSettings } from '@tabler/icons-react-native';
import { type Href, useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { chapterProgress, useHome, useItems, useMe } from '@/api/queries';
import type { BannerViewHandle } from '@/banner/banner-view';
import { CharacterPreview } from '@/components/character-preview';
import { CoinsInfoModal } from '@/components/info-modals';
import { TabScreen } from '@/components/tab-screen';
import { characterLayers } from '@/features/qg/character-layers';
import { useTourTarget } from '@/features/tour/tour-targets';
import { colors, ledge, radius } from '@/theme';

import { BoardColumn } from './board-column';
import { BoardPanel, type PanelState } from './board-panel';
import { IndicatorCard } from './indicator-card';
import { QuestButton } from './quest-button';
import { QuestInput } from './quest-input';

const logo = require('../../../assets/images/logo-livro.png') as number;

/** The scenery strip takes the whole width, this tall, with the summary and counters over it. */
const SCENE_HEIGHT = 200;
const STRIP_MARGIN = 16;
/** Narrower than this, the portrait leaves so the card does not cover the hero. */
const PORTRAIT_MIN_WIDTH = 1280;

/** Desktop home: top navigation, a low scenery strip, the three lists side by side and a side panel. */
export function DesktopBoard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: me } = useMe();
  const home = useHome();
  const { width } = useWindowDimensions();
  const [coinsInfo, setCoinsInfo] = useState(false);
  const banner = useRef<BannerViewHandle>(null);
  const searchField = useRef<ComponentRef<typeof TextInput>>(null);
  const [search, setSearch] = useState('');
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

  // Keyboard: N creates, / searches, Escape closes the panel
  useEffect(() => {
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
  }, []);

  const select = (item: Item): void => {
    setPanel({ kind: 'edit', item });
  };

  const links: { label: string; href: Href | null }[] = [
    { label: t('desktop.board'), href: null },
    { label: t('desktop.story'), href: '/story/timeline' },
    { label: t('desktop.achievements'), href: '/achievements' },
    { label: t('desktop.history'), href: '/history' },
  ];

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

  return (
    <View style={styles.page}>
      <View style={styles.bar}>
        <Image source={logo} style={styles.logo} accessibilityIgnoresInvertColors />
        <Text style={styles.brand} numberOfLines={1}>
          {t('auth.welcomeTitle')}
        </Text>
        <View ref={linksTarget} style={styles.links}>
          {links.map((link) => (
            <QuestButton
              key={link.label}
              link
              label={link.label}
              selected={!link.href}
              onPress={() => {
                if (link.href) router.push(link.href);
              }}
            />
          ))}
        </View>
        <View style={styles.spacer} />
        <QuestInput
          ref={searchField}
          box={styles.search}
          value={search}
          onChangeText={setSearch}
          placeholder={t('desktop.search')}
          accessibilityLabel={t('desktop.search')}
        />
        <View ref={newTarget}>
          <QuestButton
            primary
            label={t('items.newItem')}
            icon={<IconPlus size={16} color={colors.text.onPrimary} strokeWidth={2.5} />}
            onPress={() => {
              setPanel({ kind: 'new' });
            }}
          />
        </View>
        <QuestButton
          link
          accessibilityLabel={t('desktop.settings')}
          icon={<IconSettings size={20} color={colors.text.primary} strokeWidth={2} />}
          onPress={() => {
            router.push('/settings');
          }}
        />
      </View>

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
                  <View style={styles.heroInfo}>
                    <Text style={styles.heroName} accessibilityRole="header" numberOfLines={1}>
                      {me?.character?.name ?? me?.user.name ?? ''}
                    </Text>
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
                <View style={styles.counters}>
                  <IndicatorCard
                    art="dailies"
                    value={home.data?.counters.pendingDailies ?? 0}
                    label={t('home.pendingDailies')}
                  />
                  <IndicatorCard
                    art="streak"
                    value={home.data?.counters.bestStreak ?? 0}
                    label={t('home.bestStreak')}
                  />
                  <IndicatorCard
                    art="coin"
                    gold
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
        >
          <View ref={columnsTarget} style={styles.columns}>
            {column('daily', t('dailies.title'), t('desktop.newDaily'), t('dailies.empty'))}
            {column('todo', t('todos.title'), t('desktop.newTodo'), t('todos.empty'))}
            {column('habit', t('habits.title'), t('desktop.newHabit'), t('habits.empty'))}
            <BoardPanel
              state={shown}
              newType="todo"
              onClose={() => {
                setPanel({ kind: 'idle' });
              }}
            />
          </View>
        </TabScreen>
      </View>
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
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 64,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  logo: { width: 32, height: 28 },
  brand: {
    color: colors.brand.primaryLight,
    fontSize: 18,
    fontFamily: 'PixelifySans_700Bold',
    marginRight: 12,
    flexShrink: 0,
  },
  links: { flexDirection: 'row', gap: 12 },
  spacer: { flex: 1 },
  search: { width: 220, flexShrink: 1 },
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
  heroName: { color: colors.text.primary, fontSize: 22, fontFamily: 'PixelifySans_700Bold' },
  heroLevel: { color: colors.brand.primaryLight, fontSize: 13, fontWeight: '700' },
  track: { height: 14, borderRadius: 3, backgroundColor: colors.border.subtle, overflow: 'hidden' },
  fill: { height: 14, backgroundColor: colors.brand.primaryLight },
  heroLeft: { color: colors.text.secondary, fontSize: 12 },
  heroLinks: { flexDirection: 'row', gap: 8, marginTop: 4 },
  counters: { flexDirection: 'row', gap: 12 },
  columns: { flex: 1, flexDirection: 'row', gap: 12, minHeight: 0 },
});
