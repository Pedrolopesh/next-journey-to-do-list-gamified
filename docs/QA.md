# Manual regression script

Runs before each release and after big changes. Prerequisites: local API up with the seed applied (`pnpm --filter @nextjourney/api db:deploy && db:seed`), app as a development build (Android emulator or device).

Tick each item and note the date, version and device in the PR or the release issue. Also walk `docs/LESSONS-LEARNED.md`: the problems that already happened and the check for each.

## 1. Account and session

- [ ] Sign-in with an invalid email: the field shows the message and the button does not send the code.
- [ ] A valid email gets a code; a correct code leads to onboarding (new account) or to the Home (existing account).
- [ ] A wrong code shows an error, and the answer is the same for an email with no account.
- [ ] Closing and opening the app keeps the login (splash while it checks).
- [ ] "Sair" (sign out, in Perfil) goes back to the login and leaves no data from the previous account.
- [ ] With Google/Apple configured: login creates the account on first access and enters the same account afterwards.

## 2. Onboarding

- [ ] 3-slide tutorial, skippable; it does not show again afterwards.
- [ ] Closing the app midway and reopening resumes from the step where it stopped.
- [ ] Character: the preview changes when choosing; locked items cannot be chosen.
- [ ] Story: 5 options; the tabs only unlock after choosing.

## 2b. Journey choice: map and music together

Run on a device after installing over the previous version (first opening) and again after closing and reopening, and once with the system "reduce motion" on.

- [ ] Introduction, "Escolha a sua jornada": each of the six options changes the map and the music.
- [ ] Home → "Mudar história principal" (Minha história): each story card changes the map and the music, before choosing it.
- [ ] Leaving that screen without choosing brings back the map and the music of the active story.

- Every change of scenery plays the flash transition (none with reduce motion).
- Site: "Ligar música" starts off, follows the chosen scenery and stops on "Desligar música".

## 3. Items

- [ ] Create a daily (weekdays), a task (quick due date) and a habit; category and difficulty.
- [ ] Edit and delete (deletion disappears from the list and keeps the EXP already earned).
- [ ] Dailies: overdue ones on top; the streak shows; pending badge on the tab.
- [ ] Tasks: grouped by category; filter by pills; a checked task leaves the list.
- [ ] Habits: check several times; counters for today and the week.

## 4. Check, progression and banner

- [ ] The check responds at once (under 100 ms) and vibrates; the toast shows the EXP.
- [ ] The banner runs and advances; when the chapter closes it darkens and the chapter modal opens afterwards.
- [ ] Leveling up opens the level modal; an achievement opens the achievement modal; the modals come out one at a time.
- [ ] Undo on the same day gives back EXP and coins; on a closed chapter it shows the notice.
- [ ] Without internet, the check shows a clear error and the item goes back to its previous state (the offline queue belongs to Phase 7).

## 4c. Tab journey (Diários, Tarefas, Hábitos)

- [ ] The banner shows the chosen character walking on the left side, with the scenery passing behind, in the six scenes (beach, city, zombie, castle, forest, hell), in the morning, afternoon and at night.
- [ ] City: an avenue with cars in both directions (3 models, varied colors), lampposts and a bus stop; the building background passes slowly over the river. Zombie: a military base with a fence and idle zombies in the background, a helicopter. Castle: a royal carpet along the whole path, no throne, knights of 3 types and swords on the wall. Forest: a house and a lake pass slowly, trees at different depths. Hell: lava and a volcano in the background, no throne.
- [ ] Home > "Ambiente" shows "Cenário da história principal" below the HQ scene, without the cabin, with "Cidade" in place of "Topo do prédio" and "Floresta" in place of "Paraíso".
- [ ] Changing the story scene changes the three tabs; the time (automatic or fixed) applies on the journey.
- [ ] The character position follows the chapter's EXP: each check brings it closer to the end in up to 6 stops, with a run and the scenery speeding up. It never jumps forward without running.
- [ ] On completing a chapter the character dashes to the right side, the arch (one look per story) comes out of the ground and opens, the character walks in, a flash covers the screen, the new chapter starts and only then the modals open. Closing the app before that keeps the crossing for the next time.
- [ ] Checking several items quickly: every check counts, each level-up and achievement shows up once and the portal is crossed once.
- [ ] Without network, checking several items quickly keeps all of them checked, and all of them are sent when the connection returns.
- [ ] In the list, the difficulty shows as an icon on the right (leaf, bolt, skull) and the check unchecks on tap; there is no "Desfazer" (undo) button.
- [ ] On the first open with no items, 20 dailies, 5 tasks and 5 habits appear as examples and a toast announces it.
- [ ] Below the banner of Diários, Tarefas and Hábitos there is the progress bar: chapter, chapter EXP, level and coins; the check toast shows EXP and coins.
- [ ] Home: "QG" above the banner, a discreet description below, buttons "Mudar personagem", "Mudar história principal" and "Mudar cenário do QG" above the numbers.
- [ ] Perfil: "Sair" in red; "Personalizar personagem" opens the full-width banner with the form below; "Sortear aparência" is solid purple.
- [ ] Modals (level up, chapter, level and coins info, achievements) and the guided tour show pixel art, never a line icon, in their art.
- [ ] Editing the character (settings and the onboarding steps): the banner is the HQ of the chosen story (the cabin before one is chosen) with the camera close to the character; the reminders step shows the whole HQ.
- [ ] Checking a daily, a to-do or a habit: the screen stays still (no refresh spinner), the row shows the check, slides out and the rows below come up; the done daily or habit goes to the end, the to-do leaves, the categories keep their order.
- [ ] "Minha história": journey banner on top, choice of the 6 stories, "Jogar esta história" switches with loading and a toast; completed chapters show "Ler" on the right and open the reading view (story name, title, paragraphs, next chapter), starting at the first line; the back button closes the reading before leaving the screen; the current one shows the bar, the others show a padlock. "Praia" chapter 5 ends with "Continua...". Viewing another story does not switch the active one.
- [ ] Castle: each chapter has one passage that follows the character class (mage, knight, necromancer, slime; the other classes read the knight one); changing the class in the settings changes it.
- [ ] The chapter completion modal shows the title; "Ler agora" opens that chapter in the reading view and "Continuar" closes the modal.
- [ ] Filling the bar completes a chapter of the active story; each story keeps its own chapter and bar.
- [ ] The difficulty shows as bars (1 = easy, 2 = medium, 3 = hard), never as text.

