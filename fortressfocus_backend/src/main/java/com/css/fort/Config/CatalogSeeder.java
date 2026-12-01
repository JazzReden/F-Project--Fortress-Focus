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
 * Makes sure the building catalog (core, resource, defense and special buildings with their costs) exists at every startup.
 * Safe to run repeatedly: existing rows are updated, never duplicated. Change a cost here and restart.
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
        BuildingCategory core = BuildingCategory.CORE;
        upsert(CastleBase.KEEP_CODE, "Keep", core, "The heart of your castle. Stores your resources.", BuildCost.free(), 500);
        upsert(CastleBase.HOUSING_CODE, "Housing", core, "A place for your villagers to stay.", HOUSING_COST, 100);

        // Resource. BuildCost order: coins, knowledge, stones, woods. The 2nd copy's price is in BuildRules.
        BuildingCategory resource = BuildingCategory.RESOURCE;
        upsert("quarry", "Quarry", resource, "Cuts raw stone from the hillside for your sturdier buildings.", new BuildCost(50, 5, 0, 0), 100);
        upsert("lumber-hut", "Lumber Hut", resource, "A small woodcutter's cabin that slowly gathers lumber for your castle.", new BuildCost(50, 5, 0, 0), 100);

        // Defense
        BuildingCategory defense = BuildingCategory.DEFENSE;
        upsert("wizard-tower", "Wizard Tower", defense, "Casts arcane bolts that hit several enemies at once.", new BuildCost(120, 20, 120, 40), 100);
        upsert("archer-tower", "Archer Tower", defense, "Shoots single-target arrows with deadly accuracy.", new BuildCost(100, 10, 100, 50), 100);
        upsert("ballista", "Ballista", defense, "Fires huge bolts that pierce armor. Slow to reload, heavy damage.", new BuildCost(200, 40, 100, 200), 100);
        upsert("crossbow-tower", "Crossbow Tower", defense, "Rapid-fire bolts for close-range defense.", new BuildCost(160, 40, 80, 160), 100);
        upsert("tesla-tower", "Tesla Tower", defense, "Chains lightning between nearby enemies.", new BuildCost(200, 50, 0, 0), 100);

        // Special (free)
        BuildingCategory special = BuildingCategory.SPECIAL;
        upsert("study-hall", "Study Hall", special, "A quiet hall where you review your knowledge and start studying.", BuildCost.free(), 100);
        upsert("brewery", "Brewery", special, "Brews tonics that boost your focus sessions.", BuildCost.free(), 100);
    }

    /** Inserts the definition, or refreshes its text and cost when it already exists. */
    private void upsert(String code, String name, BuildingCategory category, String summary, BuildCost cost, int baseHp) {
        BuildingDefinition definition = definitions.findByCode(code).orElse(null);
        if (definition == null) {
            definitions.save(new BuildingDefinition(code, name, category, summary, cost, baseHp));
        } else {
            definition.setName(name);
            definition.setSummary(summary);
            definition.setCost(cost);
        }
    }
}
