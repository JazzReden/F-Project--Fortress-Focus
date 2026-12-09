# Fortress Focus: Frontend Guide

React + Vite. This file says where everything lives and what each file is responsible for.

```bash
npm install
npm run dev
```

## 1. Folder map

```
index.html                  Vite page; loads /src/main.jsx
package.json, vite.config.js   (vite.config.js proxies /api to Spring Boot)
.env.example                Frontend flags (mock auth, API base)
src/
  main.jsx                  Entry: mounts <App /> and imports styles.css
  App.jsx                   Providers, auth gate (login/register vs app), Header + current page
  styles.css                The only stylesheet (theme variables + all components)
  context/
    ThemeContext.jsx        Light/dark theme (reducer + effect)
    GameContext.jsx         Page, sidebar view, selection, rearrange, knowledge (reducer)
    AuthContext.jsx         Signed-in user + login / register / logout (reducer + session check)
  api/
    client.js               fetch wrapper + ApiError
    authApi.js              register, login, logout, current user (+ mock mode)
  utils/
    validation.js           Login / register form rules
  data/
    gameData.js             Nav items, categories, building catalog, castle layout
  components/
    layout/                 Header and its pieces
    castle/                 Castle grid (left side of the castle page)
    sidebar/                Build menu and category views (right side)
    auth/                   Login and register building blocks
  pages/                    One file per header page, plus login / register
```

## 2. Component tree

```
App
├─ ThemeProvider
└─ AuthProvider
   └─ AuthGate (in App.jsx)
      ├─ "Checking your session..."        status: checking
      ├─ AuthPage                          status: anonymous
      │  ├─ LoginPage
      │  │  └─ AuthLayout  (Logo, ThemeToggle, top link, AuthArt)
      │  │     └─ LoginForm  (TextField x2, LinkButton, SubmitButton)
      │  └─ RegisterPage
      │     └─ AuthLayout
      │        └─ RegisterForm  (TextField x3, LinkButton, SubmitButton)
      └─ GameProvider + AppShell           status: authenticated (tree below)
```

Inside the logged-in app:

```
GameProvider
   └─ AppShell (in App.jsx)
      ├─ Header
      │  ├─ Logo
      │  ├─ (nav buttons)
      │  ├─ KnowledgeCount
      │  ├─ ThemeToggle
      │  └─ LogoutButton
      └─ Page  (chosen by state.page)
         ├─ CastlePage
         │  ├─ MainContent
         │  │  └─ CastleGrid
         │  │     └─ BuildingTile (x12)
         │  └─ Sidebar
         │     ├─ BuildMenu                (state.view === 'menu')
         │     │  └─ BuildSection (x3)
         │     │     └─ BuildCard (unlocked buildings)
         │     ├─ CategoryView             (state.view === a category id)
         │     │  ├─ CategoryHeader        (back button + dropdown)
         │     │  └─ BuildingRow (all buildings in the category)
         │     │     └─ CostList
         │     └─ SidebarFooter            (category note + Rearrange)
         ├─ StudyTimerPage
         ├─ BreweryPage
         ├─ DefensePage
         └─ LevelsPage
```

## 3. File locator

### Root `src/`
| File | Responsible for |
|---|---|
| `main.jsx` | Mounts `<App />` into `#root`, imports `styles.css`. |
| `App.jsx` | Wraps everything in `ThemeProvider` and `AuthProvider`. `AuthGate` shows the session check, `AuthPage` (logged out), or `GameProvider` + `AppShell` (logged in, so game state resets on logout). `AppShell` renders `Header` and the page matching `state.page` (`PAGES` map) and keeps `document.title` in sync (effect). |
| `styles.css` | All styling. Sections: theme variables, base, shared pieces, header, castle page, sidebar, placeholder pages, small screens. |

### `context/`
| File | Responsible for |
|---|---|
| `ThemeContext.jsx` | `ThemeProvider` and `useTheme()`. Reducer actions: `TOGGLE`, `SET`. An effect writes `data-theme` on `<html>` and saves the choice to `localStorage`. Dark is the default. |
| `GameContext.jsx` | `GameProvider` and `useGame()` returning `{ state, dispatch }`. Reducer actions are listed in section 4. |
| `AuthContext.jsx` | `AuthProvider` and `useAuth()` returning `{ status, user, login, register, logout }`. Reducer actions: `SESSION_CHECKED`, `LOGGED_IN`, `LOGGED_OUT`. An effect asks the backend for an existing session on load. |

