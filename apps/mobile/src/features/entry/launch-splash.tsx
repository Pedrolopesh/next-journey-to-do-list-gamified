import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { useMe } from '@/api/queries';
import { useSessionStore } from '@/auth/session-store';
import { useReduceMotion } from '@/components/pixel-confetti';
import { useWide } from '@/features/desktop/use-desktop';
import { NATIVE_DRIVER } from '@/theme';

import { IntroArt } from './intro-art';
import { useIntroStore } from './intro-store';

/** Each half of the exit lasts as long as a chapter change in the banner: the video goes to black, then the app comes in. */
export const SPLASH_FADE_MS = 500;
/** The splash never keeps the app waiting for the profile longer than this after the video. */
export const SPLASH_WAIT_MS = 6000;

type Launch = 'pending' | 'signedIn' | 'signedOut';

/**
 * The entry video as the splash of a launch with a session. Without a session the same video plays on
 * the welcome screen. Once the video ended and the profile is loaded, it fades to black and then the app
 * fades in, like a chapter change. Plays once per launch.
 */
export function LaunchSplash() {
  const status = useSessionStore((state) => state.status);
  const ended = useIntroStore((state) => state.ended);
  const me = useMe();
  // Offline or failed: the app behind has its own states, so the splash leaves anyway
  const answered = !me.isPending || me.fetchStatus === 'paused' || me.isError;
  const [waitedLong, setWaitedLong] = useState(false);
  const loaded = answered || waitedLong;
  const reduceMotion = useReduceMotion();
  const wide = useWide();
  const [video] = useState(() => new Animated.Value(1));
  const [cover] = useState(() => new Animated.Value(1));
  const [launch, setLaunch] = useState<Launch>('pending');
  const [gone, setGone] = useState(false);

  // Decided once, when the session is known: a sign-in made later on the welcome screen has no splash
  if (launch === 'pending' && status !== 'loading') {
    setLaunch(status === 'signedIn' ? 'signedIn' : 'signedOut');
  }

  // The session dropped in the middle of the video: no splash for the sign-in that follows
  if (launch === 'signedIn' && status !== 'signedIn') setLaunch('signedOut');

  useEffect(() => {
    if (!ended || answered) return;
    const timer = setTimeout(() => {
      setWaitedLong(true);
    }, SPLASH_WAIT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [ended, answered]);

  const leave = launch === 'signedIn' && status === 'signedIn' && ended && loaded;
  // With reduce motion there is no fade: the app shows at once
  const leaving = leave && !reduceMotion;
  useEffect(() => {
    if (!leaving) return;
    const exit = Animated.sequence([
      Animated.timing(video, {
        toValue: 0,
        duration: SPLASH_FADE_MS,
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.timing(cover, {
        toValue: 0,
        duration: SPLASH_FADE_MS,
        useNativeDriver: NATIVE_DRIVER,
      }),
    ]);
    exit.start(({ finished }) => {
      if (finished) setGone(true);
    });
    return () => {
      exit.stop();
    };
  }, [leaving, video, cover]);

  if (launch !== 'signedIn' || status !== 'signedIn' || gone || (leave && reduceMotion))
    return null;

  return (
    <Animated.View
      style={[styles.fill, styles.black, { opacity: cover }]}
      pointerEvents={leaving ? 'none' : 'auto'}
      accessibilityViewIsModal
      testID="launch-splash"
    >
      <Animated.View style={[styles.fill, { opacity: video }]}>
        <IntroArt fit={wide ? 'contain' : 'cover'} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  black: { backgroundColor: '#000000' },
});
