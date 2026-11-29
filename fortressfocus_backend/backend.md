# Backend summary: Fortress Focus entities

This package (`com.css.fort.Entity`) is the data layer for the castle feature and for login. It was
updated to match the frontend `src` (React): its ids, categories, costs, the 12-slot grid and the
user shape the login screens read. Only entities are included; there are no repositories, services
or controllers yet.

## Files and what each one covers

| File | Kind | Covers |
|---|---|---|
| `User.java` | Entity (`users`) | Account: username (unique, max 30), email (unique, max 255, lowercased), Argon2 password hash (never in JSON), role, created / last-login times. Owns one `Materials` row. |
| `Materials.java` | Entity (`materials`) | The five balances: coins, diamonds, stone, wood, knowledge. Safe add / spend methods, an all-or-nothing `spendBuildCost`, and a version column against double-spending. |
| `BuildingDefinition.java` | Entity (`building_definition`) | The building **catalog**, one row per type (Wizard Tower, Quarry, Keep, ...). Shared by all players. Feeds the build menu cards and category rows. |
| `BuildCost.java` | Embedded value | A cost with the frontend's four keys: coins, knowledge, stones, woods. Stored as columns inside `building_definition`; also used for upgrade prices. |
| `CastleBase.java` | Entity (`castle_base`) | One castle per user: level, defender power, health, the placed buildings, and which locked buildings the player has unlocked. All slot rules live here (place, move, swap, remove). `getSlots()` builds the 12-cell grid for React. |
| `Building.java` | Entity (`building`) | One **placed** building: its slot, level and HP. Points to its catalog entry. An empty slot has no row. |
| `CastleSlot.java` | Enum (not stored as a table) | The single fixed layout: 12 slots with id (`slot-1`...), category, column, row, row span. Matches `CASTLE_SLOTS` in `gameData.js`. |
| `BuildingCategory.java` | Enum | `DEFENSE`, `RESOURCE`, `SPECIAL`, `CORE`. Appears in JSON as `defense`, `resource`, `special`, `core`. |
| `Role.java` | Enum | `USER`, `ADMIN`. |

### Tables created

`users`, `materials`, `castle_base`, `building`, `building_definition`, and one join table,
`castle_unlocked_building` (which locked buildings each castle has unlocked).

## The castle layout

One fixed layout, identical to the frontend grid (5 columns x 3 rows). Verified slot by slot against
`gameData.js`.

| Row | Col 1 | Col 2 | Col 3 | Col 4 | Col 5 |
|---|---|---|---|---|---|
| 1 | slot-1 defense | slot-2 core (Housing) | slot-3 core (Keep, 2 rows tall) | slot-4 core (Housing) | slot-5 defense |
| 2 | slot-6 resource | slot-7 special | (Keep) | slot-8 special | slot-9 resource |
| 3 | slot-10 defense | slot-11 resource | slot-12 resource | | |

Totals: 3 defense, 4 resource, 2 special, 3 core.

## Rules the entities enforce

- A building only fits a slot of its own category.
- Core buildings (Keep, Housing) are placed automatically when the castle is created. They cannot be
  placed by the player, moved, swapped or removed.
- Every other slot starts empty.
- A building marked locked cannot be placed until the player unlocks it.
- Rearranging swaps two buildings of the same category. Moving goes only to an empty slot of the same category.
- A castle has at most one building per slot (database rule on castle + slot).
- Payments are all-or-nothing: if any one currency is short, nothing is deducted.
- Levels, HP and balances cannot go below zero or above their caps.

## How the frontend data maps to the entities

| Frontend (`gameData.js` / API) | Backend |
|---|---|
| `building.id` (`wizard-tower`) | `BuildingDefinition.code`, serialized as `id` |
| `building.category` | `BuildingCategory`, serialized lowercase |
| `building.name`, `summary` | `BuildingDefinition.name`, `summary` |
| `building.stat` (`16 dps`) | `BuildingDefinition.stat` (computed from damage, or a label such as "Produces stone") |
| `building.cost` `{coins, knowledge, stones, woods}` | `BuildingDefinition.cost` (`BuildCost`), same keys |
| `building.locked` | **Per player**, so not on the catalog. Use `CastleBase.isUnlocked(definition)`. |
| `CASTLE_SLOTS` entries | `CastleBase.getSlots()`: `{id, col, row, rowSpan, category, buildingId, building}` |
| `mapUser`: `userId`, `username`, `email`, `materials.*` | `User` JSON (see below) |
| Upgrade button cost | `Building.getUpgradeCost()`, serialized as `upgradeCost` |
| Unlock button | `CastleBase.unlock(definition)` |
| Rearrange mode | `CastleBase.swapBuildings(slotA, slotB)` |

## Expected JSON

Derived from the getters and annotations; I could not run Jackson in my environment, so check the
first real response.

User (what `/auth/me` returns; `authApi.mapUser` reads these fields):

```json
{
  "userId": 1, "username": "Sam", "email": "sam@example.com", "role": "USER",
  "materials": { "materialsId": 1, "coins": 500, "diamonds": 50, "stone": 200, "wood": 200, "knowledge": 20 },
  "createdAt": "...", "updatedAt": "...", "lastLoginAt": "..."
}
```

One castle grid cell (an empty slot has `buildingId` and `building` as `null`):