## 4b. Home HQ (scene and character)

- [ ] The Home shows the HQ (still scene with the character) and the saved character, with the device time (morning, afternoon or night).
- [ ] "Ambiente" on the Home opens scene and time; changing updates the banner at once and shows a toast; the value persists after closing the app.
- [ ] "Personagem" opens the editor with the preview fixed at the top; each option (body, skin, hair and color, clothes, pants, shoes and colors) changes the preview.
- [ ] Name and title come last in the form; saving shows a toast and the Home already shows the new look.
- [ ] Doing a check on the Home makes the character celebrate; closing the chapter darkens and opens the modal afterwards.
- [ ] On an entry-level device, the HQ runs smoothly (about 30 frames per second) and stops in the background and with "reduce motion".
- [ ] "Créditos" (Configurações) lists the LPC art with author and license.

## 5. Profile

- [ ] Level, EXP, coins, achievements (progress and state), "Minha história" (check, purple border, padlock).
- [ ] Customize character: a cosmetic unlocked by an achievement shows as available.
- [ ] Settings: changing the time zone changes "today"; the reminder accepts HH:MM; categories (limit of 10, destination on delete).

## 6. States and accessibility

- [ ] Lists show a skeleton while loading, an empty state with a hint and an error with "Tentar de novo" (try again).
- [ ] 44 pt touch targets; labels read by the screen reader (TalkBack/VoiceOver) on checks and buttons.
- [ ] A larger system font (up to 130%) does not cut off texts.

## 7. Store gate: feedback on every action (RN-FB)

Blocks submission to the stores. Go through **every screen and every button** and confirm, with the API on and also off (or in airplane mode):

- [ ] On tap, the button shows loading (and does not accept a second tap) or the screen changes at once.
- [ ] Success: a success toast appears or an obvious visible change.
- [ ] Error (no network, API down, invalid data): an error toast with clear text appears; the button goes back to normal.
- [ ] Invalid form (empty fields, invalid email, incomplete code): each field shows its message and the toast warns; the button never "does nothing".
- [ ] Screens and buttons covered: email and code sign-in, sign in with Google/Apple, tutorial, character, story choice, create/edit/delete item, check and undo, categories (create, rename, delete), settings (time zone, reminder), delete account, sign out, "Tentar de novo" buttons.
- [ ] No screen is left idle with no response after a tap. If you find one, it is a blocker.

## Tablet

- On an iPad the app stays in a centered column; bottom sheets and story details keep the same width.
- Walk through the intro, story choice, home, lists, new item, story timeline and profile.

- Create the first item of each kind: the achievement popup must show and the app keeps answering touches.

## Web app (/app)

- Local check: run the API with `CORS_ORIGINS=http://localhost:8082` and `expo start --web --port 8082` in `apps/mobile` with `EXPO_PUBLIC_API_URL` pointing to it.
- Sign in with the e-mail code, finish the first steps, check a task off and reload the page: the session stays.
- Two tabs open for longer than the access token lasts: both stay signed in.
- Not offered in the browser: Apple sign-in and the daily reminder.
- From 1100 px wide the home is a board: dailies, tasks and habits side by side with a side panel. `N` creates an item, `/` searches, `Escape` closes the panel. Between 700 and 1100 px the app uses the tablet layout; narrower windows keep the phone layout. How the wide layout is built: `docs/WIDE-LAYOUT.md`.
- Publishing needs `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` in the site build, the site origin in the API `CORS_ORIGINS` and in the Google OAuth web client origins.
- Navigation: from the board, the profile, the story, the achievements, the history and the settings, click every link of the top bar and every entry of the account menu. Each one opens its page, the top bar does not move or flash, and the browser back button returns to the page before.
- "Mudar história" (from the board) shows the six stories as cards, with the info button and the confirm button.
