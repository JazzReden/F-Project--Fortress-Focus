package com.css.fort.Repository;

import com.css.fort.Entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/** Database access for the users table. Spring Data builds the queries from the method names. */
public interface UserRepository extends JpaRepository<User, Long> {

    /** Login lookup. The email must already be trimmed and lower-case (User stores it that way). */
    Optional<User> findByEmail(String email);

    /** True if the email is already registered. */
    boolean existsByEmail(String email);

    /** True if the display name is taken, ignoring upper/lower case. */
    boolean existsByUsernameIgnoreCase(String username);
}
