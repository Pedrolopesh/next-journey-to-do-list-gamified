# Tests: how Next Journey protects itself from regressions

The app is native (React Native). Each test layer covers a kind of error, and they all run from the cheapest to the most expensive.

| Layer                       | Tool                          | What it protects                                                                                                                       | Where it runs                                         |
| --------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 1. Game rules (pure)        | Vitest                        | EXP, coins, undo, the criterion of each achievement, streaks                                                                           | local and CI (`pnpm run test`)                        |
| 2. App components           | Jest + Testing Library        | buttons, empty states, the achievement modal, the notice queue                                                                         | local and CI                                          |
| 3. Catalog contract         | Vitest                        | the number in each achievement text is the one in the rule; the lab says the same                                                      | local and CI                                          |
| 4. API end to end           | Vitest + Supertest + Postgres | real business rules in the database: check, undo, EXP only once, one modal per action, history, isolation between users                | local and CI (`pnpm --filter @nextjourney/api test:e2e`) |
| 5. App interface            | **Maestro**                   | the real app on an emulator: sign in, onboarding, create, check, gallery, history                                                      | local (`pnpm --filter @nextjourney/mobile test:ui`) and in CI (`UI tests` workflow, on every push to `main` that touches the app, the API or the shared packages, and by hand) |

## Retroactive regression

A new game rule comes with a new test **and** the old tests keep running. Layer 4 recreates the usage scenario (new user, days passing through the fake clock) on every run, so any change that breaks an old rule fails at once. Layer 5 repeats the user journey to catch what the others do not see: a covered button, cut-off text, a double modal.

## Why Maestro and not Playwright

Playwright automates **browsers**. Next Journey is a native app with a WebView; in the browser it is not the same app (no SecureStore, no gestures, no WebView, no native canvas banner). Maestro runs on the Android emulator and the iOS simulator, with the real app, and the flows are short YAML files that go into Git. The heavy alternatives (Detox, Appium) need a dedicated test build and much more code. Playwright is still useful for one thing: the lab page (web), if we ever want a visual capture of it.

## Running the interface (Maestro)

Prerequisites, once:

- Java 17 or later (`java -version`).
- Maestro (`~/.maestro/bin/maestro --version`). Official installation: <https://docs.maestro.dev/getting-started/installing-maestro/macos>. The Homebrew package called just `maestro` is a different product; the right one is `mobile-dev-inc/tap/maestro`.
- An Android emulator **or iOS simulator** open with the development app installed, Metro running and the API up (`PORT=3010 HOST=0.0.0.0`). The flows pass on iOS (6 of 6 on the iPhone 16 Pro simulator); the first five also passed on the 720x1280 Small_Phone Android emulator.
- Android emulator: it can run without a window (`emulator -avd Small_Phone -no-window -no-snapshot -gpu swiftshader_indirect`). Use 3-button navigation (`adb shell cmd overlay enable com.android.internal.systemui.navbar.threebutton`): with gesture navigation, Maestro's swipe near the bottom edge goes back to the home screen. Forward the ports with `adb reverse tcp:8081 tcp:8081` and `adb reverse tcp:3010 tcp:3010`, install the development APK and open the app through the Metro link; on the first open tap "Continue" in the developer menu. Only one device open at a time (iOS or Android), because Maestro picks the device by itself.
- On the iOS simulator, start Metro pointing at the local API (`EXPO_PUBLIC_API_URL=http://localhost:3010 pnpm --filter @nextjourney/mobile exec expo start --dev-client`) and open the app through the Metro link; the app `.env` may be pointing to another environment.

Command:

```bash
pnpm --filter @nextjourney/mobile test:ui
```

The `apps/mobile/scripts/ui-tests.mjs` script creates a new test account in the API on every run (random email and code, only in memory; nothing stays in the repository), confirms its email straight in the local database (`apps/api/prisma/confirm-test-email.ts`) and saves a known sign-in code (`apps/api/prisma/set-test-code.ts`); both utilities refuse a non-local database. The app signs in by code; To run only some flows (the sign-in one always goes first, because it logs into the new account; the following flows depend on the previous ones, so always run them in sequence from 00, without skipping):

```bash
UI_FLOW=.maestro/flows/00-sign-in-and-onboarding.yaml,.maestro/flows/01-create-and-check-task.yaml \
  pnpm --filter @nextjourney/mobile test:ui
```

## Interface tests in CI (`ui-tests.yml`)