### `data/`
| File | Responsible for |
|---|---|
| `gameData.js` | `NAV_ITEMS`, `CATEGORIES` (with sidebar descriptions), `COST_LABELS`, `BUILDINGS` (buildable catalog), `CORE_BUILDINGS` (Keep, Housing), `CASTLE_SLOTS` (what is placed where), `INITIAL_KNOWLEDGE`, and helpers `getBuilding(id)` and `getBuildingsByCategory(id)`. |

### `components/layout/`
| File | Responsible for |
|---|---|
| `Header.jsx` | Top bar. Renders logo, nav buttons (dispatch `NAVIGATE`), then knowledge (taken from the signed-in user), theme toggle, log-out. |
| `Logo.jsx` | "Fortress Focus" text logo. |
| `KnowledgeCount.jsx` | Pill showing the knowledge number (prop `count`). |
| `ThemeToggle.jsx` | Button calling `toggleTheme()` from `useTheme()`. |
| `LogoutButton.jsx` | Calls `logout()` from `useAuth()`; the gate then shows the login page. |
| `Icon.jsx` | Placeholder icon (outlined box). Used everywhere an icon is needed. `name` is only a label for now. |

### `components/castle/`
| File | Responsible for |
|---|---|
| `MainContent.jsx` | Left area wrapper for the castle page. |
| `CastleGrid.jsx` | Framed 5x3 grid. Maps `CASTLE_SLOTS` to tiles, passes highlight, selected and rearranging flags. Draws the four corner marks. |
| `BuildingTile.jsx` | One grid cell (a button). Positioned with `gridColumn` / `gridRow` from its slot. Shows the building name; building images go here later. |

### `components/sidebar/`
| File | Responsible for |
|---|---|
| `Sidebar.jsx` | Right column. Shows `BuildMenu` or `CategoryView` by `state.view`, always shows `SidebarFooter`. |
| `BuildMenu.jsx` | Default view: "Homepage / Build Menu" heading and one `BuildSection` per category. |
| `BuildSection.jsx` | Category title (click dispatches `OPEN_CATEGORY`) and its unlocked `BuildCard`s. |
| `BuildCard.jsx` | Compact card: name left, short description right. |
| `CategoryView.jsx` | One category opened. Header, "X Buildings" label, all `BuildingRow`s (locked ones included). Effect: Escape key goes back to the menu. |
| `CategoryHeader.jsx` | "Back to Build Menu" button and the "Category:" dropdown (dispatches `BACK_TO_MENU` / `OPEN_CATEGORY`). |
| `BuildingRow.jsx` | Name, stat (e.g. dps), costs, and the Upgrade or Unlock button (locked state). Buttons are not wired yet. |
| `CostList.jsx` | Lists non-zero costs in the order of `COST_LABELS`. |
| `SidebarFooter.jsx` | Category description note (only when a category is open) and the Rearrange / Done toggle (dispatches `TOGGLE_REARRANGE`). |

### `api/`
| File | Responsible for |
|---|---|
| `client.js` | `apiRequest(path, { method, body })`: JSON in/out, sends the session cookie, throws `ApiError { status, message, fieldErrors }`. Status 0 means the server could not be reached. |
| `authApi.js` | `registerUser`, `loginUser`, `logoutUser`, `fetchCurrentUser`. Maps the backend `User` JSON (materials nested) to `{ id, username, email, coins, diamonds, stone, wood, knowledge }`. Mock mode lives here. |

### `utils/`
| File | Responsible for |
|---|---|
| `validation.js` | `validateLogin`, `validateRegister` and field rules. Limits mirror the `User` entity (display name 3-30, email up to 255, password 8-128). |

