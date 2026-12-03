# Fortress Focus Copilot Instructions

## Repository layout

- `fortressfocus_frontend/` is a React 19 + Vite application.
- `fortressfocus_backend/` is a Spring Boot 4.1.1 + Maven + JPA/MySQL application.
- The Vite dev server is the public entry in development: it forwards `/api` requests to `http://localhost:8080` in `vite.config.js`.
- Project-specific setup and endpoint details are in `fortressfocus_backend/backend.md`, `fortressfocus_backend/pomguide.md`, and `fortressfocus_frontend/frontend.md`; use these before changing the data model or API contracts.

## Build and run

Start MySQL and set `DB_PASSWORD` when needed. The backend uses JDK 25 and MySQL schema `fortress_focus`.

```powershell
# Backend
cd fortressfocus_backend
.\mvnw.cmd spring-boot:run
.\mvnw.cmd clean compile
.\mvnw.cmd clean package

# Frontend
cd fortressfocus_frontend
npm install
npm run dev
npm run build
npm run lint
npm run preview
```

Run the frontend from `fortressfocus_frontend/`; normally it is available at `http://localhost:5173` and proxies API calls to port 8080.

Backend tests currently do not exist in `src/test/`, so there is no repository test suite to run yet. When tests are added, use Maven's test selector:

```powershell
cd fortressfocus_backend
.\mvnw.cmd -Dtest=ClassName test
.\mvnw.cmd -Dtest=ClassName#methodName test
```

There is no frontend test script in `package.json`.

## Architecture

### Frontend

- `src/main.jsx` mounts `App`; `src/App.jsx` owns the provider stack and page routing.
- `ThemeProvider`, `AuthProvider`, and `GameProvider` contain cross-page state and expose `useTheme()`, `useAuth()`, and `useGame()` hooks.
- `GameProvider` is mounted only after authentication. Its reducer owns navigation, castle selections, rearrangement state, raid state, and server snapshots.
- `src/api/client.js` is the shared fetch wrapper. It calls `/api`, sends same-origin credentials, and throws `ApiError` with `status`, `message`, and `fieldErrors`.
- Feature API modules (`authApi.js`, `castleApi.js`, `raidApi.js`) keep HTTP/mock behavior out of components.
- `VITE_MOCK_AUTH=true` enables in-memory auth/castle/raid behavior. It is for frontend-only development; restart Vite after changing Vite environment variables.
- `src/data/gameData.js` contains frontend navigation, categories, building metadata, and layout constants. Server-driven castle and raid state is not reconstructed directly from this file.

### Backend

- `com.css.fort.Controller` exposes REST endpoints.
- `com.css.fort.Service` contains gameplay and transaction rules.
- `com.css.fort.Entity` defines JPA entities; `com.css.fort.Repository` provides persistence operations.
- `com.css.fort.Dto` contains request/response shapes, commonly records.
- `CatalogSeeder` and `RaidCatalogSeeder` upsert configuration at startup; change catalog definitions there rather than seeding ad hoc SQL.
- Authentication is session-based. `SecurityConfig` stores the principal as the user ID and protects all endpoints except public register/login.
- Mutating castle operations run through `CastleService` and `TransactionTemplate`, pay out due production first, and apply the change as one database transaction.

## API and state conventions

- Keep the authenticated user ID in `Authentication.getPrincipal()`; do not accept a user ID in request bodies for castle or raid operations.
- Backend validation uses `@Valid` DTO fields and `ApiExceptionHandler`'s JSON shape: `{ "message": "...", "fieldErrors": { "field": "..." } }`.
- Frontend forms should preserve `ApiError.fieldErrors` and map them to their fields through `api/client.js` and feature API modules.
- Use Spring's session cookie for authentication. The browser stores no token; API requests require `credentials: 'same-origin'`.
- Castle and raid endpoints should return an updated snapshot where applicable rather than requiring the frontend to infer server-owned balances or state.
- Resource/defense building production uses whole-minute payouts with per-building clocks and caps in `CastleService`.
- Keep frontend mock behavior aligned with backend rules for unlocked stages, costs, maxima, storage, and production.

## Persistence and configuration

- JPA uses `spring.jpa.hibernate.ddl-auto=update`. It creates missing tables/columns but is not a migration system.
- Database credentials are overridden with `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`.
- Do not add compiler `source`/`target` settings or a duplicate Maven compiler plugin; `pom.xml` is the source of truth for Java 25.
- Argon2 password hashes are managed by `SecurityConfig` and `AuthService`; password hashing and credential timing behavior belong in the backend service layer.

## High-risk areas

- `SecurityConfig.java`: changing session or authorization behavior can expose all endpoints or break the React session flow.
- `CastleService.java` and `BuildRules.java`: preserve balance, slot-category, housing, upgrade-level, and optimistic-locking rules.
- `RaidService.java`: enforce one in-progress raid, sequential unlocks, entry costs, and finish timing in the backend.
- `GameContext.jsx`: preserve silent castle refresh behavior and reducer state when changing API response handling.
- `styles.css`: component and layout styling is centralized in this one file.
