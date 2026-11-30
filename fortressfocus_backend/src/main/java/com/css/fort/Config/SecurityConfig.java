package com.css.fort.Config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

/**
 * Security rules: which URLs are public, how sessions are stored, and how passwords are hashed.
 * Sessions are a server-side HTTP session identified by an HTTP-only cookie (JSESSIONID),
 * so the React app stores no token.
 */
@Configuration
public class SecurityConfig {

    /**
     * Argon2id with the same settings as Spring Security's own defaults:
     * 16-byte salt, 32-byte hash, parallelism 1, 16 MiB memory (1 << 14 KiB), 2 iterations.
     * The parameters are stored inside each hash, so they can be raised later without breaking old hashes.
     * Needs BouncyCastle on the classpath (see the pom).
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new Argon2PasswordEncoder(16, 32, 1, 1 << 14, 2);
    }

    /** Where the sign-in is kept between requests: the HTTP session. */
    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    /** URL rules: register and login are public, everything else needs a signed-in user. */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                   SecurityContextRepository securityContextRepository) throws Exception {
        http
                // Prototype setting: the React app sends no CSRF token. See backend.md, "Known gaps".
                .csrf(AbstractHttpConfigurer::disable)
                .securityContext(context -> context.securityContextRepository(securityContextRepository))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login").permitAll()
                        .requestMatchers("/error").permitAll() // lets real error bodies through instead of a 401
                        .anyRequest().authenticated())
                // Not signed in: answer 401 with no body (the default would be 403).
                .exceptionHandling(errors -> errors.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                // POST /api/auth/logout ends the session and clears the cookie; answers 204.
                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT))
                        .deleteCookies("JSESSIONID"));
        return http.build();
    }
}