```json
{
  "id": "slot-1", "col": 1, "row": 1, "rowSpan": 1, "category": "defense",
  "buildingId": "archer-tower",
  "building": {
    "buildingId": 12, "slot": "slot-1", "buildingLvl": 1, "buildingHp": 150, "maxBuildingHp": 150,
    "core": false, "maxLevel": false, "destroyed": false,
    "upgradeCost": { "coins": 100, "knowledge": 20, "stones": 80, "woods": 0 },
    "definition": {
      "id": "archer-tower", "name": "Archer Tower", "category": "defense", "summary": "...",
      "cost": { "coins": 100, "knowledge": 20, "stones": 80, "woods": 0 },
      "unlockedByDefault": true, "baseHp": 150, "baseDamage": 32, "stat": "32 dps"
    }
  }
}
```

## Catalog seed data

The 11 catalog rows, generated from the frontend's `BUILDINGS` and `CORE_BUILDINGS` so nothing is
retyped by hand. They must exist before the first signup, because creating a castle needs the
`keep` and `housing` rows.

| Code | Name | Category | Coins | Knowledge | Stones | Woods | Unlocked by default | Stat |
|---|---|---|---|---|---|---|---|---|
| `wizard-tower` | Wizard Tower | defense | 140 | 30 | 100 | - | yes | 16 dps |
| `archer-tower` | Archer Tower | defense | 100 | 20 | 80 | - | yes | 32 dps |
| `ballista` | Ballista | defense | 200 | 50 | 150 | - | yes | 40 dps |
| `crossbow-tower` | Crossbow Tower | defense | 100 | 20 | 40 | 100 | no | unknown (UI shows 'Locked') |
| `tesla-tower` | Tesla Tower | defense | 100 | 60 | - | - | no | unknown (UI shows 'Locked') |
| `quarry` | Quarry | resource | 100 | 20 | - | - | yes | Produces stone |
| `lumber-hut` | Lumber Hut | resource | 60 | 10 | - | - | yes | Produces wood |
| `brewery` | Brewery | special | 300 | 60 | - | - | yes | Focus boost |
| `study-hall` | Study Hall | special | 250 | 40 | - | - | yes | Knowledge bonus |
| `keep` | Keep | core | - | - | - | - | yes | (none) |
| `housing` | Housing | core | - | - | - | - | yes | (none) |

Not in the frontend, so you choose them: `baseHp` for every building (the earlier default was 100)
and the real damage of the two locked towers (the UI only shows "Locked").
Summaries, as written in `gameData.js`, go in `summary`.

## What changed from the previous package

- `BuildingType` became `BuildingCategory`; `MAIN` became `CORE` because the frontend's category is `core`.
- `CastleSlot` changed: ids are now `slot-1` to `slot-12`, with column, row and row span.
  The two top-row slots that used to be Special are now core (Housing), so Special went from 4 slots to 2.
- `BuildingDefinition` gained `code` and `unlockedByDefault`, and its costs became the embedded
  `BuildCost`. Fields renamed to the frontend's names (`buildingName` to `name`, `buildingDesc` to
  `summary`, `buildingType` to `category`).
- Removed as unused by the frontend: `requiredStudySessions`, `baseCapacity`, `knowledgeBonusPercent`
  (catalog) and `studySessionsCompleted` (user). They can come back when the Study Timer and Levels pages are built.
- Knowledge is a building cost again. Earlier I had dropped it; the frontend prices every building in knowledge.
- `CastleBase` now takes `(user, keep, housing)` to create the core buildings, tracks unlocks, and
  exposes `getSlots()`.
- `Materials.spendBuildCost` takes a `BuildCost` (coins, knowledge, stones, woods) instead of loose numbers.

## Decisions to confirm

1. **Housing in two top-row slots.** The first wireframe had Special buildings there; the frontend
   has Housing. I followed the frontend.
2. **Unlock and placement costs.** The Unlock button shows the building's listed cost. I did not decide
   whether placing an unlocked building charges that cost again. The entities only record the unlock;
   the service decides what to charge.
3. **Upgrade.** I assumed it acts on the tile selected in the castle and that level 1 to 2 costs the
   listed cost, level 2 to 3 costs double, and so on (`BuildingDefinition.getUpgradeCostFrom`). Change that one method to rebalance.
4. **Starting knowledge.** The backend starts new players at 20 (your `Materials`), while the frontend
   demo user and `INITIAL_KNOWLEDGE` use 128. Buildings cost 10 to 60 knowledge, so 20 allows one or two purchases.
5. **Empty tiles.** A new castle has only the three core buildings. The current `CastleGrid` assumes
   every slot has a building and would fail on an empty one, so it needs an empty-slot tile (the
   earlier mockups had the "+" tiles).
6. **Rearrange scope.** The entities only allow swaps within a category. The frontend currently does not restrict this.

## Not covered here (next layers)

The frontend calls `/auth/register`, `/auth/login`, `/auth/logout` and `/auth/me` (under `/api`, and
`vite.config.js` was not in the zip, so check whether it strips the `/api` prefix). Those need a
service using the Argon2 encoder, a security configuration, and session handling. Castle actions
(load castle, place, move or swap, unlock, upgrade) also need services and controllers that
run inside a transaction, because `getSlots()` reads lazy data. The pom changes for this are in `pomguide.md`.

## How this was checked

The entities were compiled and exercised with a small test (39 checks: placement, locks, core
protection, move and swap, upgrade cost, all-or-nothing payment) using stand-in annotation classes,
because Spring, Hibernate and MySQL are not available in my environment. The 12-slot layout was
compared with `gameData.js` by script. The real mapping test is the first start-up: run once with
`spring.jpa.hibernate.ddl-auto=create` against an empty database, then switch to `update` or `validate`.
