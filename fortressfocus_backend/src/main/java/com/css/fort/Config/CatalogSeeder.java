package com.css.fort.Config;

import com.css.fort.Entity.BuildCost;
import com.css.fort.Entity.BuildingCategory;
import com.css.fort.Entity.BuildingDefinition;
import com.css.fort.Entity.CastleBase;
import com.css.fort.Repository.BuildingDefinitionRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Makes sure the building catalog contains the two core buildings at every startup.
 * Safe to run repeatedly: existing rows are updated, never duplicated. Other buildings
 * (towers, quarry, ...) are added here later, together with their costs.
 */
@Component
public class CatalogSeeder implements ApplicationRunner {

    /** Cost of building the SECOND housing: 50 coins, 20 stone, 40 wood (no knowledge). */
    public static final BuildCost HOUSING_COST = new BuildCost(50, 0, 20, 40);

    private final BuildingDefinitionRepository definitions;

    public CatalogSeeder(BuildingDefinitionRepository definitions) {
        this.definitions = definitions;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        upsert(CastleBase.KEEP_CODE, "Keep", "The heart of your castle. Stores your resources.", BuildCost.free(), 500);
        upsert(CastleBase.HOUSING_CODE, "Housing", "A place for your villagers to stay.", HOUSING_COST, 100);
    }

    /** Inserts the definition, or refreshes its text and cost when it already exists. */
    private void upsert(String code, String name, String summary, BuildCost cost, int baseHp) {
        BuildingDefinition definition = definitions.findByCode(code).orElse(null);
        if (definition == null) {
            definitions.save(new BuildingDefinition(code, name, BuildingCategory.CORE, summary, cost, baseHp));
        } else {
            definition.setName(name);
            definition.setSummary(summary);
            definition.setCost(cost);
        }
    }
}
