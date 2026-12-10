import { type Href, usePathname, useRouter } from 'expo-router';

/**
 * Navigation between the pages of the wide layout. `navigate` goes back to the page when it is
 * already in the stack (the board, the profile tab) and adds it otherwise, so every link of the
 * top bar works from any page and the browser's back button follows the visited pages.
 */
export function useGo(): (href: Href) => void {
  const router = useRouter();
  const path = usePathname();
  return (href) => {
    if (href === path) return;
    router.navigate(href);
  };
}