- Runs on every push to `main` that touches `apps/mobile`, `apps/api` or `packages`, and by hand from the Actions tab. A push run uses the defaults (all flows, in order); a manual run can select a comma-separated list of flow files. Concurrency cancels an older run of the same ref.
- Everything is local to the job: a PostgreSQL database and the API run on the runner, the seed is applied before the API starts, and the database, the sign-in secret and the disposable account are created for the run and discarded with it. No secrets and no cloud credentials are involved; the only permission is `contents: read`.
- It uses the development build served by a Metro server started on the runner, not a release bundle: a release bundle refuses a plain http API address on purpose, while the development build allows it. The plain http address exists only in the generated Android project of this job, never in a store build. The helper `scripts/ui-tests-ci.sh` installs the debug APK, forwards the Metro port, opens the app through the Metro link and dismisses the developer menu introduction once, outside the flows.
- The sign-in code is stored directly in the disposable database by the same script developers run locally, which refuses any non-local API or database. The Maestro download is pinned by version and checked against a pinned SHA-256 before use.
- When a flow fails, the helper keeps a screenshot of the emulator, the Android log and the foreground activity, and the workflow uploads them with the Maestro report, the API log and the Metro log, kept for three days.
- Runs take roughly 30 to 40 minutes, and a push run starts a 60 minute job.

## Flows (`apps/mobile/.maestro/flows`)

| Flow                         | What it checks                                                                                  |
| ---------------------------- | ----------------------------------------------------------------------------------------------- |
| 00 sign in and onboarding    | old session, tutorial, character, story; **one** pending achievement at a time                  |
| 01 create and check a task   | difficulty selector with stars and the X button, modal after creating, EXP and coins in the API |
| 02 uncheck                   | the EXP stays and the coins decrease (the undo rule)                                            |
| 03 gallery                   | tracks, new goals, progress coming from the server, the detail of an achievement                |
| 04 history and empty state   | notice at the bottom of Tasks, history, undo, empty state                                       |
| 05 legal documents         | the Terms of Use and the Privacy Policy open from the settings with the text served by the API |

Conventions:

- Texts and labels come from `pt-BR.json`; the flow uses the same text the user sees. If the text changes, adjust the flow.
- Notices that vanish in a few seconds (toast) are not checked on screen; the flow checks the state in the API (`.maestro/scripts/check-player.js`).
- Android and iOS read the screen differently: on iOS the tab shows as `Perfil, tab, 5 of 5`, the item or achievement card is a single label (`Abrir <title>`, `<name>. <description> bloqueada`) and a field's label does not receive focus. That is why the flows use expressions (`Perfil(, tab.*)?`, `.*Pagar a conta de luz.*`) and, where behavior differs, `when: platform:` (`subflows/tap-field.yaml`, `subflows/back.yaml`). A new flow must pass on both.
- On a small screen (Android 1280 px) the "Criar item" button and the list are below the fold: `subflows/create-item.yaml` and `subflows/view-item.yaml` scroll to them and center them (stuck to the edge, the tap lands on the navigation bar).
- Every flow starts with `subflows/start.yaml`, which closes any modal, form or screen left open by a run that failed. It first runs `subflows/skip-tutorial.yaml`, which taps the skip button of the guided tutorial over the Home when it is on screen.
- The sign-in flow (`00`) taps the welcome screen's start button, repeating until the sign-in options appear: the button only becomes active once the entry video ends, and the options are not shown before it.
- The flows depend on the previous one (same account, same order). The order is in `.maestro/config.yaml`.
- Report of the last run: `apps/mobile/.maestro/relatorio.xml` (ignored by Git).

## Device smoke test in the cloud (`device-tests.yml`)

- Runs only from `main`, by hand from the Actions tab or on a push to `main` that touches `apps/mobile` or `packages`. A push runs at most once a day: a small `quota` job (only `actions: read`) counts the push runs of the day and stops the others; manual runs keep their inputs, push runs use the defaults (`MediumPhone.arm`, `arm64-v8a`, 3 minutes). A quick first job signs in to Google Cloud and checks that the chosen device exists, printing the available models and their supported versions when it does not; the build job runs only after it passes, so a wrong device fails fast instead of after a full build. The default device is the `MediumPhone.arm` virtual device, built for `arm64-v8a`.
- It prepares the workspace packages with the app's own `eas-build-post-install` script, the same step the store build runs, before generating the Android project and building the release APK. Authentication happens only after the build, so build scripts and dependencies never see the token.
- Keyless authentication (workload identity federation) bound to this repository and to `main`; the project, provider and service account are repository variables, never committed.
- The APK is kept as a workflow artifact for one day, to be tried by hand in the Test Lab console if a run fails.
- The Robo test explores the app for 3 minutes by default and fails if the app crashes or stops responding. It does not sign in, so it only checks that the production build opens and navigates without crashing. It does not replace the Maestro flows.
- The service account needs the project-level basic Editor role besides the Test Lab one: the default results bucket is created by Test Lab and cannot be granted per bucket, and the Storage Admin and Storage Object User roles were tried and still got a 403 on upload. Use the project only for this job.
- Firebase Test Lab is deprecated and shuts down on 2027-09-30. The replacement (Developer Device Platform) requires billing, so the decision to migrate or drop this job has to be made before that date.

## What is missing

- On iOS the gallery's `1/6` counter is not checked, because the card does not expose the number (an accessibility gap).
- Visual comparison (screenshots) of the main screens.
