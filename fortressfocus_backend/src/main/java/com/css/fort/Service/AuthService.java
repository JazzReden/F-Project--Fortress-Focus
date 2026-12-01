package com.css.fort.Service;

import com.css.fort.Dto.RegisterRequest;
import com.css.fort.Entity.User;
import com.css.fort.Exception.ApiException;
import com.css.fort.Repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

/** Registration and credential checking. Hashing happens here, never in the entity or the browser. */
@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final CastleService castleService;

    // A real Argon2 hash that matches nobody. Login compares against it when the email is unknown,
    // so an unknown email takes as long as a wrong password and cannot be told apart by timing.
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, CastleService castleService) {
        this.users = users;
        this.castleService = castleService;
        this.passwordEncoder = passwordEncoder;
        this.dummyHash = passwordEncoder.encode("fortress-focus-dummy-password");
    }

    /**
     * Creates the account: hashes the password with Argon2 and inserts one row into users.
     * The starter castle (Keep + one Housing) is created in the same transaction.
     * The User constructor also creates the Materials row (starter balances) in the same save.
     * Throws 409 with fieldErrors when the display name or email is already taken.
     */
    @Transactional
    public User register(RegisterRequest request) {
        Map<String, String> taken = new LinkedHashMap<>();
        if (users.existsByUsernameIgnoreCase(request.username())) {
            taken.put("username", "That display name is already taken.");
        }
        if (users.existsByEmail(request.email())) {
            taken.put("email", "That email is already registered.");
        }
        if (!taken.isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "That account already exists.", taken);
        }

        User user = new User(request.username(), request.email(), passwordEncoder.encode(request.password()));
        try {
            // Flush now so a duplicate that slipped past the checks above fails here, not after returning.
            User saved = users.saveAndFlush(user);
            castleService.createStarterCastle(saved); // Keep + one Housing, same transaction
            return saved;
        } catch (DataIntegrityViolationException e) {
            // Two people registered the same name or email at the same moment.
            throw new ApiException(HttpStatus.CONFLICT, "That display name or email is already taken.");
        }
    }

    /**
     * Checks the email and password and records the login time. Returns the user, or throws 401
     * with one message for both "no such email" and "wrong password".
     */
    @Transactional
    public User authenticate(String email, String password) {
        User user = users.findByEmail(email).orElse(null);
        String hash = user == null ? dummyHash : user.getPasswordHash();
        boolean passwordMatches = passwordEncoder.matches(password, hash);

        if (user == null || !passwordMatches) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Incorrect email or password.");
        }
        user.recordLogin(); // saved when the transaction commits
        return user;
    }

    /** Loads the user behind a session, or empty if the account no longer exists. */
    @Transactional(readOnly = true)
    public Optional<User> findById(Long userId) {
        return users.findById(userId);
    }
}
