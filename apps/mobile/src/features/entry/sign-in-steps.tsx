import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/back-button';
import { useReduceMotion } from '@/components/pixel-confetti';
import { useCodeStep } from '@/features/auth/code-step';
import { useEmailStep } from '@/features/auth/email-step';
import { colors, fontSize, NATIVE_DRIVER, space } from '@/theme';

/** The sign-in steps of the phone welcome screen, in order. */
export type SignInStep = 'start' | 'options' | 'email' | 'code';

const STEP_IN_MS = 260;

/** Each step's content rises a little into the panel as it replaces the previous one. */
export function StepIn({ children }: { children: ReactNode }) {
  const reduceMotion = useReduceMotion();
  const [value] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  useEffect(() => {
    if (reduceMotion) {
      value.setValue(1);
      return;
    }
    Animated.timing(value, {
      toValue: 1,
      duration: STEP_IN_MS,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [reduceMotion, value]);
  return (
    <Animated.View
      style={[
        styles.step,
        {
          opacity: value,
          transform: [
            { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

function StepHeader({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle: string;
  onBack: () => void;
}) {
  return (
    <>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      </View>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </>
  );
}

/** Email step inside the panel: the keyboard opens at once, Enter sends. */
export function EmailPanel({ onBack, onSent }: { onBack: () => void; onSent: () => void }) {
  const { t } = useTranslation();
  const { field, action } = useEmailStep({ onSent, autoFocus: true });
  return (
    <StepIn>
      <StepHeader
        title={t('entry.email.title')}
        subtitle={t('entry.email.intro')}
        onBack={onBack}
      />
      {field}
      {action}
    </StepIn>
  );
}

/** Code step inside the panel; "another email" goes back with the address still filled in. */
export function CodePanel({ email, onBack }: { email: string; onBack: () => void }) {
  const { t } = useTranslation();
  const { field, actions } = useCodeStep({ email, onOtherEmail: onBack });
  return (
    <StepIn>
      <StepHeader
        title={t('entry.code.title')}
        subtitle={t('entry.code.intro', { email })}
        onBack={onBack}
      />
      {field}
      <View style={styles.actions}>{actions}</View>
    </StepIn>
  );
}

const styles = StyleSheet.create({
  step: { gap: space[12] },
  header: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  title: { flex: 1, color: colors.text.primary, fontSize: fontSize[20], fontWeight: '700' },
  subtitle: { color: colors.text.secondary, fontSize: fontSize[14] },
  actions: { gap: space[8] },
});
