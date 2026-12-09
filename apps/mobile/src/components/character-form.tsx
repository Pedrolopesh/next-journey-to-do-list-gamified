import {
  type Character,
  type CharacterClass,
  type CharacterLayers,
  characterSchema,
  type LpcLook,
} from '@nextjourney/contracts';
import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { ClassPicker, LookDetails, ReadyLooks } from '@/components/character-sections';
import { toast } from '@/features/feedback/toast-store';
import { DEFAULT_LOOK, legacyHair, legacySkin } from '@/features/qg/options';
import { colors, fontSize, space } from '@/theme';

const DEFAULT_OUTFIT = 'tunic-purple';

type Props = {
  initial: Character | null;
  submitLabel: string;
  submitting: boolean;
  error: string | null;
  onSubmit: (character: Character) => void;
  /** Reports each appearance change so the preview (banner) shows the combination. */
  onPreview?: (character: CharacterLayers) => void;
  /** Desktop: the preview given here stays on the left while the options are tried on the right. */
  stage?: ReactNode;
};

/**
 * Character editing (Profile → "Personalizar personagem"): ready-made looks, details and class in
 * one scrolling form; the name is kept as it was. The onboarding uses the same sections, split over three screens.
 */
export function CharacterForm({
  initial,
  submitLabel,
  submitting,
  error,
  onSubmit,
  onPreview,
  stage,
}: Props) {
  const { t } = useTranslation();
  const [look, setLook] = useState<LpcLook>(initial?.look ?? DEFAULT_LOOK);
  const [characterClass, setCharacterClass] = useState<CharacterClass | null>(
    initial?.characterClass ?? null,
  );
  const [formError, setFormError] = useState<string | null>(null);
  // Failed validation also notifies by toast, so the button never "does nothing"
  useEffect(() => {
    if (formError) toast.error(formError);
  }, [formError]);

  const outfit = initial?.outfit ?? DEFAULT_OUTFIT;
  const accessory = initial?.accessory;
  const layersFor = (nextLook: LpcLook): CharacterLayers => ({
    skin: legacySkin(nextLook.skin),
    hair: legacyHair(nextLook.hair),
    outfit,
    ...(accessory ? { accessory } : {}),
    look: nextLook,
  });

  const applyLook = (next: LpcLook): void => {
    setLook(next);
    onPreview?.(layersFor(next));
  };

  const submit = (): void => {
    setFormError(null);
    const parsed = characterSchema.safeParse({
      // The name is changed in the profile, not here: it stays as it was
      name: initial?.name ?? '',
      title: initial?.title ?? 'Aventureiro',
      ...(characterClass ? { characterClass } : {}),
      ...layersFor(look),
    });
    if (!parsed.success) {
      setFormError(t('character.invalid'));
      return;
    }
    onSubmit(parsed.data);
  };

  const looks = <ReadyLooks look={look} onChange={applyLook} title={t('character.editTitle')} />;
  const details = (
    <>
      <LookDetails look={look} onChange={applyLook} />
      <ClassPicker value={characterClass} onChange={setCharacterClass} />
      {(formError ?? error) ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {formError ?? error}
        </Text>
      ) : null}
      <Button label={submitLabel} onPress={submit} loading={submitting} />
    </>
  );

  if (stage) {
    return (
      <View style={styles.columns}>
        <View style={styles.left}>
          {stage}
          {looks}
        </View>
        <View style={styles.right}>{details}</View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {looks}
      {details}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space[16] },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: space[24] },
  left: { width: 420, gap: space[12] },
  right: { flex: 1, gap: space[16] },
  error: { color: colors.status.danger, fontSize: fontSize[13] },
});
