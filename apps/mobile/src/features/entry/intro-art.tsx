import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useReduceMotion } from '@/components/pixel-confetti';
import { useAudioStore } from '@/features/audio/audio-store';
import { log } from '@/logging';

import { useIntroStore } from './intro-store';

const intro = require('../../../assets/intro/entry-intro.mp4') as number;
/** The last frame of the video: what stays on screen once it ends. */
const still = require('../../../assets/intro/entry-still.jpg') as number;

/** The video lasts 8 s; past this the buttons come anyway, in case it never starts. */
const SAFETY_MS = 11000;

function IntroVideo({ fit }: { fit: 'cover' | 'contain' }) {
  const finish = useIntroStore((state) => state.finish);
  const musicOn = useAudioStore((state) => state.musicOn);
  // A browser only autoplays a muted video: there the jungle loop starts after the first touch
  const silent = !musicOn || Platform.OS === 'web';
  const player = useVideoPlayer(intro, (created) => {
    // The video carries its own jungle sound; the music waits until it ends
    created.muted = silent;
    created.loop = false;
  });
  useEffect(() => {
    Object.assign(player, { muted: silent });
  }, [player, silent]);
  useEventListener(player, 'playToEnd', finish);
  useEventListener(player, 'statusChange', ({ status, error }) => {
    // On the web the element only exists after the first render: play once it can
    if (status === 'readyToPlay') {
      player.play();
      return;
    }
    if (status !== 'error') return;
    log.warn('entry.intro_failed', { message: error?.message ?? 'unknown' });
    finish();
  });
  useEffect(() => {
    player.play();
    const timer = setTimeout(finish, SAFETY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [player, finish]);
  return (
    <VideoView
      player={player}
      style={styles.fill}
      contentFit={fit}
      nativeControls={false}
      playsInline
      allowsPictureInPicture={false}
      testID="entry-intro-video"
    />
  );
}

/**
 * The entry art: the walk through the jungle up to the worlds, once per launch, then its last frame
 * held still. `cover` fills the phone screen; `contain` keeps the whole picture on the desktop side,
 * over a dimmed copy of the still that fills the rest. A tap skips the video.
 */
export function IntroArt({ fit }: { fit: 'cover' | 'contain' }) {
  const { t } = useTranslation();
  const ended = useIntroStore((state) => state.ended);
  const finish = useIntroStore((state) => state.finish);
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (reduceMotion) finish();
  }, [reduceMotion, finish]);

  return (
    <View style={styles.fill} testID="entry-intro">
      {fit === 'contain' ? (
        <Image
          source={still}
          style={[styles.fill, styles.dimmed]}
          resizeMode="cover"
          blurRadius={12}
          accessibilityIgnoresInvertColors
        />
      ) : null}
      <Image
        source={still}
        style={styles.fill}
        resizeMode={fit}
        accessibilityIgnoresInvertColors
        testID="entry-intro-still"
      />
      {ended ? null : (
        <>
          <IntroVideo fit={fit} />
          <Pressable
            style={styles.fill}
            onPress={finish}
            accessibilityRole="button"
            accessibilityLabel={t('entry.skipIntro')}
            testID="entry-intro-skip"
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The explicit size matters on the web, where an image keeps its own size without it
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  dimmed: { opacity: 0.45 },
});
