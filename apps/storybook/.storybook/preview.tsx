import '@/i18n';

import type { Preview } from '@storybook/react-native-web-vite';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true },
    options: { storySort: { order: ['Foundations', 'Components', 'Layout'] } },
  },
  decorators: [
    (Story) => (
      <View style={styles.canvas}>
        <Story />
      </View>
    ),
  ],
};

const styles = StyleSheet.create({
  canvas: { minHeight: '100vh' as unknown as number, padding: 24, backgroundColor: colors.bg.base },
});

export default preview;
