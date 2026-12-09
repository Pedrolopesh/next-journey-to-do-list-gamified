import { type Href, usePathname, useRouter } from 'expo-router';

/**
 * Navigation between the desktop pages: from the board a page is stacked on it, and from one page
 * to another it takes its place, so the stack never grows with each click on the top bar.
 */
export function useGo(): (href: Href) => void {
  const router = useRouter();
  const path = usePathname();
  return (href) => {
    if (href === path) return;
    if (href === '/') router.dismissTo('/');
    // the profile is a tab, like the board: replacing it would remove the board underneath
    else if (path === '/' || path === '/profile') router.push(href);
    else router.replace(href);
  };
}
