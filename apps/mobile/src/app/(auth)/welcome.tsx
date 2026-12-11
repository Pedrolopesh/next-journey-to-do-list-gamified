import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { useReduceMotion } from '@/components/pixel-confetti';
import { SocialButtons } from '@/components/social-buttons';
import { MusicToggle } from '@/features/audio/music-toggle';
import { useInEntryColumn } from '@/features/desktop/entry-column';
import { IntroArt } from '@/features/entry/intro-art';
import { useIntroStore } from '@/features/entry/intro-store';
import { colors, fontSize, NATIVE_DRIVER, space } from '@/theme';

const logo = require('../../../assets/images/logo-livro.png') as number;

const ENTER_MS = 520;
/** The buttons start a little after the title comes down. */
const BUTTONS_DELAY_MS = 160;

/** Title from above and buttons from below, once the intro video has ended. */
function useEntrance(ended: boolean) {
  const reduceMotion = useReduceMotion();
  const [title] = useState(() => new Animated.Value(0));
  const [actions] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!ended) return;
    if (reduceMotion) {
      title.setValue(1);
      actions.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.timing(title, { toValue: 1, duration: ENTER_MS, useNativeDriver: NATIVE_DRIVER }),
      Animated.timing(actions, {
        toValue: 1,
        duration: ENTER_MS,
        delay: BUTTONS_DELAY_MS,
        useNativeDriver: NATIVE_DRIVER,
      }),
    ]).start();
  }, [ended, reduceMotion, title, actions]);
  const slide = (value: Animated.Value, from: number) => ({
    opacity: value,
    transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }],
  });
  return { titleStyle: slide(title, -48), actionsStyle: slide(actions, 64) };
}

/** First screen without a session: Apple, Google or email (no password anywhere). */
export default function WelcomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const grouped = useInEntryColumn();
  const ended = useIntroStore((state) => state.ended);
  const { titleStyle, actionsStyle } = useEntrance(ended);

  return (
    <View style={styles.screen}>
      {/* Outside the padded column, so the video fills the whole screen edge to edge */}
      {grouped ? null : <IntroArt fit="cover" />}
      <View
        style={[
          styles.container,
          { paddingTop: insets.top + space[16], paddingBottom: insets.bottom + space[16] },
          grouped && styles.grouped,
        ]}
      >
        {/* Beside the scenery the content is centred: the toggle stays in the corner */}
        <View style={grouped ? styles.corner : styles.toggle}>
          <MusicToggle />
        </View>
        <Animated.View
          style={[grouped ? styles.heroGrouped : styles.hero, titleStyle]}
          pointerEvents={ended ? 'auto' : 'none'}
        >
          <Image
            source={logo}
            style={grouped ? styles.logoSmall : styles.logo}
            accessibilityIgnoresInvertColors
          />
          <Text style={[styles.title, !grouped && styles.titleOverArt]}>
            {t('auth.welcomeTitle')}
          </Text>
          {/* The desktop scenery already carries the subtitle */}
          {grouped ? null : (
            <Text style={[styles.subtitle, styles.onArt]}>{t('auth.welcomeSubtitle')}</Text>
          )}
        </Animated.View>
        <Animated.View
          style={[styles.actions, !grouped && styles.actionsOverArt, actionsStyle]}
          pointerEvents={ended ? 'auto' : 'none'}
          testID="welcome-actions"
        >
          <Text style={styles.tagline}>{t('entry.tagline')}</Text>
          <SocialButtons showDivider={false} />
          <Button
            label={t('entry.continueEmail')}
            onPress={() => {
              router.push('/email');
            }}
          />
          <Text style={styles.legal}>
            {t('entry.legal.before')}
            <Text
              style={styles.underline}
              accessibilityRole="link"
              onPress={() => {
                router.push({ pathname: '/legal/[slug]', params: { slug: 'terms' } });
              }}
            >
              {t('entry.legal.terms')}
            </Text>
            {t('entry.legal.middle')}
            <Text
              style={styles.underline}
              accessibilityRole="link"
              onPress={() => {
                router.push({ pathname: '/legal/[slug]', params: { slug: 'privacy' } });
              }}
            >
              {t('entry.legal.privacy')}
            </Text>
            {t('entry.legal.after')}
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

/** Keeps light text readable over the bright parts of the art. */
const textShadow = {
  textShadowColor: 'rgba(0, 0, 0, 0.75)',
  textShadowOffset: { width: 0, height: 2 },
  textShadowRadius: 4,
};

const styles = StyleSheet.create({
  // On the desktop the video plays on the art side of the split instead
  screen: { flex: 1, backgroundColor: colors.bg.base },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: space.screenMargin,
  },
  grouped: { justifyContent: 'center', gap: space[16] },
  corner: { position: 'absolute', top: space[16], right: 0 },
  toggle: { position: 'absolute', top: space[16], right: space.screenMargin, zIndex: 1 },
  heroGrouped: { alignItems: 'center', gap: space[8] },
  logoSmall: { width: 64, height: 56 },
  // Over the sky of the art, at the top
  hero: { alignItems: 'center', gap: space[4], marginTop: space[32] },
  logo: { width: 80, height: 70 },
  title: { color: colors.brand.primaryLight, fontSize: fontSize[28], fontWeight: '700' },
  titleOverArt: { color: colors.text.primary, ...textShadow },
  subtitle: { color: colors.text.secondary, fontSize: fontSize[14], textAlign: 'center' },
  onArt: { color: colors.text.primary, ...textShadow },
  actions: { gap: space[12] },
  // A dark panel under the buttons, so they read over the beach and the rocks
  actionsOverArt: {
    padding: space[16],
    borderRadius: 12,
    backgroundColor: 'rgba(18, 18, 42, 0.86)',
  },
  tagline: { color: colors.text.secondary, fontSize: fontSize[14], textAlign: 'center' },
  legal: { color: colors.text.muted, fontSize: fontSize[12], textAlign: 'center' },
  underline: { textDecorationLine: 'underline' },
});
