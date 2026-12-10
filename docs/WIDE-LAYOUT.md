# Wide layout (browser and tablet)

The app is drawn for a phone. From 700 px wide it switches to a layout of pages under a top bar; from 1100 px, on the web only, it is the desktop board. This page explains how that layout is put together, so a new page or a navigation change follows the same rules.

## Breakpoints

`apps/mobile/src/features/desktop/use-desktop.ts` holds the three hooks every screen uses:

| Hook | True when |
| --- | --- |
| `useDesktop()` | web and width ≥ 1100 |
| `useTablet()` | not desktop and width ≥ 700, on any platform |
| `useWide()` | desktop or tablet: top bar and pages instead of the bottom tabs |

A phone held upright never reaches 700 px, so it keeps the phone layout. The app stays portrait-only on devices.

## Where the pieces live

- `app/_layout.tsx` (`Gate`) decides the layout. When the layout is wide and the first steps are done, it hands the screens a `ShellContext` and wraps the navigator in `DesktopChrome`.
- `components/desktop/desktop-chrome.tsx` renders the **top bar once, above the navigator**. The bar does not unmount when the page changes, so it never flashes, and its search text, avatar and coins stay as they are. The tree has the same shape on a phone (the bar is just not drawn), so crossing a breakpoint does not rebuild the navigator.
- `components/desktop/top-bar.tsx` is the bar. "Novo" asks the board to open its panel through `board-store` (`requestNew`), whatever page is open. The `/` shortcut focuses the field through `features/desktop/search-field.ts`.
- `components/desktop/desktop-shell.tsx` is the page under the bar: the account menu (beside the content on desktop, wrapping tabs on a tablet) and the content, which fades in each time the page comes into view (`components/fade-in.tsx`).
- `components/screen-frame.tsx` is how a stacked screen gets the shell: on a wide layout it hands its title and content to `ShellContext` instead of drawing a back button.
- `components/app-frame.tsx` lists the paths that use the whole window (`FIRST_PATHS` for the first steps, desktop only; `PAGE_PATHS` for the app pages, desktop and tablet). A new page goes in one of them.

## Navigation rules

1. Links inside the wide layout go through `useGo()`. It calls `router.navigate`, which returns to a page that is already in the stack (the board and the profile are tabs of one screen) and adds the page otherwise. Do not use `push`, `replace` or `dismissTo` for these links: `dismissTo('/')` from the profile did nothing because the profile and the board are the same stack screen.
2. The navigator animation is `none` on the wide layout (root stack, tabs and settings stack): the pages swap in place under a bar that does not move, and the content fades in. A phone keeps the platform animations.
3. A page that exists only as a phone screen redirects to the board on a wide layout: `/item/new` and `/item/[id]` (items open in the side panel or the drawer) and the three lists `/dailies`, `/todos` and `/habits` (the board holds them), so a phone URL kept in the history or a window resized past 700 px never shows the phone layout under the desktop bar.
4. The browser back button follows the pages visited, because each link adds a history entry.

## The scenery on a wide strip

The banner strip of the board is wider than the phone picture, so the journey scenery must repeat across it: see rule 6 of `docs/SCENARIOS.md`. A wide canvas of 1400 px is about 900 logical px, more than the 820 px cycle of most scenes.

## Loading and empty states

A page that waits for data shows a skeleton shaped like the content (`SkeletonList` for rows, `SkeletonGrid` for galleries, `SkeletonBlock` for a free area such as the banner) and never a bare spinner. Animations use `NATIVE_DRIVER` from `@/theme`, which is off on the web.

## Checking by hand

`docs/QA.md`, sections "Tablet" and "Web app (/app)". After changing navigation, walk every link of the top bar and of the account menu from every page, then use the browser back button.
