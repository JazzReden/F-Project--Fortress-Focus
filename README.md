# Fortress Focus

A castle-building focus game. Build and upgrade defenses, produce wood and stone, and earn knowledge.

- **Frontend:** `fortress-frontend/` (React + Vite)
- **Backend:** `fortress-backend/` (Spring Boot + MySQL)

## Tech stack

| Layer | Technology | Version |
|---|---|---|
| Language (backend) | Java (JDK) | **25** (`java.version` in `pom.xml`) |
| Framework | Spring Boot (`spring-boot-starter-parent`) | **4.1.1** |
| Web | `spring-boot-starter-webmvc` | managed by Boot |
| Persistence | `spring-boot-starter-data-jpa` (Hibernate) | managed by Boot |
| Security | `spring-boot-starter-security`, session cookie login, Argon2 password hashing | managed by Boot |
| Argon2 library | BouncyCastle `bcprov-jdk18on` | 1.86 |
| Validation | `spring-boot-starter-validation` | managed by Boot |
| Database | MySQL + `mysql-connector-j` | MySQL 8+ |
| Build | Maven (Boot Maven plugin), run through IntelliJ | bundled with IntelliJ |
| Frontend | React / React DOM | ^18.3.1 |
| Frontend build | Vite + `@vitejs/plugin-react` | ^5.4.11 / ^4.3.4 |
| Node | Node.js | 18+ (20 or 22 LTS recommended) |

## Prerequisites

1. **JDK 25** (`java -version` must show 25).
2. **IntelliJ IDEA** (it imports the Maven `pom.xml` and downloads dependencies itself). Maven on the command line is optional.
3. **MySQL 8+** running on `localhost:3306`.
4. **Node.js 18+** and npm.

## 1. Database

Nothing to create by hand. The backend connects with `createDatabaseIfNotExist=true`, so the schema `fortress_focus` is created on first start, and Hibernate (`ddl-auto=update`) creates and updates the tables. The building catalog is seeded on startup.

Defaults are in `fortress-backend/src/main/resources/application.properties`:

| Setting | Default | Environment variable |
|---|---|---|
| URL | `jdbc:mysql://localhost:3306/fortress_focus?...` | `DB_URL` |
| Username | `root` | `DB_USERNAME` |
| Password | *(empty)* | `DB_PASSWORD` |

The default password is empty. This project's MySQL root password is `password`, so set it in IntelliJ: **Run > Edit Configurations > FortressApplication > Environment variables**, and add `DB_PASSWORD=password`. (Or edit the default in `application.properties`, for local use only.)

## 2. Run the backend

Open `fortress-backend/` in IntelliJ, wait for Maven to finish importing, then run **`FortressApplication`** (the green play button next to `main`). No `mvn spring-boot:run` is needed. The API starts at **http://localhost:8080**.

Startup is OK when the log ends with `Started FortressApplication` and no database error.

## 3. Run the frontend

From `fortress-frontend/`:

```bash
npm install
npm run dev
```

Open the URL Vite prints (normally **http://localhost:5173**). Register an account, and you are signed in with a castle.

Vite forwards every `/api` request to `http://localhost:8080` (see `vite.config.js`), so there is no CORS setup and the session cookie works. **Start the backend first**, or login and register will fail.

## Frontend-only demo (no backend)

Copy `.env` to `.env.local` and set:

```
VITE_MOCK_AUTH=true
```

Restart `npm run dev`. Login, register and the castle run in memory with a demo user. Data resets on refresh. Set it back to `false` to use the real backend.

## Build for production

```bash
cd fortress-frontend && npm run build     # output in dist/
cd fortress-backend && mvn clean package  # jar in target/ (needs Maven; or use IntelliJ's Maven panel > Lifecycle > package)
java -jar target/*.jar
```

When serving over HTTPS, enable `server.servlet.session.cookie.secure=true` in `application.properties`.

## Project layout

```
fortress-backend/src/main/java/com/css/fort/
  Config/ Controller/ Dto/ Entity/ Exception/ Repository/ Service/
fortress-frontend/src/
  api/ components/ context/ data/ utils/ styles.css
```

More detail: `fortress-backend/backend.md`, `fortress-backend/pomguide.md`, `fortress-frontend/frontend.md`.

## Troubleshooting

| Problem | Fix |
|---|---|
| `release version 25 not supported` / `invalid target release` | Your JDK is older than 25. Install JDK 25 and make sure `JAVA_HOME` points to it. |
| `Access denied for user 'root'` | Add `DB_PASSWORD=password` (or the right username/password) to the FortressApplication run configuration. |
| `Communications link failure` | MySQL is not running or not on port 3306. |
| Port 8080 already in use | Stop the other app, or change `server.port` and the proxy target in `vite.config.js`. |
| Login/register shows a network or proxy error | The backend is not running. Start it first. |
| Tables look wrong after an entity change | `ddl-auto=update` never drops anything. Drop the `fortress_focus` schema in Workbench and restart. |
| Port 5173 busy | Vite picks the next free port; use the URL it prints. |
