import type { PixelArtName } from '@/components/pixel-art-data';

export type TourRoute = '/' | '/dailies' | '/profile';

export type TourStep = {
  /** Texts live under `tour.<key>.title` and `tour.<key>.text`. */
  key: string;
  art: PixelArtName;
  /** Tab the step lives in; the tour goes there when the step opens. */
  route: TourRoute;
  /** Element lit on the screen, registered with `useTourTarget`. */
  target?: string;
  /** Or neighbouring tabs of the bar, by position (0 is the first). */
  tabs?: number[];
};

/** The two steps of the Home come first, so the tour does not come back to it at the end. */
export const TOUR_STEPS: TourStep[] = [
  { key: 'exp', art: 'story', route: '/', target: 'exp' },
  { key: 'hq', art: 'scenery', route: '/', target: 'hq' },
  { key: 'menu', art: 'dailies', route: '/', tabs: [1, 2, 3] },
  { key: 'create', art: 'tasks', route: '/dailies', target: 'fab-daily' },
  { key: 'profileTab', art: 'character', route: '/dailies', tabs: [4] },
  { key: 'profileLinks', art: 'trophy', route: '/profile', target: 'profile-links' },
];

/** The desktop board holds everything on one page, so its tour never leaves it. */
export const DESKTOP_TOUR_STEPS: TourStep[] = [
  { key: 'exp', art: 'story', route: '/', target: 'exp' },
  { key: 'hq', art: 'scenery', route: '/', target: 'hq' },
  { key: 'desktopMenu', art: 'dailies', route: '/', target: 'desktop-columns' },
  { key: 'desktopCreate', art: 'tasks', route: '/', target: 'desktop-new' },
  { key: 'desktopLinks', art: 'trophy', route: '/', target: 'desktop-links' },
];

/** The tablet board: same page and targets, with texts for a touch screen. */
export const TABLET_TOUR_STEPS: TourStep[] = DESKTOP_TOUR_STEPS.map((step) =>
  step.key === 'desktopMenu' || step.key === 'desktopCreate'
    ? { ...step, key: step.key.replace('desktop', 'tablet') }
    : step,
);
