/** Stand-in for expo-router: stories draw components, there is no navigator. */
import { createElement, type ReactNode } from 'react';

const router = {
  push: () => undefined,
  replace: () => undefined,
  navigate: () => undefined,
  back: () => undefined,
  canGoBack: () => true,
  dismissTo: () => undefined,
};

export const useRouter = () => router;
export const usePathname = () => '/';
export const useNavigation = () => ({ setOptions: () => undefined });
export const useLocalSearchParams = () => ({});
export const useFocusEffect = (effect: () => void | (() => void)) => {
  effect();
};
export const Redirect = () => null;
export const Link = ({ children }: { children?: ReactNode }) =>
  createElement('span', null, children);
export { router };
