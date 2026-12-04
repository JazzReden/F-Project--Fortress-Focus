package com.css.fort.Repository;

import com.css.fort.Entity.UserGear;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserGearRepository extends JpaRepository<UserGear, Long> {

    /** Everything a user has earned, newest first. */
    List<UserGear> findByUserUserIdOrderByEarnedAtDesc(Long userId);
}