### `components/auth/`
| File | Responsible for |
|---|---|
| `AuthLayout.jsx` | Shared frame: logo, top-right link, theme toggle, form column and art column. |
| `LoginForm.jsx` | Login heading, email, password, remember me, forgot password (not wired), submit, switch link. |
| `RegisterForm.jsx` | Register heading and fields. "Display name" is saved as `username`. Maps server `fieldErrors` under their fields. |
| `TextField.jsx` | Labeled input with an error line. |
| `SubmitButton.jsx` | Gold full-width submit with a loading label. |
| `LinkButton.jsx` | Button styled as a link (`muted` = underlined grey). |
| `AuthArt.jsx` | Placeholder art (`banner` or `star`) with a caption. |

### `pages/`
| File | Responsible for |
|---|---|
| `LoginPage.jsx`, `RegisterPage.jsx` | Compose `AuthLayout` + form + art, with the page's top-right link. |
| `AuthPage.jsx` | Holds which of the two is showing (`login` or `register`) and sets the tab title (effect). |
| `CastlePage.jsx` | Castle page layout: `MainContent` + `Sidebar`. |
| `PlaceholderPage.jsx` | Shared "Coming soon" page. |
| `StudyTimerPage.jsx`, `BreweryPage.jsx`, `DefensePage.jsx`, `LevelsPage.jsx` | One page each, currently a `PlaceholderPage`. Replace their bodies when the pages are designed. |

## 4. State

**Game state** (`GameContext.jsx`, one `useReducer`)

| Field | Meaning |
|---|---|
| `page` | `'castle'`, `'timer'`, `'brewery'`, `'defense'`, `'levels'` |
| `view` | Sidebar view: `'menu'`, `'defense'`, `'resource'`, `'special'` |
| `selectedSlotId` | Castle tile last clicked, or `null` |
| `rearranging` | Rearrange mode on or off |
| `knowledge` | Number shown in the header |

| Action | Effect | Dispatched from |
|---|---|---|
| `NAVIGATE { page }` | Changes page and resets view, selection, rearrange | `Header` |
| `OPEN_CATEGORY { category }` | Opens a category view | `BuildSection`, `CategoryHeader` |
| `BACK_TO_MENU` | Returns to the build menu | `CategoryHeader`, `CategoryView` (Escape) |
| `SELECT_SLOT { slotId }` | Selects or deselects a tile | `CastleGrid` |
| `TOGGLE_REARRANGE` | Flips rearrange mode | `SidebarFooter` |

**Auth state** (`AuthContext.jsx`, one `useReducer`)

| Field | Meaning |
|---|---|
| `status` | `'checking'` (asking the backend), `'anonymous'` (show login/register), `'authenticated'` (show the app) |
| `user` | `{ id, username, email, coins, diamonds, stone, wood, knowledge }` or `null` |

**Theme state** (`ThemeContext.jsx`): `theme` is `'dark'` or `'light'`, toggled from `ThemeToggle`.

**Effects**

| Where | What it does |
|---|---|
| `ThemeContext.jsx` | On theme change: sets `data-theme` on `<html>` and saves to `localStorage`. |
| `App.jsx` | On page change: updates the browser tab title. |
| `CategoryView.jsx` | While a category is open: listens for Escape (removed on cleanup). |
| `AuthContext.jsx` | On load: asks `GET /api/auth/me` whether a session exists (ignores the answer if unmounted). |
| `AuthPage.jsx` | On screen change: updates the browser tab title. |

## 5. How the screen is connected

- The grid highlights tiles whose building category equals `state.view`. Opening Defense in the sidebar outlines the defense tiles in green. Keep and Housing are `core`, so they never highlight.
- Build menu cards show only unlocked buildings. Locked buildings (Crossbow Tower, Tesla Tower) appear in the category view only.
- The category dropdown dispatches `OPEN_CATEGORY`, so switching category replaces the sidebar content without going back to the menu.

## 6. Building data (current)

| Category | Buildings |
|---|---|
| Defense | Wizard Tower, Archer Tower, Ballista, Crossbow Tower (locked), Tesla Tower (locked) |
| Resource | Quarry, Lumber Hut |
| Special | Brewery, Study Hall |
| Core (grid only) | Keep, Housing |

To add a building: add an entry to `BUILDINGS` in `data/gameData.js`, then place it by adding a slot to `CASTLE_SLOTS`. No component changes needed.

## 7. Styling

