# Fortress Focus: Backend Guide

Spring Boot 4.1.1, Spring Data JPA (Hibernate), Spring Security, MySQL. Java package root: `com.css.fort`.

## 1. Package map

```
src/main/java/com/css/fort/
  FortressApplication.java          Entry point (root package, so everything below is scanned)
  Entity/                           Database tables (unchanged by the auth work)
    User, Materials, CastleBase, Building, BuildingDefinition, BuildCost
    Role, BuildingCategory, CastleSlot   (enums)
  Repository/
    UserRepository.java             findByEmail, existsByEmail, existsByUsernameIgnoreCase
  Service/
    AuthService.java                register (hash + insert), authenticate (verify + record login), findById
  Controller/
    AuthController.java             POST /register, POST /login, GET /me  (all under /api/auth)
  Config/
    SecurityConfig.java             Argon2 encoder, session storage, URL rules, logout
  Dto/
    RegisterRequest, LoginRequest   Request bodies, with validation rules
    UserResponse                    What the API returns for a user (no password hash)
    ErrorResponse                   { message, fieldErrors }
  Exception/
    ApiException                    Error with an HTTP status
    ApiExceptionHandler             Turns exceptions into ErrorResponse JSON
src/main/resources/
  application.properties            MySQL connection, JPA, session cookie
```

Request path: **React -> Vite proxy (/api) -> AuthController -> AuthService -> UserRepository -> MySQL**.

## 2. Entity relations

```
users ──1:1── materials                    users.materials_id -> materials
  │
  └──1:1── castle_base                     castle_base.user_id -> users (unique)
              │
              ├──1:N── building            building.castle_id -> castle_base
              │          │                 unique (castle_id, castle_slot)
              │          └──N:1── building_definition    building.definition_id

building_definition  embeds BuildCost  ->  cost_coins, cost_knowledge, cost_stones, cost_woods
```

| Relation | Foreign key lives in | Cascade / loading | Meaning |
|---|---|---|---|
| `User` 1:1 `Materials` | `users.materials_id` (unique) | Cascade ALL, orphan removal, EAGER | Balances (coins, diamonds, stone, wood, knowledge). Created with the user, deleted with the user. |
| `CastleBase` 1:1 `User` | `castle_base.user_id` (unique) | LAZY, no cascade | One castle per user. `User` has no field pointing back, so deleting a user does not delete the castle (delete the castle first). |
| `CastleBase` 1:N `Building` | `building.castle_id` | Cascade ALL, orphan removal | Which building sits in which slot. An empty slot has no row. |
| `Building` N:1 `BuildingDefinition` | `building.definition_id` | EAGER | What kind of building it is (name, category, cost). Level and HP are per placed building. |

