package com.css.fort.Controller;

import com.css.fort.Dto.LoginRequest;
import com.css.fort.Dto.RegisterRequest;
import com.css.fort.Dto.UserResponse;
import com.css.fort.Entity.User;
import com.css.fort.Exception.ApiException;
import com.css.fort.Service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Optional;

/**
 * Auth endpoints used by the React login and register pages.
 *   POST /api/auth/register  create an account (does not sign in)
 *   POST /api/auth/login     check credentials and start a session cookie
 *   GET  /api/auth/me        who is signed in (401 if nobody)
 * Logout (POST /api/auth/logout) is handled by Spring Security, see SecurityConfig.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final SecurityContextRepository securityContextRepository;

    public AuthController(AuthService authService, SecurityContextRepository securityContextRepository) {
        this.authService = authService;
        this.securityContextRepository = securityContextRepository;
    }

    /** Inserts the user (and its starter Materials) and returns it with 201. */
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
        User user = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(UserResponse.from(user));
    }

    /** Verifies the credentials, stores the sign-in in the HTTP session and returns the user. */
    @PostMapping("/login")
    public UserResponse login(@Valid @RequestBody LoginRequest request,
                              HttpServletRequest httpRequest,
                              HttpServletResponse httpResponse) {
        User user = authService.authenticate(request.email(), request.password());
        signIn(user, httpRequest, httpResponse);
        return UserResponse.from(user);
    }

    /** Returns the signed-in user. Anonymous callers never get here: Spring Security answers 401. */
    @GetMapping("/me")
    public UserResponse me(Authentication authentication, HttpServletRequest httpRequest) {
        Long userId = (Long) authentication.getPrincipal();
        Optional<User> user = authService.findById(userId);

        if (user.isEmpty()) {
            // The account was deleted while the session was still alive.
            SecurityContextHolder.clearContext();
            HttpSession session = httpRequest.getSession(false);
            if (session != null) {
                session.invalidate();
            }
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Please sign in again.");
        }
        return UserResponse.from(user.get());
    }

    /** Marks the user as signed in for the rest of this session (the cookie the browser keeps). */
    private void signIn(User user, HttpServletRequest request, HttpServletResponse response) {
        // New session id on login, so an id planted before login cannot be reused (session fixation).
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }

        // The principal is the user id; /me reads it back. The role becomes a ROLE_ authority.
        Authentication authentication = UsernamePasswordAuthenticationToken.authenticated(
                user.getUserId(), null, List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response); // writes it into the session
    }
}