- One file: `src/styles.css`. Class names follow `block`, `block__part`, `block--modifier`.
- Colors come only from CSS variables. Dark values are in `:root`; light values override them under `:root[data-theme='light']`. To retheme, edit the variables.
- Icons are placeholders (`Icon.jsx` plus `.icon` in CSS). No emojis and no icon library yet.
- Below 860px wide the castle page stacks: castle on top, sidebar below.

## 8. Decisions and stubs

- **Housing** appears on the grid but is not in a build menu, since Special is limited to Brewery and Study Hall. It is a `core` building like the Keep.
- **Not wired yet:** Upgrade and Unlock buttons, Forgot password, and actual tile rearranging (the toggle only changes tile styling).
- **Numbers** (costs, dps, knowledge) are placeholder data.
- Building images are not in yet. Tiles show names only.

## 9. How the frontend reaches MySQL

The browser never talks to MySQL. It goes through the Spring Boot backend:

```
React (browser)  --fetch /api/...-->  Vite dev proxy  -->  Spring Boot :8080
                                                              controller -> service -> repository (JPA)
                                                                 --JDBC (mysql-connector-j)-->  MySQL
MySQL Workbench  ------------------------------------------------------------------------------>  MySQL
```

- **MySQL Workbench** is only another client of the same MySQL server. Use it to look at the tables and rows the backend creates. React is not connected to it.
- **Spring Boot** connects with the datasource settings in `application.properties` (`spring.datasource.url`, `username`, `password`). JPA maps the entities (`User`, `Materials`, `CastleBase`, `Building`...) to the tables.
- **In development** `vite.config.js` forwards `/api/*` to `http://localhost:8080`, so the browser sees one origin: no CORS setup and the session cookie works.
- **Passwords:** the browser sends the plain password over HTTPS and the server hashes it with Argon2 (`User.passwordHash`). Never hash in the browser; the hash would become the password. The frontend never receives the hash (`@JsonIgnore`).

## 10. Auth API contract (what the frontend expects)

| Call | Request body | Success | Failure |
|---|---|---|---|
| `POST /api/auth/register` | `{ username, email, password }` | `201` + user JSON (does not sign in) | `400` / `409` with `{ message, fieldErrors? }` |
| `POST /api/auth/login` | `{ email, password, rememberMe }` | `200` + user JSON, session cookie set | `401` |
| `POST /api/auth/logout` | none | `204`, session ended | n/a |
| `GET /api/auth/me` | none | `200` + user JSON | `401` when nobody is signed in |

- **User JSON** is the serialized `User` entity: `{ userId, username, email, studySessionsCompleted, materials: { coins, diamonds, stone, wood, knowledge, ... }, ... }`.
- **Errors** use `{ "message": "...", "fieldErrors": { "email": "That email is already registered." } }`. Keys `username`, `email`, `password` show under their field.
- After a successful register the frontend calls login with the same credentials.
- The session is an HTTP-only cookie managed by the backend. The frontend sends it with `credentials: 'same-origin'` and stores no token.

## 11. Mock mode

Until the endpoints exist, copy `.env.example` to `.env.local` and set `VITE_MOCK_AUTH=true`. Login and register then succeed locally with a demo user (knowledge 128). Registering with `taken@example.com` shows the "already registered" error. Restart `npm run dev` after changing it. Leave it `false` to use the real backend.

---

## 12. Castle connected to the account

The grid, the sidebar and the costs all come from `GET /api/castle` for the signed-in account. `gameData.js` keeps only nav items, categories and cost labels.

| File | Responsibility |
|---|---|
| `api/castleApi.js` | `fetchCastle()` and `buildBuilding(slotId, code)`; mock mode (`VITE_MOCK_AUTH=true`) mirrors the backend rules and prices. |
| `context/GameContext.jsx` | State `castle`, `castleStatus`, `castleError`, `building`; loads the castle on mount; `build(slotId, code)` and `loadCastle()` from `useGame()`. |
| `context/AuthContext.jsx` | `updateMaterials()` refreshes balances (header) after loading or building. |
| `components/castle/CastleGrid.jsx` | Renders `castle.slots`; loading and "Try again" states. |
| `components/castle/BuildingTile.jsx` | Placed building = name. Any empty slot = dashed "+" tile. |
| `components/sidebar/Sidebar.jsx` | Picks the panel: empty tile -> `BuildSlotPanel`; placed tile -> `BuildingPanel`; otherwise menu or category view. |
| `components/sidebar/BuildSlotPanel.jsx` | Options that fit the slot's category: cost vs your balance, Build button, blocked reasons ("Build your second Housing first.", "Already built.", "Not enough materials"). |
| `components/sidebar/BuildingPanel.jsx` | Study Hall: your knowledge + **Study** (goes to Study Timer). Brewery: **Start brewing** (goes to Brewery). Others: info. |
| `components/sidebar/BuildMenu.jsx`, `BuildSection.jsx`, `BuildCard.jsx` | Default menu lists ONLY buildings you have placed (Castle, Defense, Resource, Special). Clicking one selects its tile. |
| `components/sidebar/CategoryView.jsx`, `BuildingRow.jsx` | One category's placed buildings. |

