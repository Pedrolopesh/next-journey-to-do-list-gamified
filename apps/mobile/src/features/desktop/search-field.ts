import { type ComponentRef, createRef } from 'react';
import type { TextInput } from 'react-native';

/** The top bar search field, so the board can focus it with the "/" shortcut. */
export const searchField = createRef<ComponentRef<typeof TextInput>>();
