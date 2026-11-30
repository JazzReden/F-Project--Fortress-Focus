# pom.xml Guide

What the pom contains, what changed from the previous version, and what to change if you use other versions.

## 1. The pom at a glance

| Setting | Value | Why |
|---|---|---|
| Parent | `spring-boot-starter-parent` **4.1.1** | Sets the compiler, plugin and dependency versions. Most dependencies below have no version because the parent decides it. |
| `java.version` | **25** | The only Java setting. The Boot parent turns it into the compiler release. |
| `bouncycastle.version` | **1.86** | Version of BouncyCastle, used only by the Argon2 password encoder. |

| Dependency | Needed for |
|---|---|
| `spring-boot-starter-data-jpa` | Entities and repositories (Hibernate). |
| `spring-boot-starter-webmvc` | REST controllers (the Boot 4 name; it was `spring-boot-starter-web` in Boot 3). |
| `spring-boot-starter-security` | Sessions, the security filter chain, `Argon2PasswordEncoder`. |
| `spring-boot-starter-validation` | `@Valid`, `@NotBlank`, `@Size` on the register and login requests. |
| `bcprov-jdk18on` (BouncyCastle) | Argon2 itself. Spring Security does not bring it along, so it is added here. |
| `spring-boot-devtools` | Auto-restart while developing. Runtime and optional only. |
| `mysql-connector-j` | JDBC driver for MySQL. Version comes from the parent. |
| `...-data-jpa-test`, `...-webmvc-test`, `...-security-test` | Tests (Boot 4 has one test starter per technology). |

## 2. What changed from the previous pom

| Change | Before | Now | Reason |
|---|---|---|---|
| Compiler settings | `maven.compiler.source/target` = **27**, plus a `maven-compiler-plugin` block with 27 | Removed | They contradicted `java.version` 25 and would fail on any JDK older than 27. The parent already compiles with `java.version`. |
| Empty metadata | Empty `<url/>`, `<licenses>`, `<developers>`, `<scm>` | Removed | Empty tags do nothing. |
| `name`, `description` | Empty | `fortress`, "Fortress Focus backend..." | Readable build output. |
| Security | Not present | `spring-boot-starter-security` + `spring-boot-starter-security-test` | Login sessions and password hashing. |
| Validation | Not present | `spring-boot-starter-validation` | Server-side form checks. |
| Argon2 | Not present | `bcprov-jdk18on` with `bouncycastle.version` | Required by `Argon2PasswordEncoder`. |
| Comments | None | One line per block | Each setting says why it is there. |

Nothing else was touched: the Boot version, `groupId`, `artifactId`, JPA, webmvc, devtools, MySQL and the Boot Maven plugin are as before.

## 3. What to change for other versions

### Java
- Change **only** `java.version`. Do not add `maven.compiler.*` or a compiler plugin block.
- The JDK you build with must be **at least** `java.version`. If you have JDK 21, set it to `21`. (Boot 4 needs Java 17 or newer; check the Boot release notes for the newest JDK it supports.)

### Spring Boot
- **Same minor line (4.1.x):** change the parent `<version>` only.
- **Boot 3.x:** change the parent version, then swap the starters that were renamed:

| This pom (Boot 4) | Boot 3.x |
|---|---|
| `spring-boot-starter-webmvc` | `spring-boot-starter-web` |
| `spring-boot-starter-data-jpa-test`, `...-webmvc-test`, `...-security-test` | one `spring-boot-starter-test` plus `org.springframework.security:spring-security-test` |

  The Java code (`jakarta.*` imports, Argon2 encoder, the auth classes) does not change for this. Jackson, Hibernate and Spring Security versions differ between Boot lines; they come from the parent.
- After any Boot change, run `mvn clean compile` and read the first error before anything else.

### BouncyCastle
- Change `bouncycastle.version` (one place). Use a released version of `bcprov-jdk18on` from Maven Central.
- If you stop using Argon2 (for example you switch to BCrypt), delete both the property and the `bcprov-jdk18on` dependency.

### MySQL
- The connector version is managed by the parent, so there is nothing to set. MySQL Server 8 or 9 both work. Connection settings live in `application.properties`, not in the pom.

### Release builds
- Remove `spring-boot-devtools`, or leave it: `optional` and `runtime` already keep it out of the packaged jar.

## 4. Things to know

- `groupId` is `com.ccs.fort` but the Java packages are `com.css.fort`. The build does not care, but pick one spelling before sharing the project.
- With the security starter on the classpath every URL is locked by default. `SecurityConfig` opens only `/api/auth/register` and `/api/auth/login`.
- The BouncyCastle version could not be checked against Maven Central while this was written. If Maven reports it cannot resolve `bcprov-jdk18on`, lower the version in the property.
