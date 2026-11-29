# pom.xml guide

What was changed in `pom.xml`, why, and what to edit when you use a different Java, Spring Boot or
library version. I could not run Maven in my environment, so the pom is checked for valid XML and
against the Spring Boot documentation, but not built. Run `mvn clean verify` once on your machine.

## 1. What changed

| # | Before | After | Why |
|---|---|---|---|
| 1 | `java.version` 25, but also `maven.compiler.source` / `target` 27 and a compiler plugin set to 27 | Only `<java.version>25</java.version>` | Two conflicting Java levels. The Boot parent sets `maven.compiler.release` from `java.version`, so the 27 values contradict it. Maven normally lets `release` win, so they were most likely ignored by the build, but an IDE can read them and set a language level your JDK cannot compile. Boot 4.1.1's own docs list Java 26 as its maximum, so 27 was also outside what that version supports. |
| 2 | `maven-compiler-plugin` pinned to 3.13.0 | Removed | The parent already manages and configures it (release level, UTF-8, `-parameters`). A pin only risks holding it on an older version than Boot expects. |
| 3 | No security dependency | `spring-boot-starter-security` | The frontend logs in through `/auth/login` with a session cookie, and you want Argon2 hashing. Both come from Spring Security. |
| 4 | No Argon2 support library | `bcprov-jdk18on` with `bouncycastle.version` 1.86 | Spring Security's `Argon2PasswordEncoder` requires BouncyCastle and does not pull it in. Without it, creating the encoder fails at runtime, not at compile time. |
| 5 | No validation dependency | `spring-boot-starter-validation` | The frontend's `validation.js` says the server must validate again (username 3 to 30 characters, email up to 255, password 8 to 128). |
| 6 | No security test dependency | `spring-boot-starter-security-test` (test scope) | Boot 4 has one test starter per technology. Security test helpers need this one. |
| 7 | Empty `<name/>`, `<description/>`, `<url/>`, `<licenses>`, `<developers>`, `<scm>` | `name` and `description` filled, empty blocks removed | Leftovers from the project generator. Harmless, but they clutter the file. |

Kept as they were: Boot parent `4.1.1`, `groupId` and `artifactId`, JPA, `spring-boot-starter-webmvc`,
devtools, the MySQL connector, the JPA and web test starters, and the Boot Maven plugin.

### Why Java 25

Java 25 is a long-term-support release, and a project compiled for 25 builds and runs on a newer JDK
too (26 or 27), because `release 25` only fixes the language level and the APIs the code may use. So `25` works whether your
machine has JDK 25, 26 or 27. Lowering it to 21 or 17 also works if that is what you installed.

## 2. Things to check that the pom cannot fix

- **Package versus groupId.** The pom's `groupId` is `com.ccs.fort`, but your entities are in
  `com.css.fort.Entity` (`ccs` against `css`). The groupId is only a label, so this does not break the build.
  It does matter for one thing: the class with `@SpringBootApplication` must be in `com.css.fort` or a parent
  of it, or Spring will not find your entities ("Not a managed type"). Check where that class lives.
- **Security locks everything.** Once the security starter is on the classpath, every endpoint needs a login
  until you write a security configuration. The frontend sends JSON `POST` requests with a session cookie and
  no CSRF token, so that configuration must allow `/api/auth/register` and `/api/auth/login` and handle CSRF
  deliberately (for a localhost demo, many projects disable it; do not do that in production).
- **Database settings** are not in the pom. They go in `application.properties` (MySQL URL, user, password,
  and `spring.jpa.hibernate.ddl-auto`).

## 3. What to change for a different version

### Java

Change only `<java.version>`. Rules:

- It must be at least 17 (the Boot 4 minimum) and no higher than the JDK that runs Maven.
- It should be no higher than the newest Java your Boot version supports.

| JDK on your machine | `java.version` | Boot parent |
|---|---|---|
| 17, 21 or 25 | the same number | 4.1.1 is fine |
| 26 | 25 or 26 | 4.1.1 is fine (its docs list 26 as the maximum) |
| 27 | 25 (safe), or 27 | 27 needs Boot 4.1.2 or newer (its docs list 27 as the maximum) |

