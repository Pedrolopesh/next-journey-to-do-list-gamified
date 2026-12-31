# Lessons learned

Problems that already happened and were fixed. Before delivering a change, walk the list and say, for each item that applies, whether it passed. When something new goes wrong and is fixed, add it here with the check that catches it.

## 1. Scenery objects popping into the picture

- **What happened:** on the wide board banner (about 900 logical px, wider than the 820 to 1900 px scenery cycle) objects were drawn once per cycle and appeared in the middle of the strip, near the character. The city bus did the same.
- **Rule:** anything that scrolls with the scenery is drawn for every repetition (`scrolledAll`), never once per cycle. New objects enter from an edge.
- **Check:** `scenes/draw.test.ts`, `scenes/city-street.test.ts` and `scenes/wide-journey.test.ts` run at 390, 915 and 1400 px. For a new scene or prop, capture consecutive frames of the wide banner and confirm nothing appears inside the picture.

## 2. Music must follow the scenery

- **What happened:** the theme played with a saved story. Causes: the manifest address was rejected when it was a same-origin path (the web app), the theme played while the session or the profile was still loading, and the theme was the fallback while a track downloaded.
- **Rule:** the theme plays only when there is no saved scenery. With a scenery, or while the session, the profile or its track is loading, the music waits or keeps the previous track. A preview wins while a screen is showing one.
- **Check:** `background-music.test.tsx`, `manifest.test.ts`; on the web app confirm in the network panel that only the track of the story is requested. Locally the dev server needs `AUDIO_MANIFEST_SOURCE` (see `.env.example`).

## 3. Code in English

- **What happened:** Portuguese file names, comments, test titles and log messages were left in the lab, the contracts and the configs.
- **Rule:** names, file names, comments, test titles, commit and PR text and log messages are English. Only user-facing copy is Portuguese (the i18n file, the public site, the lab screens). `scripts/check-hygiene.sh` blocks new Portuguese comments, but not names or titles: look at those in the diff.

## 4. A refresh error is not a rejected token

- **What happened:** a 429, a 5xx or a dropped connection on the token refresh signed the person out.
- **Rule:** only 400, 401 and 403 end the session; anything else keeps it.
- **Check:** `api/http.test.ts`. A full-page reload loop can hit the refresh rate limit: wait between batches.

## 5. Wide layout navigation

- **What happened:** the top bar flashed between pages, "Quadro" from the profile did nothing, story change was the phone layout, phone list URLs showed under a clipped bar.
- **Rule:** the top bar sits above the navigator; navigate with `router.navigate`; routes that only exist for phones (`/dailies`, `/todos`, `/habits`, `/item/*`) redirect to the board on wide layouts; loading uses skeletons, not spinners.
- **Check:** walk every link from every page at 1440, 834 and 390 px, plus the browser back button, and read the browser console. See `docs/WIDE-LAYOUT.md`.

## 6. Local web depends on the branch that built the banner

- **What happened:** building the web on another branch overwrote the generated banner the local app uses, and an old bug seemed to come back.
- **Rule:** the banner in `apps/mobile/assets/banner` is generated from `apps/web`. After switching branches, rebuild it (`pnpm run build` in `apps/web`) before validating.

## 7. Verify with the real configuration

- **What happened:** a missing environment variable silently fell back to a default (the theme, the phone layout), so tests passed while the real behavior was wrong.
- **Rule:** when a feature depends on configuration, run it once with the configuration the real build has and look at the result (network, screen). Say what was and was not verified.

## 8. Pull requests

- Short descriptions with the five sections, no accents in the title or body, no tool attribution; about 1,500 characters at most.
- Planning notes, plan B ideas and backlog items go to the task tracker, not to the repository.
- Web pull requests deploy the site when merged: merge only with the owner's go-ahead.

## 9. Tests that hang or slow the pipeline

- **What happened:** the default query cache timer kept Jest alive after the last test (pre-push took about 5 minutes).
- **Rule:** tests that create a query client use `createTestQueryClient()` (`src/test-support/query-client.ts`).

## 10. Build output inside a linted package

- **What happened:** after a local site build copied the Storybook bundle into `apps/web/dist-lab/storybook`, the web lint read the minified bundle and failed with thousands of errors.
- **Rule:** every folder that receives build output is ignored by the lint of its package (`globalIgnores` in the package `eslint.config.js`).
- **Check:** run `pnpm --filter @nextjourney/web lint` after a full local site build (`pnpm run build:lab` plus `node scripts/copy-storybook.mjs`).