All header pages (Study Timer, Brewery, Defense, Levels) stay "Coming soon" placeholders. `CostList.jsx` and the static catalog were removed.

### Rearrange flow
1. Click **Rearrange** in the sidebar footer: the mode turns on, the footer button becomes **Cancel**, and the sidebar shows `RearrangePanel`.
2. Click the building to move (Keep and Housing are disabled). It becomes the first pick.
3. Click a second building of the **same category** (or an empty tile of that category to move there). Other categories are dimmed.
4. Click **Rearrange** in the sidebar to apply it (`POST /api/castle/rearrange`). The mode turns off and the grid shows the new layout.

State: `picks` and `rearranging` in `GameContext` (`PICK_SLOT`, `REARRANGE_DONE`, `nextPicks()` holds the picking rules). New file `components/sidebar/RearrangePanel.jsx`; `CastleGrid` routes tile clicks to `PICK_SLOT` while the mode is on. Mock mode implements the same swap/move.

### Back buttons
- `components/sidebar/BackButton.jsx`: "Back to Build Menu" (or "Back to Defense/Resource/Special" when you came from a category list) at the top of `BuildSlotPanel` and `BuildingPanel`. It dispatches `CLEAR_SELECTION`, which closes the panel.
- `pages/PlaceholderPage.jsx`: every coming-soon page (Study Timer, Brewery, Defense, Levels) has "Back to Castle" at the top.
- Rearrange mode keeps its own **Cancel** button; the category list keeps its "Back to Build Menu".

## 13. Icons and images (PNG)

All placeholders are replaced with transparent PNGs in `public/icons/` (Vite serves `public/` from the site root).

| Folder | Files | Used by |
|---|---|---|
| `public/icons/buildings/` (256 px, full color) | `keep, housing, quarry, lumber-hut, wizard-tower, archer-tower, ballista, crossbow-tower, tesla-tower, study-hall, brewery` `.png` | Castle tiles, sidebar cards and rows, building panel, build options, login/register art. File name = the backend building `code`. |
| `public/icons/ui/` (64 px, white) | `chevron, chevron-down, back, theme, logout, lock, upgrade` `.png` | `Icon`: painted with CSS `mask-image`, so they take the text color and work in the dark and light themes. |
| `public/icons/ui/` (64 px, color) | `coins, knowledge, stone, wood, diamond, logo` `.png` | Cost rows, the Knowledge pill, the header logo. |

Code: `data/icons.js` (paths and name lists), `components/layout/Icon.jsx` (UI and resource icons), `components/castle/BuildingIcon.jsx` (building pictures; hides itself if a file is missing). Cost rows use the resource keys `coins, knowledge, stones, woods`.

**Adding a building later:** put `public/icons/buildings/<code>.png` (same code as the backend catalog). No code change is needed.

**Replacing a picture:** overwrite the PNG with one of the same name (transparent background; 256x256 for buildings). `tools/make_icons.py` is the script that drew the current set (`python3 tools/make_icons.py public/icons`, needs Pillow); re-running it overwrites any hand-made replacements.

## 14. Resource production, storage and unequip

