import { IconInfoCircle } from '@tabler/icons-react-native';
import { useTranslation } from 'react-i18next';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { STORY_IMAGES } from '@/features/onboarding/story-art';
import { colors, columnWidth, fontSize, radius, size, space } from '@/theme';

type Story = { slug: string; name: string; description: string; themeColor: string };

type CardsProps = {
  stories: readonly Story[];
  selected: string | null;
  onSelect: (slug: string) => void;
  onInfo: (slug: string) => void;
  /** Side by side in rows; otherwise one under the other. */
  grid: boolean;
  /** Cards per row of the grid. */
  columns?: 2 | 3;
};

/** The stories as cards with the scenery, name and one line; "i" opens a longer sample. */
export function StoryCards({ stories, selected, onSelect, onInfo, grid, columns = 3 }: CardsProps) {
  const { t } = useTranslation();
  return (
    <View style={grid ? styles.grid : styles.list}>
      {stories.map((story) => {
        const isSelected = selected === story.slug;
        return (
          <Pressable
            key={story.slug}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${story.name}. ${t(`story.tagline.${story.slug}`, { defaultValue: story.description })}`}
            onPress={() => {
              onSelect(story.slug);
            }}
            style={[
              styles.card,
              grid && (columns === 2 ? styles.cellHalf : styles.cell),
              { borderColor: isSelected ? story.themeColor : colors.border.subtle },
              isSelected && styles.cardSelected,
            ]}
          >
            <View>
              <Image
                source={STORY_IMAGES[story.slug]}
                style={styles.image}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('story.info', { name: story.name })}
                onPress={() => {
                  onInfo(story.slug);
                }}
                style={styles.info}
              >
                <IconInfoCircle size={22} color={colors.text.primary} />
              </Pressable>
            </View>
            <View style={styles.cardText}>
              <Text style={[styles.name, { color: story.themeColor }]}>{story.name}</Text>
              <Text style={styles.description}>
                {t(`story.tagline.${story.slug}`, { defaultValue: story.description })}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The longer text of one story over its scenery. */
export function StoryDetailsModal({
  story,
  onClose,
}: {
  story: Story | undefined;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Modal transparent visible={story !== undefined} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        {story ? (
          <Pressable style={styles.modal} accessibilityViewIsModal>
            <Image
              source={STORY_IMAGES[story.slug]}
              style={styles.modalImage}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
            <View style={styles.modalBody}>
              <Text style={[styles.name, { color: story.themeColor }]}>{story.name}</Text>
              <Text style={styles.description}>
                {t(`story.about.${story.slug}`, { defaultValue: story.description })}
              </Text>
              <Button label={t('story.close')} variant="secondary" onPress={onClose} />
            </View>
          </Pressable>
        ) : null}
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  list: { gap: space[12] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[12] },
  cell: { width: '32%', flexGrow: 1 },
  cellHalf: { width: '48%', flexGrow: 1 },
  card: {
    overflow: 'hidden',
    backgroundColor: colors.bg.surface,
    borderRadius: radius.card,
    borderWidth: 1,
  },
  cardSelected: { borderWidth: 2 },
  // by proportion, so a wide screen does not crop the scenery more than a phone
  image: { width: '100%', height: 'auto', aspectRatio: 12 / 5 },
  info: {
    position: 'absolute',
    right: space[8],
    top: space[8],
    width: size.touchTarget,
    height: size.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.bg.sunken,
    opacity: 0.9,
  },
  cardText: { gap: space[4], padding: space[16] },
  name: { fontSize: fontSize[17], fontWeight: '700' },
  description: { color: colors.text.secondary, fontSize: fontSize[13] },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: space.screenMargin,
    backgroundColor: colors.bg.sunken,
  },
  modal: {
    width: '100%',
    maxWidth: columnWidth,
    alignSelf: 'center',
    overflow: 'hidden',
    borderRadius: radius.lg,
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.strong,
  },
  modalImage: { width: '100%', height: 'auto', aspectRatio: 12 / 5 },
  modalBody: { gap: space[12], padding: space[16] },
});
