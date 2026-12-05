import { IconVolume, IconVolumeOff } from '@tabler/icons-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { colors, size } from '@/theme';

import { useAudioStore } from './audio-store';

/** Small mute icon for the screen before sign-in, where there are no settings yet. */
export function MusicToggle() {
  const { t } = useTranslation();
  const musicOn = useAudioStore((state) => state.musicOn);
  const setMusicOn = useAudioStore((state) => state.setMusicOn);
  const Icon = musicOn ? IconVolume : IconVolumeOff;
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: musicOn }}
      accessibilityLabel={t('audio.music')}
      onPress={() => {
        setMusicOn(!musicOn);
      }}
      style={styles.toggle}
    >
      <Icon size={20} color={colors.text.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toggle: {
    alignSelf: 'flex-end',
    alignItems: 'center',
    justifyContent: 'center',
    width: size.touchTarget,
    height: size.touchTarget,
  },
});
