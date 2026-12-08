import { type ReactNode, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BannerView, type InitMessage, QG_ASPECT_RATIO } from '@/banner/banner-view';
import { PixelTitle } from '@/components/pixel-title';
import { EntryColumn } from '@/features/desktop/entry-column';
import { layersOfLook } from '@/features/onboarding/character-draft';
import { DEFAULT_LOOK } from '@/features/qg/options';
import { colors } from '@/theme';

/** Share of the window taken by the scenery. */
const ART_SHARE = 0.575;
const FORM_WIDTH = 360;

/** Desktop entry: the castle on the left, the sign-in steps on the right. */
export function EntryFrame({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const artWidth = Math.round(width * ART_SHARE);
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

  return (
    <View style={styles.row}>
      <View style={[styles.art, { width: artWidth }]}>
        {/* The scene keeps its shape: it takes the whole height and the sides are cut */}
        <View
          style={[
            styles.scene,
            { width: height * QG_ASPECT_RATIO, left: (artWidth - height * QG_ASPECT_RATIO) / 2 },
          ]}
        >
          <BannerView initMessage={initMessage} aspectRatio={QG_ASPECT_RATIO} />
        </View>
        <View style={styles.caption} pointerEvents="none">
          <PixelTitle lead={t('tutorial.titleLead')} accent={t('tutorial.titleAccent')} />
          <Text style={styles.subtitle}>{t('auth.welcomeSubtitle')}</Text>
        </View>
      </View>
      <View style={styles.side}>
        <View style={styles.form}>
          <EntryColumn.Provider value>{children}</EntryColumn.Provider>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', backgroundColor: colors.bg.base },
  art: { overflow: 'hidden' },
  scene: { position: 'absolute', top: 0 },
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
  side: { flex: 1, alignItems: 'center' },
  form: { flex: 1, width: FORM_WIDTH },
});
