import { Platform } from 'react-native';

/** The browser has no native animation module: there the animations run in JavaScript. */
export const NATIVE_DRIVER = Platform.OS !== 'web';
