# Castle API and Interaction Guide

How the castle page talks to the backend, and how the grid, sidebar, header and toasts talk to each other. Paths are inside `src/` unless noted.

## 1. The big picture

```
 click / key                reducer state                 backend
┌──────────────┐  dispatch  ┌────────────────┐  fetch    ┌───────────────┐
│ tile, button │──────────▶│ GameContext     │─────────▶│ /api/castle/* │
│ sidebar card │           │ (useReducer)    │◀─────────│ whole castle  │
└──────────────┘            └───────┬────────┘  JSON     └───────────────┘
                                    │ state.castle, state.gains, state.nextTickAt ...
        ┌───────────────┬───────────┴──────────┬──────────────────┐
        ▼               ▼                      ▼                  ▼
   CastleGrid      Sidebar panels         ResourceBar          GainToasts
   (tiles)         (build, upgrade...)    (pills, countdown)   (+10 Wood)
```

Two rules keep this simple:

1. **The server owns the rules.** Costs, limits, production and level caps are decided by the backend. The frontend shows the result and only pre-disables buttons it knows will fail.
2. **Every castle call returns the whole castle.** There is no partial patching. A reply replaces `state.castle`, so the grid, sidebar and header can never disagree.

## 2. Transport

| Piece | Detail |
|---|---|
| `api/client.js` `apiRequest(path, {method, body})` | Calls `fetch('/api' + path)` with JSON and `credentials: 'same-origin'` (the session cookie). Throws `ApiError(status, message, fieldErrors)`. Status `0` means the server is unreachable. |
| `vite.config.js` | Proxies `/api` to `http://localhost:8080`, so the browser sees one origin. No CORS setup. |
| Identity | The user comes from the session cookie. No user id is ever sent. |
| `api/castleApi.js` | One function per endpoint. With `VITE_MOCK_AUTH=true` the same functions run in memory with the same rules. |

## 3. Endpoints

All require a signed-in session (`401` otherwise). Every success returns the **Castle object** (section 4).

| Action | Frontend function | Request | Notes |
|---|---|---|---|
| Load | `fetchCastle()` | `GET /api/castle` | Also pays out any production earned since the last request. |
| Build | `buildBuilding(slotId, code)` | `POST /api/castle/build` `{ slotId, code }` | Charges the cost. `409` if the slot is taken, locked or you cannot afford it. |
| Upgrade | `upgradeBuilding(slotId)` | `POST /api/castle/upgrade` `{ slotId }` | Charges the upgrade cost. `409` at max level or if short. |
| Unequip | `unequipBuilding(slotId)` | `POST /api/castle/unequip` `{ slotId }` | Defense and resource buildings only. |
| Equip | `equipBuilding(storedId, slotId?)` | `POST /api/castle/equip` `{ storedId, slotId? }` | Without `slotId`: first empty slot of its category. With `slotId`: swap with that building. |
| Rearrange | `rearrangeBuildings(from, to)` | `POST /api/castle/rearrange` `{ fromSlotId, toSlotId }` | Same category only. Free. The Keep and Housing cannot move. |

### Errors
The backend answers `{ "message": "...", "fieldErrors": {} }`. `apiRequest` puts `message` into `ApiError.message`, and the context stores it in `state.castleError`, which the open panel shows in red.

| Status | Meaning here |
|---|---|
| `400` | Bad request, such as the wrong category for a slot. |
| `401` | Not signed in. |
| `409` | A game rule blocked it (not enough materials, slot taken, max level, already at the limit). Also used when two requests collide. |
| `500` | Server problem. |

## 4. The Castle object

```jsonc
{
  "slots": [ { "id": "slot-1", "category": "defense", "col": 1, "row": 1, "rowSpan": 1,
               "canBuild": true,            // true for any empty slot
               "building": null } ],        // or a Building (below)
  "options": [ { "code": "quarry", "name": "...", "category": "resource", "cost": {coins, knowledge, stones, woods},
                 "built": 0, "lockedReason": null, "statLabel": null } ],
  "stored":  [ { "storedId": 7, "code": "...", "level": 2, ... } ],   // unequipped buildings
  "production": { "stonePerMinute": 10, "woodPerMinute": 0, "stoneCap": 250, "woodCap": 0,
                  "secondsToNext": 42,      // -1 when nothing produces
                  "gainedStone": 10, "gainedWood": 0 },   // paid out by THIS request
  "materials": { "coins": 450, "stone": 210, "wood": 200, "knowledge": 15, "diamonds": 50 }
}
```

A **Building** has `buildingId, code, name, category, summary, level, maxLevel, hp, maxHp, statLabel, produces, perMinute, storage, canUnequip, upgradeCost, next` (`upgradeCost` and `next` are `null` at max level).

## 5. State (`context/GameContext.jsx`)

| State | Used for |
|---|---|
| `castle`, `castleStatus`, `castleError` | The data, `loading / ready / error`, and the message shown in panels. |
| `selectedSlotId`, `selectedStoredId` | Which tile or unequipped card is open in the sidebar. |
| `view` | Sidebar view: `menu`, or a category id (`defense`, `resource`, `special`). |
| `rearranging`, `picks` | Rearrange mode and the 0 to 2 chosen slot ids. |
| `building` | `true` while a write request is running. Disables buttons. |
| `gains`, `nextTickAt` | Production notices and the time of the next payout. |

The **action functions** (`build`, `upgrade`, `unequip`, `equip`, `rearrange`) all go through one helper, `run(request, doneType, failMessage)`:

```
dispatch BUILD_STARTED  → building = true, error cleared
await request()         → fetch
 ├─ success: dispatch <DONE>  → store castle, building = false
 │           updateMaterials(castle.materials)   → header balances
 └─ failure: dispatch BUILD_FAILED(message)     → building = false, castleError set
```

