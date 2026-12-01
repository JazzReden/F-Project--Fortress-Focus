package com.css.fort.Repository;

import com.css.fort.Entity.CastleBase;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CastleRepository extends JpaRepository<CastleBase, Long> {

    /** The castle that belongs to one user. */
    Optional<CastleBase> findByUserUserId(Long userId);

    boolean existsByUserUserId(Long userId);
}
