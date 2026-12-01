package com.css.fort.Repository;

import com.css.fort.Entity.BuildingDefinition;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BuildingDefinitionRepository extends JpaRepository<BuildingDefinition, Long> {

    /** Finds a catalog entry by its code, e.g. "keep" or "housing". */
    Optional<BuildingDefinition> findByCode(String code);
}