| File | Responsibility |
|---|---|
| `context/GameContext.jsx` | `nextTickAt` (when the next payout is due) plus an effect that re-fetches the castle at that time: the backend pays out every whole minute earned and the new balances replace the old ones. `gains` holds the recent payouts for the notices. New actions `SELECT_STORED`, `CASTLE_REFRESHED`, `GAIN_EXPIRED`; new functions `unequip(slotId)` and `equip(storedId, slotId?)`. |
| `components/layout/ResourceBar.jsx` | Header pills: coins, stone and wood as `amount / cap`, a floating **+10** each payout, and "Next payout 42s". Cap 0 (no Quarry / Lumber Hut) shows just the amount. A gold border means the storage is full. |
| `components/layout/GainToasts.jsx` | "Gathered +10 Stone +10 Wood" notice under the header. Fades after 4 seconds. Nothing to click. |
| `components/sidebar/BuildingPanel.jsx` | Quarry / Lumber Hut: output per minute and storage. **Unequip** button for defense and resource buildings (not core or special). |
| `components/sidebar/StoredBuildingPanel.jsx` | An unequipped building: **Place in an empty slot**, or when the category is full, **Swap with ...** for each placed building. |
| `components/sidebar/BuildMenu.jsx` | New **Unequipped** section at the bottom. |

Mock mode (`VITE_MOCK_AUTH=true`) runs the same production, caps, limits and storage in memory, with the real clock (a payout takes a real minute).

## 15. Building upgrades

| File | Responsibility |
|---|---|
| `api/castleApi.js` | `upgradeBuilding(slotId)`; the mock mirrors the backend level rules (resource max 3, defense max 20, dps, HP, costs). |
| `context/GameContext.jsx` | `upgrade(slotId)` and the `UPGRADE_DONE` action (the building stays selected so the panel shows the new level). |
| `components/sidebar/BuildingPanel.jsx` | Level, HP, Damage (dps, defense), Produces and Storage (resource). Each stat shows what the upgrade changes ("10 dps -> 12 dps"). **Upgrade** section with the next level's cost and an Upgrade button; "Max level reached." at the top level. Core and special buildings show no upgrade section. |
| `components/sidebar/CostRows.jsx` | Shared cost rows (icon, amount, "you have N", red when short) and `canAfford`. |
| `components/castle/BuildingTile.jsx` | "Lv N" under the name for buildings that can level up. |
| `BuildCard`, `BuildingRow`, `StoredBuildingPanel`, `BuildSlotPanel` | Show the dps label (and level) where it fits. |

Everything shown (stats, next level, cost) comes from the backend response (`level, maxLevel, statLabel, upgradeCost, next`), so changing a number in the backend needs no frontend change.

## 16. Register confirm password and welcome display
- `RegisterForm` has a "Confirm password" field; `validateRegister` requires it and checks it equals Password ("Passwords do not match."). Password rules unchanged (min 8, max 128, no case rules). `confirmPassword` is frontend-only and is not sent to the API.
- `Header` shows "Welcome, <username>!" (`.welcome`) for the signed-in user (email as tooltip). It truncates on medium widths and is hidden under 700px. In mock mode, login always shows "Adventurer".

## 17. Raids (Levels page)

The Levels page is three screens that share one page (`pages/LevelsPage.jsx` picks which):

1. **Raid map**: every stage as a stop on a dotted path (gold = cleared, teal = available, purple = locked) plus a detail panel for the selected stage (difficulty, requirements, rewards, Start Raid).
2. **Battle**: shown whenever a stage is running. Idle-battle picture, wave progress, elapsed clock, XP so far, battle log, Retreat. When the time is up the same stage switches to the results screen, ready to claim.
3. **Results**: "Raid complete" with duration, completed-at time, XP / wizard level bar, Knowledge, gear and the stage it unlocks. **Claim Rewards** pays out; afterwards the same screen shows the claimed numbers and **Back to Levels** returns to the map.

