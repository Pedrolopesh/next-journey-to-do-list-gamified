import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEmailFlow } from '@/auth/email-flow-store';
import { Button } from '@/components/button';
import { useReduceMotion } from '@/components/pixel-confetti';
import { SocialButtons } from '@/components/social-buttons';
import { useKeyboardVisible } from '@/components/use-keyboard-visible';
import { MusicToggle } from '@/features/audio/music-toggle';
import { useInEntryColumn } from '@/features/desktop/entry-column';
import { SCENERY_PANEL } from '@/features/entry/entry-scenery';
import { IntroArt } from '@/features/entry/intro-art';
import { useIntroStore } from '@/features/entry/intro-store';
import { CodePanel, EmailPanel, type SignInStep, StepIn } from '@/features/entry/sign-in-steps';
import { useMarkInteractive } from '@/features/observability/use-mark-interactive';
import { colors, fontSize, NATIVE_DRIVER, space } from '@/theme';

const logo = require('../../../assets/images/logo-livro.png') as number;
/** "Next Journey" on a red pixel-art banner (176x60 art pixels, drawn at 6x). */
const ribbon = require('../../../assets/intro/title-ribbon.png') as number;
const RIBBON_WIDTH = 352;
const RIBBON_RATIO = 176 / 60;

const ENTER_MS = 520;
/** The buttons start a little after the title comes down. */
const BUTTONS_DELAY_MS = 160;

/** 0 → 1 once `active` turns on (at once with reduce motion). */
function useAppear(active: boolean, delay = 0) {
  const reduceMotion = useReduceMotion();
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!active) return;
    if (reduceMotion) {
      value.setValue(1);
      return;
    }
    Animated.timing(value, {
      toValue: 1,
      duration: ENTER_MS,
      delay,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [active, delay, reduceMotion, value]);
  return value;
}

const slide = (value: Animated.Value, from: number) => ({
  opacity: value,
  transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }],
});

