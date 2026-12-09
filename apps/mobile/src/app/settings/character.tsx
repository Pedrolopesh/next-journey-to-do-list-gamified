import type { CharacterLayers } from '@nextjourney/contracts';
import { IconChevronLeft } from '@tabler/icons-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { putCharacter } from '@/api/endpoints';
import { toApiError } from '@/api/errors';
import { queryKeys, showNextPending, useMe } from '@/api/queries';
import { CharacterForm } from '@/components/character-form';
import { CharacterStage } from '@/components/character-stage';
import { ScreenFrame } from '@/components/screen-frame';
import { playSfx } from '@/features/audio/sfx';
import { useShell } from '@/features/desktop/shell-context';
import { useTablet } from '@/features/desktop/use-desktop';
import { toast } from '@/features/feedback/toast-store';
import { characterLayers } from '@/features/qg/character-layers';
import { colors, ledge, radius, size, space } from '@/theme';

/** Edit the character (RF-37). Achievement cosmetics show up unlocked here. */
export default function EditCharacterScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const page = useShell() !== null;
  // A tablet is too narrow for the scene beside the options: it stays on top of them
  const tablet = useTablet();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<CharacterLayers | null>(null);

  const stage = <CharacterStage layers={preview ?? characterLayers(me?.character ?? null)} />;
  const form = (
    <CharacterForm
      {...(page && !tablet ? { stage } : {})}
      initial={me?.character ?? null}
      submitLabel={t('character.save')}
      submitting={saving}
      error={error}
      onPreview={setPreview}
      onSubmit={(character) => {
        setSaving(true);
        setError(null);
        putCharacter(character)
          .then(async () => {
            await queryClient.invalidateQueries({ queryKey: queryKeys.me });
            // the class picks passages of the chapters already read
            void queryClient.invalidateQueries({ queryKey: queryKeys.timeline });
            void showNextPending(queryClient);
            playSfx('confirm');
            toast.success(t('character.saved'));
            router.back();
          })
          .catch((cause: unknown) => {
            const message = toApiError(cause)?.message ?? t('character.saveFailed');
            setError(message);
            toast.error(message);
          })
          .finally(() => {
            setSaving(false);
          });
      }}
    />
  );

  if (page) {
    return (
      <ScreenFrame title={t('profile.customize')}>
        {tablet ? stage : null}
        {form}
      </ScreenFrame>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Edge-to-edge banner at the top, as on the Home: the options scroll below */}
      <View>
        {stage}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => {
            router.back();
          }}
          style={({ pressed }) => [styles.back, ledge(colors.brand.primary, pressed)]}
        >
          <IconChevronLeft size={22} color={colors.text.primary} strokeWidth={2} />
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={styles.form}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {form}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.base },
  form: { padding: space.screenMargin, paddingBottom: 40, gap: space[12] },
  back: {
    position: 'absolute',
    top: space[8],
    left: space[8],
    width: size.touchTarget,
    height: size.touchTarget,
    borderRadius: radius.sm,
    borderColor: colors.border.strong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 15, 25, 0.55)',
  },
});
