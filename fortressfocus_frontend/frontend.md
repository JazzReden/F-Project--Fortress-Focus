# Fortress Focus: Frontend Guide

## 1. Folder map

```
index.html                  Vite page; loads /src/main.jsx
package.json, vite.config.js
src/
  main.jsx                  Entry: mounts <App /> and imports styles.css
  App.jsx                   Providers + Header + current page
  styles.css                The only stylesheet (theme variables + all components)
  context/
    ThemeContext.jsx        Light/dark theme (reducer + effect)
    GameContext.jsx         Page, sidebar view, selection, rearrange, knowledge (reducer)
  data/
    gameData.js             Nav items, categories, building catalog, castle layout
  components/
    layout/                 Header and its pieces
    castle/                 Castle grid (left side of the castle page)
    sidebar/                Build menu and category views (right side)
  pages/                    One file per header page
```

## 2. Component tree

```
App
├─ ThemeProvider
└─ GameProvider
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
| `App.jsx` | Wraps everything in `ThemeProvider` and `GameProvider`. `AppShell` renders `Header` and the page matching `state.page` (`PAGES` map) and keeps `document.title` in sync (effect). |
| `styles.css` | All styling. Sections: theme variables, base, shared pieces, header, castle page, sidebar, placeholder pages, small screens. |

### `context/`
| File | Responsible for |
|---|---|
| `ThemeContext.jsx` | `ThemeProvider` and `useTheme()`. Reducer actions: `TOGGLE`, `SET`. An effect writes `data-theme` on `<html>` and saves the choice to `localStorage`. Dark is the default. |
| `GameContext.jsx` | `GameProvider` and `useGame()` returning `{ state, dispatch }`. Reducer actions are listed in section 4. |

### `data/`
| File | Responsible for |
|---|---|
| `gameData.js` | `NAV_ITEMS`, `CATEGORIES` (with sidebar descriptions), `COST_LABELS`, `BUILDINGS` (buildable catalog), `CORE_BUILDINGS` (Keep, Housing), `CASTLE_SLOTS` (what is placed where), `INITIAL_KNOWLEDGE`, and helpers `getBuilding(id)` and `getBuildingsByCategory(id)`. |

### `components/layout/`
| File | Responsible for |
|---|---|
| `Header.jsx` | Top bar. Renders logo, nav buttons (dispatch `NAVIGATE`), then knowledge, theme toggle, log-out. |
| `Logo.jsx` | "Fortress Focus" text logo. |
| `KnowledgeCount.jsx` | Pill showing the knowledge number (prop `count`). |
| `ThemeToggle.jsx` | Button calling `toggleTheme()` from `useTheme()`. |
| `LogoutButton.jsx` | Log-out button. Display only for now. |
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

### `pages/`
| File | Responsible for |
|---|---|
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

**Theme state** (`ThemeContext.jsx`): `theme` is `'dark'` or `'light'`, toggled from `ThemeToggle`.

**Effects**

| Where | What it does |
|---|---|
| `ThemeContext.jsx` | On theme change: sets `data-theme` on `<html>` and saves to `localStorage`. |
| `App.jsx` | On page change: updates the browser tab title. |
| `CategoryView.jsx` | While a category is open: listens for Escape (removed on cleanup). |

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
- **Not wired yet:** Upgrade and Unlock buttons, Log-out, and actual tile rearranging (the toggle only changes tile styling).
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

