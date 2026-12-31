import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BannerView, type InitMessage, QG_ASPECT_RATIO } from '@/banner/banner-view';
import { PixelTitle } from '@/components/pixel-title';
import { ArtPanel, type SplitProps, useArtPanel } from '@/features/desktop/entry-column';
import { layersOfLook } from '@/features/onboarding/character-draft';
import { DEFAULT_LOOK } from '@/features/qg/options';
import { colors } from '@/theme';

import { TallScene } from './tall-scene';

/** Share of the window taken by the art; narrower windows give the step more room. */
const ART_SHARE = 0.575;
const ART_SHARE_NARROW = 0.5;
const NARROW_WINDOW = 1000;
const COLUMN_WIDTH = 440;

/** A scene of the banner filling the art side. `initMessage` must be stable. */
export function SceneArt({ initMessage }: { initMessage: InitMessage }) {
  const panel = useArtPanel();
  if (!panel) return null;
  return (
    <TallScene panel={panel}>
      <BannerView initMessage={initMessage} aspectRatio={QG_ASPECT_RATIO} />
    </TallScene>
  );
}

function CastleArt() {
  const initMessage = useMemo<InitMessage>(
    () => ({
      v: 1,
      type: 'INIT',
      payload: {
        scene: 'qg',
        character: layersOfLook(DEFAULT_LOOK),
        sceneKey: 'castle',
        progress: 0,
        timeOfDay: 'afternoon',
        closeUp: false,
        direction: 'down',
      },
    }),
    [],
  );
  return <SceneArt initMessage={initMessage} />;
}

export const renderSplit = (props: SplitProps) => <SplitFrame {...props} />;

/** Desktop entry and first steps: the art on the left, the step on the right. */
export function SplitFrame({ art, caption = !art, back, children }: SplitProps) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const panel = useMemo(
    () => ({
      width: Math.round(width * (width < NARROW_WINDOW ? ART_SHARE_NARROW : ART_SHARE)),
      height,
    }),
    [width, height],
  );

  return (
    <View style={styles.row}>
      <View style={[styles.art, { width: panel.width }]}>
        <ArtPanel.Provider value={panel}>{art ?? <CastleArt />}</ArtPanel.Provider>
        {caption ? (
          <View style={styles.caption} pointerEvents="none">
            <PixelTitle lead={t('tutorial.titleLead')} accent={t('tutorial.titleAccent')} />
            <Text style={styles.subtitle}>{t('auth.welcomeSubtitle')}</Text>
          </View>
        ) : null}
        {back ? <View style={styles.back}>{back}</View> : null}
      </View>
      <View style={styles.side}>
        <View style={styles.column}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', backgroundColor: colors.bg.base },
  art: { overflow: 'hidden' },
  caption: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'flex-start',
    paddingHorizontal: 32,
    paddingVertical: 24,
    backgroundColor: 'rgba(18, 18, 42, 0.82)',
  },
  subtitle: { color: colors.text.secondary, fontSize: 13, marginTop: 4 },
  back: { position: 'absolute', left: 16, top: 16 },
  side: { flex: 1, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: COLUMN_WIDTH },
});
