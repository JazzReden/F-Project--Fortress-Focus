package com.css.fort.Repository;

import com.css.fort.Entity.RaidProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RaidProgressRepository extends JpaRepository<RaidProgress, Long> {

    /** Every stage a user has at least started, in no particular order. */
    List<RaidProgress> findByUserUserId(Long userId);

    /** One user's progress on one stage, if they have started it. */
    Optional<RaidProgress> findByUserUserIdAndRaidDefinitionCode(Long userId, String code);

    /** The one raid (if any) currently in progress for a user. */
    Optional<RaidProgress> findByUserUserIdAndInProgressTrue(Long userId);
}