| Done action | Used by | Extra effect |
|---|---|---|
| `BUILD_DONE` | build, unequip, equip | Closes the open panel (clears the selection). |
| `UPGRADE_DONE` | upgrade | Keeps the building selected so you see the new level. |
| `REARRANGE_DONE` | rearrange | Leaves Rearrange mode and clears the picks. |
| `CASTLE_REFRESHED` | production timer | Silent. Keeps your selection and messages. |

## 6. Who talks to whom

### Grid and tiles
`CastleGrid` reads `state.castle.slots` and `state.picks`, then passes each `BuildingTile` flags:

| Prop | Meaning |
|---|---|
| `highlighted` | In Rearrange mode: a valid second pick. Otherwise: the tile's category is the open category view. |
| `selected` | In Rearrange mode: a picked tile. Otherwise: the open tile. |
| `rearranging`, `unavailable` | Mode is on; this tile cannot be picked (core tiles or wrong category). |

Clicking sends `SELECT_SLOT` (normal) or `PICK_SLOT` (Rearrange). An **empty tile** shows a `+` and a label under it: `Defense Slot`, `Resource Slot`, `Special Slot`, or `Housing Slot` (the empty core slot takes the second Housing). The label comes from `slot.category` in `BuildingTile.jsx` (`SLOT_LABELS`).

### Sidebar
`Sidebar.jsx` picks one panel, checked in this order:

1. castle not loaded: loading note
2. Rearrange mode: `RearrangePanel`
3. `selectedStoredId` set: `StoredBuildingPanel`
4. selected empty tile: `BuildSlotPanel`
5. selected placed building: `BuildingPanel`
6. otherwise `BuildMenu` (or `CategoryView` when `view` is a category)

`SidebarFooter` is always shown (Rearrange / Cancel). Panels read `state.castle`, call the context actions, and show `state.castleError`.

**Building panel layout:** a compact header (`PanelHeader`: 36px icon, type, name) with the **Unequip** button on the right, then the error line, summary, stats with next-level values, the Upgrade section, and the Study or Brewery buttons. The **Build Menu** lists *Unequipped* first (only when something is stored), then Castle, Defense, Resource and Special.

### Header, toasts and balances
The header never fetches balances itself. After every castle reply the context calls `updateMaterials(castle.materials)` (from `AuthContext`), and `ResourceBar` and the build/upgrade cost rows read `useAuth().user`.

### Production, the countdown and toasts

```
castle reply ─ production.secondsToNext, gainedStone/Wood
      │
      ▼  withCastle()
 nextTickAt = now + secondsToNext * 1000
 gains.push({ id, stone, wood })   (only if something was paid out; keeps the last 4)
      │
      ├─▶ ResourceBar: countdown "Next payout Ns" + floating "+10" on the Stone / Wood pill (latest gain)
      ├─▶ GainToasts:  "Gathered +10 Wood" notice for every entry in gains
      └─▶ timer effect: setTimeout until nextTickAt → fetchCastle() → CASTLE_REFRESHED → repeat
                         (network error: RETRY_TICK → try again in 10 s)
 gains effect: 4 s after the list changes → GAIN_EXPIRED removes the oldest notice
```

`GAIN_EXPIRED` and the payout timer are the only things that run on their own. A payout happens on any castle request, so building or upgrading can also show a toast.

## 7. Interaction cookbook

| Player does | Dispatches / calls | Result |
|---|---|---|
| Clicks an empty `+` tile | `SELECT_SLOT` | `BuildSlotPanel` lists options for that slot's category. |
| Presses Build | `build(slotId, code)` → `POST /build` | `BUILD_DONE`: tile fills, balances update, panel closes. |
| Clicks a placed building | `SELECT_SLOT` | `BuildingPanel` opens. Clicking again closes it. |
| Presses Upgrade | `upgrade(slotId)` → `POST /upgrade` | `UPGRADE_DONE`: panel stays open with the new level. |
| Presses Unequip (header of the panel) | `unequip(slotId)` → `POST /unequip` | `BUILD_DONE`: building moves to *Unequipped* at the top of the Build Menu. |
| Clicks an Unequipped card | `SELECT_STORED` | `StoredBuildingPanel`: Place, or Swap with one button per placed building. |
| Presses Place / Swap | `equip(storedId, slotId?)` → `POST /equip` | `BUILD_DONE`. |
| Presses Rearrange, picks two tiles, presses Rearrange | `TOGGLE_REARRANGE`, `PICK_SLOT` x2, `rearrange(a, b)` → `POST /rearrange` | `REARRANGE_DONE`: swap or move, mode off. |
| Clicks a category title | `OPEN_CATEGORY` | `CategoryView`; matching tiles highlight. Esc or Back returns to the menu. |
| Clicks Back to ... | `CLEAR_SELECTION` | Closes the open panel. |
| Clicks Study / Start brewing | `NAVIGATE` | Opens that page. Changing page resets the castle UI state. |

## 8. Adding a new castle action (checklist)

1. **Backend:** add a method in `CastleService` (use `change()` so it settles production and runs in a transaction), a request record in `Dto/`, and a `@PostMapping` in `CastleController`. Return the `CastleResponse`.
2. **`api/castleApi.js`:** add the function (and its mock branch).
3. **`GameContext.jsx`:** add `const doThing = useCallback((...) => run(() => thingApi(...), 'BUILD_DONE', 'Could not do that.'), [run])` and export it in the provider value. Add a new `*_DONE` case only if the panel needs different behavior.
4. **UI:** call it from a button, disable it with `state.building`, and show `state.castleError`.
