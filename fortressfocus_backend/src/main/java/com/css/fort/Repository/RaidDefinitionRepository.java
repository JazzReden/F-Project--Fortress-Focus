package com.css.fort.Repository;

import com.css.fort.Entity.RaidDefinition;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RaidDefinitionRepository extends JpaRepository<RaidDefinition, Long> {

    /** Finds a catalog entry by its code, e.g. "bandit-ambush". */
    Optional<RaidDefinition> findByCode(String code);

    /** Every stage in the order they unlock (sequence 1, 2, 3, ...). */
    List<RaidDefinition> findAllByOrderBySequenceAsc();
}
