import { Image, StyleSheet } from 'react-native';

import { colors } from '@/theme';

// The last frame of the intro video: the hero with the worlds behind
const still = require('../../../assets/intro/entry-still.jpg') as number;

/** Dark panel that keeps text and fields readable over the scenery. */
export const SCENERY_PANEL = 'rgba(18, 18, 42, 0.86)';

/** The entry wallpaper (hero and map) behind the screens before the app itself. */
export function EntryScenery() {
  return (
    <Image
      source={still}
      style={styles.fill}
      resizeMode="cover"
      accessibilityIgnoresInvertColors
      testID="entry-scenery"
    />
  );
}

const styles = StyleSheet.create({
  // Width and height too: on the web an image without them takes the picture's own size
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: colors.bg.base,
  },
});