The Java limits above come from the Spring Boot system-requirements pages: the page I found for 4.1.1 was a
development snapshot and lists Java 26, and the 4.1.2 page lists Java 27. Then make sure your IDE uses the same JDK
(Project SDK) and reload the Maven project. Check what Maven
actually uses with `mvn -v`: it shows the JDK from `JAVA_HOME`.

### Spring Boot

Change the number in the `<parent>` block, and nothing else for a patch update.

- **4.1.1 to 4.1.2:** a one-number change. 4.1.2 was released on October 23, 2026 and adds Java 27 support.
  Patch releases normally only contain fixes.
- **4.2.x:** I found 4.2.0 release candidates (October 2026) but could not confirm a final release. Read the
  "Upgrading from Spring Boot 4.1" notes first and check start.spring.io or Maven Central for the current version.
- **Back to 3.5.x:** possible, but I do not recommend it, because the 3.5 line ended open-source support on
  June 30, 2026. If you do, rename `spring-boot-starter-webmvc` to `spring-boot-starter-web`, replace the three
  `-test` starters with `spring-boot-starter-test` (plus `spring-security-test` for security tests), and
  expect Hibernate 6 and Spring Security 6. The entities still work, because they use `jakarta.persistence`.
- **Boot 2.x:** the entities will not work. Boot 2 uses `javax.persistence`, Boot 3 and 4 use `jakarta.persistence`.

After any Boot change, re-check three things: the Java table above, the starter names (they changed between
Boot 3 and 4), and the BouncyCastle line below.

### BouncyCastle (Argon2)

- Change `<bouncycastle.version>`. Any current `bcprov-jdk18on` release works; 1.86 (September 2026) was the
  newest I could confirm, so check Maven Central for newer.
- If a future Boot version manages BouncyCastle itself, delete the `<version>` line from the dependency and
  the property. See what Boot manages with `mvn help:effective-pom`.
- `bcpkix-jdk18on` also works (it brings `bcprov` with it), but it is larger and not needed for Argon2.

### MySQL and other managed libraries

Boot manages the version of the MySQL connector, Hibernate, Jackson and the rest, so you normally set nothing.
To override one, use the property name listed under "Dependency Versions Properties" in the Boot reference
for your version. Overriding a managed version can cause incompatibilities, so do it only for a reason.

### Maven itself

Boot 4.1 needs Maven 3.6.3 or newer.

## 4. Useful commands

| Command | Use |
|---|---|
| `mvn -v` | Which Maven and which JDK are being used |
| `mvn clean verify` | Full build and tests |
| `mvn dependency:tree` | Everything pulled in, and the versions chosen |
| `mvn help:effective-pom` | The final pom after the Boot parent is applied (shows the release level) |
| `mvn spring-boot:run` | Start the backend |

## 5. Common errors

| Error | Likely cause | Fix |
|---|---|---|
| `release version 27 not supported` or `invalid target release` | `java.version` is higher than the JDK running Maven | Lower `java.version`, or install and select the newer JDK |
| `Unsupported class file major version` | Your JDK is newer than the Spring Boot version understands | Move to a newer Boot patch (see the Java table) or compile for a lower `java.version` |
| `Could not find artifact` for a starter, or a starter that exists but has no effect | A starter name from the wrong Boot generation (for example `-webmvc` or the per-technology `-test` starters on Boot 3) | Use the names listed under "Back to 3.5.x" above for Boot 3, and the names in this pom for Boot 4 |
| `NoClassDefFoundError: org/bouncycastle/...` when creating the Argon2 encoder | BouncyCastle is missing | Keep the `bcprov-jdk18on` dependency |
| Every request returns 401 or redirects to a login page | The security starter is active with no configuration | Add a security configuration that permits the auth endpoints |
| `Not a managed type: class ...Entity` | The application class is outside `com.css.fort` | Move it into `com.css.fort`, or scan the entity package explicitly |