Other things the entities do:
- **Catalog vs placed:** `BuildingDefinition` is shared by all players (one row per catalog entry, `code` such as `wizard-tower`). `Building` is one player's placed copy.
- **Cost:** `BuildCost` is embedded, so there is no separate table. Its field names match the frontend's `cost` object.
- **Enums are code, not tables:** `Role` (USER, ADMIN), `BuildingCategory` (DEFENSE, RESOURCE, SPECIAL, CORE) and `CastleSlot`. They are stored as text.
- **Slot layout** (12 slots, mirrors `CASTLE_SLOTS` in the frontend's `gameData.js`):

| | col 1 | col 2 | col 3 | col 4 | col 5 |
|---|---|---|---|---|---|
| row 1 | slot-1 DEFENSE | slot-2 CORE (Housing) | slot-3 CORE (Keep, 2 rows) | slot-4 CORE (Housing) | slot-5 DEFENSE |
| row 2 | slot-6 RESOURCE | slot-7 SPECIAL | (Keep) | slot-8 SPECIAL | slot-9 RESOURCE |
| row 3 | slot-10 DEFENSE | slot-11 RESOURCE | slot-12 RESOURCE | | |

- **Core rules:** Keep and Housing are placed automatically and cannot be moved, removed or built.
- **Optimistic locking:** `Materials.version` stops two simultaneous requests from double-spending a balance.

## 3. Auth

### Register
`POST /api/auth/register` with `{ username, email, password }` ("Display name" on the form is sent as `username`).

1. Validation: username 3-30 characters, email format (max 255), password 8-128 characters. Failure: `400`.
2. Duplicate check on username (any letter case) and email. Failure: `409` with `fieldErrors`.
3. The password is hashed with **Argon2id** (`SecurityConfig.passwordEncoder`).
4. One save inserts the `users` row; the cascade also inserts its `materials` row with the starter balances (500 coins, 50 diamonds, 200 stone, 200 wood, 20 knowledge). `role` is `USER`.
5. Answers `201` with the user JSON. It does not sign in. The frontend calls login straight after.

### Login
`POST /api/auth/login` with `{ email, password, rememberMe }`.

1. Finds the user by email (stored lower-case) and verifies the password against the stored Argon2 hash.
2. Unknown email and wrong password both answer `401 "Incorrect email or password."`. For an unknown email the server still hashes against a dummy hash, so timing does not reveal which emails exist.
3. On success it updates `last_login_at`, creates a fresh session id (session fixation protection) and stores the sign-in in the HTTP session. The browser keeps it as the `JSESSIONID` cookie (HTTP-only, SameSite=Lax). The frontend stores no token.
4. Answers `200` with the user JSON.

### Other endpoints
| Call | Result |
|---|---|
| `GET /api/auth/me` | `200` user JSON when the cookie is valid, `401` (empty body) otherwise. The frontend calls it on page load to stay signed in after a refresh. |
| `POST /api/auth/logout` | `204`, session destroyed, cookie cleared. |
| Anything else under `/api` | `401` unless signed in. |

### JSON shapes
User (success body):
```json
{ "userId": 12, "username": "Dan", "email": "dan@example.com", "role": "USER",
  "materials": { "coins": 500, "diamonds": 50, "stone": 200, "wood": 200, "knowledge": 20 } }
```
Error body (`fieldErrors` keys are `username`, `email`, `password`; the frontend shows them under the input):
```json
{ "message": "That account already exists.",
  "fieldErrors": { "email": "That email is already registered." } }
```
This is exactly what the frontend's `authApi.js` and `client.js` read; no frontend change is needed.

### Security decisions
- **Hashing only on the server.** The browser sends the plain password over HTTPS; hashing in the browser would turn the hash into the password. `User.passwordHash` holds only the Argon2 hash and is never in any JSON.
- **Argon2 settings:** salt 16 bytes, hash 32 bytes, parallelism 1, memory 16 MiB, 2 iterations (Spring Security's own defaults). The settings are stored inside each hash, so they can be raised later and old hashes keep working. Needs BouncyCastle (in the pom).
- **Passwords never reach logs:** `toString()` of both request records leaves the password out.
- **Manual credential check** instead of a `UserDetailsService`. It is shorter for a bootstrap project; switch to `UserDetailsService` + `AuthenticationManager` if you later need lockouts or several login methods.

## 4. Run and check

1. **JDK:** the pom says `java.version` 25. If you run JDK 21, change it to 21 (see `pomguide.md`).
2. **Reset the schema once** (you said the database is disposable). In MySQL Workbench:
   ```sql
   DROP DATABASE IF EXISTS fortress_focus;
   ```
   Use your own schema name if it differs, and change the name in `spring.datasource.url` to match. Hibernate recreates the tables on start. (`ddl-auto=update` never drops old columns, so an old `users` table with `study_sessions_completed NOT NULL` would reject new inserts.)
3. **MySQL password:** edit `spring.datasource.password` in `application.properties`, or set the `DB_PASSWORD` environment variable. `DB_URL` and `DB_USERNAME` work the same way.
4. **Start:** `mvn spring-boot:run` (or run `FortressApplication` in your IDE). It listens on port 8080.
5. **Frontend:** in `.env.local` set `VITE_MOCK_AUTH=false` and `VITE_SKIP_LOGIN=false`, restart `npm run dev`, then register on the Register page and log in.
6. **Look at the data** in Workbench:
   ```sql
   SELECT user_id, username, email, role, LEFT(password_hash, 31) AS hash_start, last_login_at FROM users;
   SELECT * FROM materials;
   ```
   `hash_start` should read `$argon2id$v=19$m=16384,t=2,p=1$`, and `last_login_at` fills in after the first login.

Without the frontend (cookie jar keeps the session):
```bash
curl -i -c jar.txt -H "Content-Type: application/json" -d '{"username":"Dan","email":"dan@example.com","password":"longenough1"}' http://localhost:8080/api/auth/register   # 201
curl -i -c jar.txt -b jar.txt -H "Content-Type: application/json" -d '{"email":"dan@example.com","password":"longenough1","rememberMe":false}' http://localhost:8080/api/auth/login   # 200 + Set-Cookie
curl -i -b jar.txt http://localhost:8080/api/auth/me                    # 200
curl -i -b jar.txt -X POST http://localhost:8080/api/auth/logout        # 204
curl -i -b jar.txt http://localhost:8080/api/auth/me                    # 401
```
On Windows use `curl.exe` and escape the quotes, or use Postman.

### If something fails
| Symptom | Likely cause |
|---|---|
| `Access denied for user` | Wrong MySQL user or password (step 3). |
| `Field 'x' doesn't have a default value` / `Unknown column` | Old tables from the previous entities. Drop the schema (step 2). |
| `release version 25 not supported` | Your JDK is older than `java.version`. |
| `Could not find artifact ...bcprov...` | The `bouncycastle.version` in the pom does not exist. Pick a released one. |
| Register or login answers `401`/`403` from the start | `SecurityConfig` was not scanned. The main class must be in `com.css.fort`. |
| Register works but `/me` is `401` right after login | The browser is not sending the cookie. Use the Vite proxy (`/api`), not a different origin. |

## 5. Known gaps

- **Remember me** is sent by the frontend but ignored. The session lasts 30 minutes idle and the cookie ends when the browser closes.
- **CSRF protection is off** (the React app sends no token). Acceptable for local development with a SameSite=Lax cookie; before deploying, enable it with a cookie token and send it from `client.js`.
- **No castle is created at registration yet.** `new CastleBase(user, keep, housing)` needs catalog rows with the codes `keep` and `housing` in `building_definition`, and nothing seeds the catalog yet. Next step: seed the catalog (same data as the frontend's `gameData.js`) and create the castle inside `AuthService.register`.
- **Display names are unique** because of the entity constraint, so two players cannot share one.
- **No login throttling, forgot-password or email verification.** The "Forgot password?" link does nothing.
- **CORS** is not configured; it is not needed through the Vite proxy.
- **Cookie `Secure` flag** is off for plain-HTTP development. Turn it on behind HTTPS.
- **Schema changes** use `ddl-auto=update`; move to Flyway or Liquibase before real data matters.
- `Role.ADMIN` exists but there are no admin endpoints.

---

# Castle API (gameplay)

## Starter state
A new account gets, in the **same transaction** as the `users` row (`AuthService.register`):
- `materials`: 500 coins, 50 diamonds, 200 stone, 200 wood, 20 knowledge
- `castle_base` with two `building` rows: **Keep in slot-3** and **one Housing in slot-2**. Everything else, including the second housing slot (slot-4), is empty.

Accounts created before this change have no castle; `GET /api/castle` creates the starter castle the first time it is called.

## Endpoints (all need the session cookie; the user id comes from the session)
| Method | Path | Result |
|---|---|---|
| GET | `/api/castle` | `{ castleLvl, visualTier, defenderPower, healthPoints, maxHealthPoints, slots[], options[], stored[], production, materials }` |
| POST | `/api/castle/upgrade` | Body `{ "slotId": "slot-6" }`. Raises that building one level and charges the upgrade cost. 409 at max level or when unaffordable. |
| POST | `/api/castle/unequip` | Body `{ "slotId": "slot-6" }`. Moves a defense or resource building into storage. |
| POST | `/api/castle/equip` | Body `{ "storedId": 12, "slotId": "slot-1" }`. `slotId` is optional: without it the building takes the first empty slot of its category; with an occupied slot the two swap (the occupant goes to storage). |
| POST | `/api/castle/rearrange` | Body `{ "fromSlotId": "slot-6", "toSlotId": "slot-9" }`. Swaps two buildings of the same category, or moves one into an empty slot of that category. Free. Returns the same body as GET. |
| POST | `/api/castle/build` | Body `{ "slotId": "slot-6", "code": "quarry" }`. Builds it and returns the same body as GET. |

`slots[]` has all 12 slots: `{ id, col, row, rowSpan, category, building|null, canBuild }`. `building` is `{ buildingId, code, name, category, summary, level, hp, maxHp }`. `canBuild` is true for any empty slot.

`options[]` is everything the player can build: `{ code, name, category, summary, cost, built, lockedReason }`. `cost` is the price of the NEXT copy; `lockedReason` is null when buildable ("Already built." or "Build your second Housing first.").

Errors use `{ message, fieldErrors }`: **400** unknown slot/building or wrong category for the slot; **409** slot taken, limit reached, second-housing rule, not enough materials, or two purchases colliding; **401** not signed in.

## Levels and upgrades
| Category | Max level | What a level changes |
|---|---|---|
| Resource (Quarry, Lumber Hut) | **3** | Output and storage +50% of the base per level. |
| Defense (5 towers) | **20** (`Building.MAX_BUILDING_LEVEL`) | HP, damage per second, upgrade cost. No fire rate. |
| Core (Keep, Housing), Special (Study Hall, Brewery) | **1** | Never upgrade (409 "stays at level 1"). |

**Resource:** output 10 / 15 / 20 per minute, storage 250 / 375 / 500 per building at level 1 / 2 / 3. Upgrade price per current level: **100 coins + 10 knowledge** (level 1 to 2) and **200 coins + 20 knowledge** (level 2 to 3). These prices are my assumption (you had not given resource upgrade costs); change `BuildingDefinition.getUpgradeCostFrom`.

**Defense:**
- Base damage (dps at level 1, stored in `building_definition.base_damage`, label in `stat_label` as "10 dps"): Archer **10**, Crossbow **15**, Wizard **20**, Tesla **25**, Ballista **30**. These numbers are placeholders: edit them in `CatalogSeeder`.
- Damage at level L = base + (L - 1) x (base / 5). Use multiples of 5 for the base so it stays a whole number. The label shown for a building is that level's damage: "12 dps" at level 2.
- HP: each level adds `10 x level + 90` (110 at level 2, 120 at level 3, ...). Base HP is 100, so HP is always divisible by 10.
- Upgrade cost from level L: each material of the build cost x (2 + L) / 2, rounded to a multiple of 5 (x1.5, x2, x2.5 ...). Example, Archer Tower level 1 to 2: 150 coins, 15 knowledge, 150 stones, 75 woods. All values are divisible by 5. Defense max level and cost formula are my assumptions.

`stat_label` is null for every building except defense. Nothing attacks yet: that belongs to the Defense page.

In the response, a placed building now has `level, maxLevel, hp, maxHp, statLabel, perMinute, storage, canUnequip, upgradeCost, next`. `upgradeCost` and `next` (`{ level, maxHp, statLabel, perMinute, storage }`, the next level's stats for the preview) are null at max level. `options[].statLabel` is the level 1 label.

Production and storage use each building's level: a level 3 Quarry adds 20 stone per minute and 500 storage. Upgrading pays out the production earned so far at the old rate first.

## Removed: castle_unlocked_building (dropped automatically)
The unlock feature was never used, so the `castle_unlocked_building` join table mapping, `CastleBase.isUnlocked/unlock` and the "locked" check in `placeBuilding` are gone. Hibernate never drops tables, so remove the old table once by hand:
```sql
DROP TABLE IF EXISTS castle_unlocked_building;
```
`building_definition.unlocked_by_default` is also unused now, but it was left alone on purpose: it is a NOT NULL column, so deleting the Java field would make the next new definition fail to insert on an existing database. Remove the field and the column together (`ALTER TABLE building_definition DROP COLUMN unlocked_by_default;`) when you want to.

## Resource production and storage
- A **Quarry** gives **10 stone per minute** at level 1, a **Lumber Hut 10 wood per minute** (15 at level 2, 20 at level 3). Nothing to claim: it is added to `materials` automatically.
- Each building has its own clock (`building.last_produced_at`). Only **whole minutes** are paid; leftover seconds carry over. The payout is computed at the start of every castle request (`CastleService.settleProduction`) inside the same transaction, so it is saved in the database together with everything else. It also works while the player is away: when they come back, all the minutes earned (up to the cap) are paid at once.
- The frontend calls `GET /api/castle` when `production.secondsToNext` runs out, which is what makes resources arrive every minute.
- **Storage cap:** 250 stone per equipped level 1 Quarry (375 at level 2, 500 at level 3), the same for wood and Lumber Huts. Production stops at the cap. Balances already above the cap (the 200 starter stone/wood with no building, or leftovers from spending) are never reduced, and spending is never limited by the cap.
- Because production is settled before every change, a building you add later does not earn minutes retroactively, and an unequipped building stops producing immediately.
- `production` in the response: `{ stonePerMinute, woodPerMinute, stoneCap, woodCap, secondsToNext (-1 = nothing produces), gainedStone, gainedWood }`. `gained*` is what THIS request paid out; the frontend shows it as the "+10" indicator.

## Unequip, storage and limits
- Only **defense and resource** buildings can be unequipped (not core, not special). The building moves to the new `stored_building` table with its level and HP (a new table, so `ddl-auto=update` creates it and no manual SQL is needed). It produces nothing while stored, and does not count towards storage caps.
- Stored buildings still **count as owned** for limits, so you cannot build a second copy of something you have in storage.
- **Defense: one of each type** (Wizard, Archer, Ballista, Crossbow, Tesla). Resource stays 2 Quarries and 2 Lumber Huts. Existing duplicates from earlier tests are kept but no more can be built.
- Equip: with no `slotId` it uses the first empty slot of the category; when the category is full, pass the slot to swap with (409 "No empty defense slot. Choose a building to swap with." otherwise).
- `slots[].building.canUnequip` tells the UI whether to show the Unequip button; `stored[]` is `{ storedId, code, name, category, summary, level, hp, maxHp, produces, perMinute }`.

## Rearrange rules
`CastleService.rearrange` uses `CastleBase.swapBuildings` / `moveBuilding`. 400: unknown slot, same slot, or different categories. 409: Keep/Housing (core) cannot move, or the source slot is empty. Swapping exchanges the contents (building type, level, HP) so the unique (castle, slot) key is never broken.

## Building costs (CatalogSeeder + BuildRules)
Costs are coins / knowledge / stones / woods. Edit `CatalogSeeder` and restart to change a price.

| Building | Category | Cost | Limit |
|---|---|---|---|
| Keep | core | free (at signup) | 1 |
| Housing | core | 1st free (signup); 2nd 50 coins, 20 stones, 40 woods | 2 |
| Quarry | resource | 1st: 50 coins, 5 knowledge. 2nd: 100 coins, 10 knowledge | 2 |
| Lumber Hut | resource | same as Quarry | 2 |
| Wizard Tower | defense | 120 coins, 20 knowledge, 120 stones, 40 woods | 1 |
| Archer Tower | defense | 100 coins, 10 knowledge, 100 stones, 50 woods | 1 |
| Ballista | defense | 200 coins, 40 knowledge, 100 stones, 200 woods | 1 |
| Crossbow Tower | defense | 160 coins, 40 knowledge, 80 stones, 160 woods | 1 |
| Tesla Tower | defense | 200 coins, 50 knowledge | 1 |
| Study Hall | special | free | 1 |
| Brewery | special | free | 1 |

Rules in `BuildRules`: the 2nd Quarry / Lumber Hut needs the 2nd Housing built first; defense towers: one of each type (stored ones count), 3 defense slots. A building must match the slot category (defense 3, resource 4, special 2, core 2 housing).

## New classes
| Class | Role |
|---|---|
| `Config/CatalogSeeder` | Idempotent upsert of the `keep` and `housing` definitions at startup. Other buildings come later. |
| `Repository/CastleRepository`, `BuildingDefinitionRepository` | Castle by user id; definition by code. |
| `Entity/StoredBuilding` | Unequipped building (own table). |
| `Service/BuildRules` | Limits, the second-housing rule and the 2nd quarry/lumber price. Output, storage, damage and max level are per level in `Building` / `BuildingDefinition`. |
| `Dto/UpgradeRequest` | Body of `POST /upgrade`. |
| `Service/CastleService` | `createStarterCastle`, `getCastle`, `build`. Uses `TransactionTemplate` so a purchase (check slot, check balance, spend, place) is one transaction. |
| `Controller/CastleController` | The two endpoints. |
| `Dto/BuildRequest`, `RearrangeRequest`, `UnequipRequest`, `EquipRequest` | Request bodies. |
| `Dto/CastleResponse` | Response records (slots, cost, buildings, balances). |

## Changed
- `Entity/CastleBase`: the constructor places Keep + **one** Housing; new `canBuildHousing()` and `buildHousing()`.
- `Service/AuthService`: creates the starter castle at registration.
- `Dto/UserResponse`: `MaterialsResponse.from(Materials)`.

## Double-spend protection
`Materials` has `@Version`. Two simultaneous Build requests: the second fails to commit and the player gets a 409; the unique `(castle, slot)` key blocks a double placement as well.

## Clean start
If you have old rows from earlier runs, empty the schema (or delete the accounts) once, then restart. `ddl-auto=update` creates the new tables.

## Entity changes for production and storage
- `Entity/BuildingDefinition`: `getDamageAtLevel`, `getStatAtLevel`, new `getUpgradeCostFrom`.
- `Entity/Building`: `getMaxLevel`, `productionAt`, `storageAt`, `hpGainAt`, `getDamage`, `getStatLabel`; `last_produced_at` column (new, nullable; null rows start counting now), `collectProductionMinutes`, constructor from a stored building, `swapContentWithStored`.
- `Entity/CastleBase`: `storedBuildings`, `unequipBuildingAt`, `equipStored`, `canUnequip`.
- `Entity/StoredBuilding`: new.

---

# Raid API (Levels page)

The castle's Study Hall and Brewery feed Knowledge in; the Levels page spends it on raids, a
sequence of PVE stages that pay out Knowledge, XP and (sometimes) a piece of gear. Same shape as
the Castle API: every raid endpoint answers the full `RaidResponse` (all stages + gear + balances
+ XP), so the frontend never has to merge a partial update by hand.

## Starter state
A new account has no `raid_progress` rows at all: an un-started stage simply has no row. The
first stage (sequence 1) is always unlocked; every later stage stays locked until the previous
one (by sequence) is cleared.

## Endpoints (all need the session cookie; the user id comes from the session)
| Method | Path | Result |
|---|---|---|
| GET | `/api/raids` | `{ stages[], gear[], materials, xp, lastReward }` (`lastReward` is always null here) |
| POST | `/api/raids/{code}/start` | Spends the entry cost and marks `{code}` in progress. |
| POST | `/api/raids/{code}/finish` | Pays Knowledge, XP and gear for `{code}` and marks it cleared. |
| POST | `/api/raids/{code}/abandon` | Leaves `{code}` with no reward; the entry cost is not refunded. |

`stages[]`: `{ code, name, summary, sequence, entryKnowledge, rewardKnowledge, rewardXp, gearReward,
durationSeconds, locked, lockedReason, cleared, timesCleared, lastDurationSeconds, inProgress,
secondsRemaining }`. `lockedReason` is null when the stage can be started. `secondsRemaining` is
null unless this is the stage currently in progress (computed from `started_at`, not stored).
`lastDurationSeconds` is null until the stage has been cleared at least once.

`gear[]`: `{ name, raidCode, earnedAt }`, newest first. There is no equip system yet (see the
written use cases, UC-16): this is only a record of what a player has earned.

`lastReward` is null on every response except a successful `finish`, where it is
`{ raidCode, raidName, rewardKnowledge, rewardXp, gearReward }` -- the same "what did THIS request
just pay out" idea as `CastleResponse.ProductionResponse.gainedStone/gainedWood`.

Errors use `{ message, fieldErrors }`: **404** unknown raid code; **409** locked (previous stage
not cleared), another raid already in progress, not enough Knowledge to start, not actually in
progress, or finished too early (the server, not the browser countdown, decides when a raid may be
finished); **401** not signed in.

## Rules
- **One stage unlocks the next.** `RaidService.lockedReasonFor` only looks at the immediately
  previous stage by `sequence`, so stage 3 needs stage 2 cleared, not stage 1.
- **One raid at a time.** Starting a raid while another is `in_progress = true` is a 409
  ("Finish or retreat from X first."), checked across all of the player's stages.
- **The clock is server-side.** `RaidProgress.startedAt` is set when the raid starts;
  `finish` computes elapsed seconds from it and refuses (409) if less than the stage's
  `durationSeconds` has passed. The frontend's visible countdown is cosmetic, not the source of truth.
- **No refund on retreat.** `abandon` just stops the attempt; the Knowledge already spent to start
  it stays spent.
- **Re-clearing** a stage is allowed and re-pays the reward and gear every time (`timesCleared`
  increments); it does not unlock anything further than it already has.

## New classes
| Class | Role |
|---|---|
| `Entity/RaidDefinition` | Catalog entry: one row per stage, seeded by `RaidCatalogSeeder`. |
| `Entity/RaidProgress` | One row per (user, stage) once started: cleared/in-progress state, `started_at`, last clear's duration. |
| `Entity/UserGear` | One row per gear piece earned (name + which raid + when). |
| `Config/RaidCatalogSeeder` | Idempotent upsert of the five raid stages at startup, same pattern as `CatalogSeeder`. |
| `Repository/RaidDefinitionRepository`, `RaidProgressRepository`, `UserGearRepository` | Lookups by code, by user, and the one in-progress raid. |
| `Service/RaidService` | `list`, `start`, `finish`, `abandon`. Catches the same optimistic-lock conflict as `CastleService` and turns it into a 409. |
| `Controller/RaidController` | The four endpoints under `/api/raids`. |
| `Dto/RaidResponse` | `StageResponse`, `GearResponse`, `RewardResponse`. |

## Changed
- `Entity/User`: new `xp` column (starts at 0) and `addXp(int)`. Raids are the only source of XP.
- `Dto/UserResponse`: now includes `xp`.

## Raid catalog (RaidCatalogSeeder)
Edit `RaidCatalogSeeder` and restart to change a stage's numbers.

| Stage | Entry (Knowledge) | Reward | Gear | Duration |
|---|---|---|---|---|
| Goblin Skirmish | free | 8 Knowledge, 20 XP | -- | 60s |
| Wolf Den | 5 | 12 Knowledge, 35 XP | Leather Gloves | 90s |
| Bandit Ambush | 10 | 18 Knowledge, 60 XP | Iron Buckler | 134s |
| Orc Outpost | 15 | 25 Knowledge, 90 XP | Steel Greaves | 165s |
| Dragon's Lair | 25 | 40 Knowledge, 150 XP | Dragon Scale Shield | 220s |

## Clean start
`raid_progress` and `user_gear` are new tables; `ddl-auto=update` creates them, no manual SQL
needed. If you already dropped the schema for an earlier change, nothing extra to do here.


## Brewery and the knowledge boost

Sacrifice wood and stone to brew a tonic; the next completed study quest earns 50% more knowledge.

- **Storage:** `users.knowledge_boost` (boolean, default false). `User.hasKnowledgeBoost / activateKnowledgeBoost / consumeKnowledgeBoost`. Hibernate adds the column on the next start (`ddl-auto=update`); existing users get `false`.
- **Endpoints** (`BreweryController`, user from the session):
  - `GET /api/brewery` returns `{ boostActive, boostPercent, woodCost, stoneCost, materials }`.
  - `POST /api/brewery/brew` pays the cost, sets the flag, returns the same shape. `409` if a tonic is already waiting or wood/stone is short.
- **Numbers** (constants in `BreweryService`): cost 50 wood + 50 stone, boost 50%. One tonic at a time, so materials are never wasted.
- **Rule:** base reward stays 1 knowledge per completed minute. With the tonic: `base + (base * 50) / 100` using integer division, so it is always a whole number rounded down (25 -> 37, 5 -> 7, 1 -> 1). Applied in `StudySessionService.completeSession`, then the flag is reset. Giving up a quest keeps the tonic. A quest that earns 0 keeps it too.
- **Study responses:** `POST /api/sessions/{id}/complete` also returns `boostApplied` and `boostBonus`; `GET /api/sessions/today` also returns `boostActive`.

### Study endpoints now use the signed-in user
`/api/sessions/*` and `/api/subjects/*` no longer take a `userId` from the request (it was hard-coded to 1 in the frontend). The id comes from the session like every other controller, and `complete`/`abandon` answer `404` for a session that belongs to someone else. `StudySessionService.completeSession/abandonSession` now take `(userId, sessionId)`.

### Old table cleanup
`Config/LegacyTableCleanup` runs `DROP TABLE IF EXISTS castle_unlocked_building` at startup. It does nothing once the table is gone, so you can delete the class later. Manual equivalent: `DROP TABLE IF EXISTS castle_unlocked_building;`