## 11. Hidden overlays on top of a native video

- **What happened:** the welcome banner and the start button sat over the intro video with opacity 0 and showed on the phone during the whole video, while the web hid them.
- **Rule:** content that must not appear until a step ends is not rendered until then (`{ended ? ... : null}`); opacity alone is not a reliable hide over native views.
- **Check:** `apps/mobile/src/features/entry/__tests__/welcome-intro.test.tsx` asserts the banner, start button and actions are absent while the video plays.

## 12. A tablet is not a stretched phone

- **What happened:** on an iPad the entry showed a phone-sized column with dark bands on both sides, the reminders step lost its form in that column, and the board left an empty band under its lists. The store pictures taken from it looked unfinished.
- **Rule:** follow `docs/WIDE-LAYOUT.md`, "Rules for any screen that runs on a tablet": every entry route is in `FIRST_PATHS`, lists use the window height, and the store pictures come from the build under review.
- **Check:** `apps/mobile/src/components/__tests__/app-frame-paths.test.tsx` (every sign-in and onboarding route is listed), `apps/mobile/src/features/desktop/__tests__/use-desktop.test.tsx` (the width rule), and a walk on the iPad simulators at 744, 834 and 1032 points.

## 13. A canvas is measured again when its area changes

- **What happened:** the scenery strip of the desktop board showed the character, the moon and the clouds stretched sideways. The canvas was measured only when the scene was created or shown, so widening the window or a late layout scaled the old picture to the new width.
- **Rule:** anything drawn on a canvas observes the size of its own element (`ResizeObserver`), then resizes and redraws, also while the animation is paused.
- **Check:** `apps/web/src/qg/scene.test.ts`, "area size". When the banner changes, open it at 390x220 and widen it to a low strip (for example 2528x200): circles stay round.

## 14. Gesture components need the gesture root view

- **What happened:** the swipe actions on list rows passed every unit test, because the tests replace the swipeable row with a mock, but the app in development threw "GestureDetector must be used as a descendant of GestureHandlerRootView" on every list screen. In a release build the same gap makes the gestures silently not work.
- **Rule:** the root layout wraps the whole app in `GestureHandlerRootView`; any screen that uses `react-native-gesture-handler` components relies on it.
- **Check:** `apps/mobile/src/app/__tests__/root-layout.test.tsx` asserts the root view is there. When a new gesture component appears, open its screen in the app (Expo Go or a build), not only in tests.

## 15. The side a swipe reports is where the row went

- **What happened:** dragging a list row with the finger to the left, which should only show "edit" and "delete", completed the item. The swipe library reports the side the row moved to, and the code read it as the side of the panel. The buttons also looked cut and as rounded as the card, because the panel was uncovered by the row instead of coming out with it.
- **Rule:** a gesture callback is tested with the direction the library really sends, and a swipe panel moves together with the row and keeps its own shape, apart from the row by a gap.
- **Check:** `apps/mobile/src/components/__tests__/swipe-row.test.tsx` calls `onSwipeableOpen` with both directions. For the look, drag a row in a browser with real mouse events (left, right, back, tap on each button) and read the screenshots.

## 16. Lint must not read the temporary files of a build

- **What happened:** the `check` job on `main` failed at random with `ENOENT ... tsup.config.bundled_<id>.mjs`. Turbo runs `lint` and `build` of the same package at the same time; `tsup` writes a bundled copy of its config next to it and deletes it, and `eslint .` listed the file before it was gone. A failed `check` also skips the dev deploy, so a merged fix was never validated on dev.
- **Rule:** the shared ESLint config ignores the temporary files that build tools write next to their config (`*.config.bundled_*` for tsup, `*.config.*.timestamp-*` for Vite).
- **Check:** `packages/eslint-config/common.js`; run `pnpm exec turbo run lint build --force` and look for `ENOENT` in the lint output.

## 17. A new public page must pass the site's sign-in

- **What happened:** the API documentation grew from one page into several under `/developers/`, but the hosted site only lets visitors through the paths listed in `apps/web/admin/gate.ts`. Every new docs page would have sent visitors to the admin sign-in, while the local build and the tests of the pages passed.
- **Rule:** a page emitted for the public site is listed as public in the gate in the same change.
- **Check:** `apps/web/src/legal-pages.test.ts` ("hosted site") runs every page from `publicPages()` through `isPublic`.