| File | Responsibility |
|---|---|
| `api/raidApi.js` | `fetchRaids()`, `startRaid(code)`, `finishRaid(code)`, `abandonRaid(code)` against `GET/POST /api/raids...` (contract in `backend.md`, "Raid API"). Mock mode (`VITE_MOCK_AUTH=true`) mirrors `RaidService` and shares balances with the castle mock through `castleApi.js`'s `getMockMaterials()`. |
| `context/GameContext.jsx` | Raid state: `raids`, `raidsStatus`, `raidsError`, `selectedRaidCode`, `raidBusy`, `raidActionError`, `raidRewardCode` (set after a claim, opens the claimed results screen), `raidRewardMeta` (`{ startedAtMs, unlockedNext }` captured at claim time), `raidShowMap` (true when the player stepped from a running raid to the map). Functions: `loadRaids`, `selectRaid`, `beginRaid`, `completeRaid(code, meta)`, `retreatRaid`, `dismissRaidReward`, `showRaidMap`, `showRaidRun`. Every raid action also calls `updateMaterials({ ...materials, xp })` so the header stays in sync. |
| `components/raids/RaidMap.jsx` | The map: stage pins on a diagonal path, legend, and Wizard level / XP / gear pills. |
| `components/raids/RaidPanel.jsx` | Selected stage detail. Requirements are the real rules: clear the previous raid, and have the entry Knowledge. Button reads Start Raid / Replay Raid / View Raid / Locked / Raid in progress / Not enough Knowledge. |
| `components/raids/RaidRun.jsx` | For the running stage: the battle while time is left, the results screen (unclaimed) once it is up. Owns the clock. |
| `components/raids/RaidBattle.jsx`, `BattleScene.jsx` | The battle screen and its SVG picture (a drawing with some motion, not a simulation). |
| `components/raids/RaidComplete.jsx`, `CompleteArt.jsx` | The results screen (unclaimed and claimed) and its SVG picture. |
| `components/raids/useRaidClock.js` | Ticking clock seeded from the backend's `secondsRemaining`; returns `{ remaining, startedAtMs }`. |
| `components/raids/raidFlavor.js` | Display-only helpers: `formatClock`, `clockTime`, `wizardLevel` (1 + XP / 100), `difficultyOf` (stars from the stage's position), enemy / wave / victory text per stage code, and the cosmetic battle log (its XP always adds up to the stage's real reward). |
| `components/raids/Glyphs.jsx`, `GearBadge.jsx` | Small inline SVG marks (check, status ring, castle, info, stars, shield). |
| `styles.css` | Section 10, "Raids (Levels page)". Colors come from the theme variables, plus `--ember` (orange) for retreat / enemy HP. The battle and results pictures are fixed night-time art in both themes. |

### Rules (mirrored from the backend; see `backend.md`)
- Stage 1 is always unlocked; stage *N+1* unlocks once stage *N* is cleared at least once.
- One stage can run at a time. A running stage always opens its own screen; "View raid map" steps out to the map and the raid keeps running on the server.
- The clock on screen is cosmetic. The real clock is server-side; `finish` is rejected with 409 until the stage's full duration has passed.
- Retreating gives no reward and no refund of the entry Knowledge. Re-clearing a cleared stage is allowed.
- Wizard level and difficulty stars are derived on the client (no backend fields): level = 1 + total XP / 100; stars = 1 for stages 1-2, 2 for 3-4, 3 for 5.


## Brewery page and boost display
- `api/breweryApi.js`: `fetchBrewery()` (GET /api/brewery) and `brewTonic()` (POST /api/brewery/brew); a mock version runs when `VITE_MOCK_AUTH=true`. Also exports `BOOST_PERCENT` (50) and `boostedKnowledge(base)` (base + 50%, rounded down).
- `pages/BreweryPage.jsx`: back button, the wood and stone cost with "(you have N)", a status pill, an example reward, and a Brew tonic button (disabled while a tonic is waiting or materials are short). The header balances update through `updateMaterials`.
- Castle: the Brewery building panel shows "Tonic: Ready / None brewed" and a Start brewing button that opens the Brewery page.
- Study Timer: shows "Tonic ready" above Begin Quest, shows "Includes +N from your Brewery tonic" on Quest Complete, and keeps the header knowledge in sync. `studyApi.js` no longer sends a user id.

## Castle UX update
- Building panel header (`sidebar/PanelHeader.jsx`): 36px icon, small type label, name, and the Unequip button on the right, so Unequip never scrolls out of view. The error line now sits directly under the header. The unequipped-building panel uses the same header.
- Build Menu: the *Unequipped* section moved above *Castle* and is hidden while nothing is unequipped.
- Empty tiles show a label under the `+` (`Defense Slot`, `Resource Slot`, `Special Slot`, `Housing Slot` for the empty core slot).
- `castle-api-guide.md` (project root) explains the castle API calls and how the grid, sidebar, header and toasts communicate.