/** First screen without a session: Apple, Google or email (no password anywhere). */
export default function WelcomeScreen() {
  useMarkInteractive();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  // Two points per banner pixel when the screen allows it; the image keeps its own proportion
  const ribbonWidth = Math.min(RIBBON_WIDTH, screenWidth - space.screenMargin * 2);
  const grouped = useInEntryColumn();
  const ended = useIntroStore((state) => state.ended);
  // Phone: one screen for the whole sign-in. Once the video ends only "Começar" shows; then the
  // bottom panel swaps its content (options, email, code) while the banner stays in place
  const [step, setStep] = useState<SignInStep>('start');
  const started = step !== 'start';
  const email = useEmailFlow((state) => state.email);
  const keyboard = useKeyboardVisible();
  const signInOpen = ended && (grouped || started);
  useStepBack(step, setStep);
  const titleStyle = slide(useAppear(ended), -48);
  const startStyle = slide(useAppear(ended, BUTTONS_DELAY_MS), 32);
  const actionsStyle = slide(useAppear(signInOpen, grouped ? BUTTONS_DELAY_MS : 0), 64);

  return (
    <View style={styles.screen}>
      {/* Outside the padded column, so the video fills the whole screen edge to edge */}
      {grouped ? null : <IntroArt fit="cover" />}
      {/* The panel rises with the keyboard; Android draws edge to edge, so it pads too */}
      <KeyboardAvoidingView
        behavior="padding"
        style={[
          styles.container,
          {
            paddingTop: insets.top + space[16],
            paddingBottom: keyboard ? space[8] : insets.bottom + space[16],
          },
          grouped ? styles.grouped : styles.stacked,
        ]}
      >
        {/* Nothing over the video: banner, button and sound icon only exist once it has ended */}
        {ended ? (
          <>
            {/* Beside the scenery the content is centred: the toggle stays in the corner */}
            {/* Absolute children ignore the column padding, so the status bar inset is added here */}
            <View
              style={grouped ? styles.corner : [styles.toggle, { top: insets.top + space[16] }]}
              testID="welcome-sound"
            >
              <MusicToggle />
            </View>
            <Animated.View
              style={[grouped ? styles.heroGrouped : styles.hero, titleStyle]}
              pointerEvents={ended ? 'auto' : 'none'}
            >
              {grouped ? (
                <>
                  <Image source={logo} style={styles.logoSmall} accessibilityIgnoresInvertColors />
                  <Text style={styles.title}>{t('auth.welcomeTitle')}</Text>
                </>
              ) : (
                <>
                  {/* The name is painted on the pixel banner; readers get it from the label */}
                  {/* Smaller while typing, so the panel and the keyboard fit on short phones */}
                  <Image
                    source={ribbon}
                    style={{
                      width: keyboard ? ribbonWidth * 0.6 : ribbonWidth,
                      height: (keyboard ? ribbonWidth * 0.6 : ribbonWidth) / RIBBON_RATIO,
                    }}
                    resizeMode="contain"
                    accessibilityRole="header"
                    accessibilityLabel={t('auth.welcomeTitle')}
                    accessibilityIgnoresInvertColors
                    testID="welcome-ribbon"
                  />
                  {keyboard ? null : (
                    <View style={styles.plaque}>
                      <Text style={styles.plaqueText}>{t('auth.welcomeSubtitle')}</Text>
                    </View>
                  )}
                </>
              )}
            </Animated.View>
            {/* Phone: the middle holds "Começar"; once pressed it stays empty and the buttons sit at the bottom */}
            {grouped ? null : started ? (
              <View style={styles.start} />
            ) : (
              <Animated.View
                style={[styles.start, startStyle]}
                pointerEvents={ended ? 'auto' : 'none'}
                testID="welcome-start"
              >
                <View style={styles.startButton}>
                  <Button
                    label={t('entry.start')}
                    onPress={() => {
                      setStep('options');
                    }}
                  />
                </View>
              </Animated.View>
            )}
            {grouped || started ? (
              <Animated.View
                style={[styles.actions, !grouped && styles.actionsOverArt, actionsStyle]}
                pointerEvents={signInOpen ? 'auto' : 'none'}
                testID="welcome-actions"
              >
                {step === 'email' ? (
                  <ScrollView
                    style={styles.panelScroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  >
                    <EmailPanel
                      onBack={() => {
                        setStep('options');
                      }}
                      onSent={() => {
                        setStep('code');
                      }}
                    />
                  </ScrollView>
                ) : step === 'code' && email ? (
                  <ScrollView
                    style={styles.panelScroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  >
                    <CodePanel
                      email={email}
                      onBack={() => {
                        setStep('email');
                      }}
                    />
                  </ScrollView>
                ) : (
                  <StepIn>
                    <Text style={styles.tagline}>{t('entry.tagline')}</Text>
                    <SocialButtons showDivider={false} />
                    <Button
                      label={t('entry.continueEmail')}
                      onPress={() => {
                        // Beside the desktop scenery the email has its own page; on the phone it opens in place
                        if (grouped) router.push('/email');
                        else setStep('email');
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
                  </StepIn>
                )}
              </Animated.View>
            ) : null}
          </>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

/** Android back button walks the sign-in steps back instead of leaving the app. */
function useStepBack(step: SignInStep, setStep: (step: SignInStep) => void): void {
  const previous = useCallback((current: SignInStep): SignInStep | null => {
    if (current === 'code') return 'email';
    if (current === 'email') return 'options';
    return null;
  }, []);
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      const target = previous(step);
      if (!target) return false;
      setStep(target);
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [previous, setStep, step]);
}

/** The banner's own palette: its gold trim and the dark red of its folds. */
const banner = { gold: '#A8741A', light: '#FFE7A0', shade: 'rgba(60, 8, 16, 0.92)' };

const styles = StyleSheet.create({
  // On the desktop the video plays on the art side of the split instead
  screen: { flex: 1, backgroundColor: colors.bg.base },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: space.screenMargin,
  },
  grouped: { justifyContent: 'center', gap: space[16] },
  // Banner at the top; the middle grows, so the sign-in buttons end up at the bottom
  stacked: { justifyContent: 'flex-start', gap: space[16] },
  corner: { position: 'absolute', top: space[16], right: 0 },
  toggle: { position: 'absolute', top: space[16], right: space.screenMargin, zIndex: 1 },
  heroGrouped: { alignItems: 'center', gap: space[8] },
  logoSmall: { width: 64, height: 56 },
  // Over the sky of the art, at the top
  hero: { alignItems: 'center', marginTop: space[24] },
  // A dark red label hanging under the banner, with the gold of its trim
  plaque: {
    marginTop: -space[4],
    paddingVertical: space[4],
    paddingHorizontal: space[12],
    backgroundColor: banner.shade,
    borderWidth: 2,
    borderColor: banner.gold,
  },
  plaqueText: {
    color: banner.light,
    fontSize: fontSize[14],
    fontWeight: '600',
    textAlign: 'center',
  },
  title: { color: colors.brand.primaryLight, fontSize: fontSize[28], fontWeight: '700' },
  // "Começar" alone in the middle of the scenery
  start: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: space[40] },
  startButton: { width: 240 },
  actions: { gap: space[12] },
  // A long step (the code and its three buttons) scrolls inside the panel instead of pushing the banner off
  panelScroll: { flexGrow: 0 },
  // A dark panel under the buttons, so they read over the beach and the rocks
  actionsOverArt: {
    padding: space[16],
    borderRadius: 12,
    backgroundColor: SCENERY_PANEL,
  },
  tagline: { color: colors.text.secondary, fontSize: fontSize[14], textAlign: 'center' },
  legal: { color: colors.text.muted, fontSize: fontSize[12], textAlign: 'center' },
  underline: { textDecorationLine: 'underline' },
});
