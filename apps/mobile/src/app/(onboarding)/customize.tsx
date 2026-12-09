import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ClassPicker, LookDetails, ReadyLooks } from '@/components/character-sections';
import { CharacterStage } from '@/components/character-stage';
import { OnboardingScreen } from '@/components/onboarding-screen';
import { useSplit } from '@/features/desktop/entry-column';
import { layersOfLook, useCharacterDraft } from '@/features/onboarding/character-draft';
import { space } from '@/theme';

/** Character creation, step 2 (optional): detailed appearance and class. */
export default function CustomizeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const look = useCharacterDraft((state) => state.look);
  const setLook = useCharacterDraft((state) => state.setLook);
  const characterClass = useCharacterDraft((state) => state.characterClass);
  const setCharacterClass = useCharacterDraft((state) => state.setCharacterClass);

  const desktop = useSplit() !== null;
  const footer = (
    <Button
      label={t('character.continue')}
      onPress={() => {
        router.push('/name');
      }}
    />
  );
  const stage = <CharacterStage layers={layersOfLook(look)} />;
  const options = (
    <>
      <LookDetails look={look} onChange={setLook} />
      <ClassPicker value={characterClass} onChange={setCharacterClass} />
    </>
  );

  // Desktop: the character stays on the left while the options are tried on the right
  if (desktop) {
    return (
      <OnboardingScreen wide footer={footer}>
        <View style={styles.columns}>
          <View style={styles.left}>
            {stage}
            <ReadyLooks look={look} onChange={setLook} />
          </View>
          <View style={styles.right}>{options}</View>
        </View>
      </OnboardingScreen>
    );
  }

  return (
    <OnboardingScreen preview={stage} footer={footer}>
      {options}
    </OnboardingScreen>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: space[24] },
  left: { width: 440, gap: space[12] },
  right: { flex: 1, gap: space[16] },
});
