import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextStyle,
  View,
} from 'react-native';

import { QuestButton } from '@/components/desktop/quest-button';
import { colors, fontSize, radius, space } from '@/theme';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string | undefined;
  /** Long text: on the web the box can be dragged taller, or enlarged with a button. */
  expandable?: boolean;
};

const COLLAPSED_HEIGHT = 120;
const EXPANDED_HEIGHT = 360;

/** Longest text any field accepts unless it sets a tighter limit of its own. */
export const MAX_INPUT_LENGTH = 500;

export function TextField({ label, error, expandable = false, ...input }: Props) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const resizable = expandable && Platform.OS === 'web';
  return (
    <View style={styles.wrapper}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {resizable ? (
          <QuestButton
            small
            label={expanded ? t('common.shrink') : t('common.expand')}
            onPress={() => {
              setExpanded((value) => !value);
            }}
          />
        ) : null}
      </View>
      <View style={[styles.field, error ? styles.fieldError : null]}>
        <TextInput
          maxLength={MAX_INPUT_LENGTH}
          {...input}
          accessibilityLabel={label}
          placeholderTextColor={colors.text.muted}
          style={[
            styles.input,
            resizable && styles.resizable,
            resizable && { height: expanded ? EXPANDED_HEIGHT : COLLAPSED_HEIGHT },
          ]}
        />
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[4] },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  // web only: the handle in the corner of the box (not part of the native style types)
  resizable: { paddingVertical: space[8], resize: 'vertical' } as TextStyle,
  label: { color: colors.text.secondary, fontSize: fontSize[13], fontWeight: '500' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    backgroundColor: colors.bg.surface,
    borderColor: colors.border.strong,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  fieldError: { borderColor: colors.status.danger },
  input: {
    flex: 1,
    color: colors.text.primary,
    fontSize: fontSize[15],
    paddingHorizontal: space[12],
  },
  error: { color: colors.status.danger, fontSize: fontSize[12] },
});
