import {
  type ComponentProps,
  type ComponentRef,
  forwardRef,
  type ReactNode,
  useState,
} from 'react';
import { StyleSheet, TextInput, View, type ViewStyle } from 'react-native';

import { colors, ledge } from '@/theme';

type Props = ComponentProps<typeof TextInput> & { icon?: ReactNode; box?: ViewStyle };

/** Text field of the desktop layout, drawn like the buttons; the gold edge marks where one types. */
export const QuestInput = forwardRef<ComponentRef<typeof TextInput>, Props>(function QuestInput(
  { icon, box, ...props },
  ref,
) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.box, ledge(colors.brand.primary, false), focused && styles.focused, box]}>
      {icon}
      <TextInput
        {...props}
        ref={ref}
        // the pixel font only on the placeholder: typed text stays easy to read
        style={[styles.input, !props.value && styles.empty]}
        placeholderTextColor={colors.text.muted}
        onFocus={(event) => {
          setFocused(true);
          props.onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          props.onBlur?.(event);
        }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.base,
  },
  focused: { borderColor: colors.brand.gold },
  input: {
    flex: 1,
    minWidth: 0,
    height: 32,
    color: colors.text.primary,
    fontSize: 14,
    // the field draws its own focus
    outlineStyle: 'none' as never,
  },
  empty: { fontFamily: 'PixelifySans_500Medium' },
});
