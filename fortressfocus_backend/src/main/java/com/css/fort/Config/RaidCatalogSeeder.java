package com.css.fort.Config;

import com.css.fort.Entity.RaidDefinition;
import com.css.fort.Repository.RaidDefinitionRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Makes sure the raid catalog (stages, their entry cost, rewards and duration) exists at every
 * startup. Safe to run repeatedly: existing rows are updated, never duplicated. Change a stage
 * here and restart. Stages unlock in sequence order; see RaidService.
 */
@Component
public class RaidCatalogSeeder implements ApplicationRunner {

    private final RaidDefinitionRepository raids;

    public RaidCatalogSeeder(RaidDefinitionRepository raids) {
        this.raids = raids;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        // code, name, sequence, summary, entry knowledge, reward coins, base duration (seconds), required defense DPS
        // All stages reward Coins only. Stage 1 allows the weak lone Wizard (5 dps); later stages require building & upgrading structures.
        upsert("goblin-skirmish", "Goblin Skirmish", 1,
                "A lone goblin scout guarding the forest path.", 0, 75, 60, 5);
        upsert("wolf-den", "Wolf Den", 2,
                "A pack of wolves denning near the old watchtower.", 5, 120, 90, 10);
        upsert("bandit-ambush", "Bandit Ambush", 3,
                "Bandits waiting to ambush travelers on the trade road.", 10, 180, 120, 20);
        upsert("orc-outpost", "Orc Outpost", 4,
                "A fortified orc camp guarding the mountain pass.", 15, 250, 150, 35);
        upsert("dragons-lair", "Dragon's Lair", 5,
                "A fiery ambush against a fierce young dragon.", 25, 350, 180, 55);
        upsert("cursed-ruins", "Cursed Ruins", 6,
                "Restless skeletons and shadow wraiths patrol the sunken temple.", 35, 475, 210, 80);
        upsert("troll-bridge", "Troll Bridge", 7,
                "Armored stone trolls block the river crossing with iron clubs.", 45, 620, 240, 115);
        upsert("wyvern-peak", "Wyvern Peak", 8,
                "Venomous wyverns swoop down from the jagged alpine cliffs.", 60, 800, 270, 155);
        upsert("obsidian-keep", "Obsidian Keep", 9,
                "Dark knights and siege engines guard the dread fortress gates.", 75, 1000, 300, 200);
        upsert("abyssal-citadel", "Abyssal Citadel", 10,
                "The final siege against the Dread Sovereign atop the Abyssal Citadel.", 100, 1500, 360, 260);
    }

    /** Inserts the stage, or refreshes its text, costs, coin reward, duration and required DPS when it already exists. */
    private void upsert(String code, String name, int sequence, String summary, int entryKnowledge,
                        int rewardCoins, int durationSeconds, int requiredDps) {
        RaidDefinition raid = raids.findByCode(code)
                .orElseGet(() -> new RaidDefinition(code, name, sequence, summary, entryKnowledge, rewardCoins, durationSeconds, requiredDps));
        raid.setName(name);
        raid.setSequence(sequence);
        raid.setSummary(summary);
        raid.setEntryKnowledge(entryKnowledge);
        raid.setRewardKnowledge(0);
        raid.setRewardXp(0);
        raid.setRewardCoins(rewardCoins);
        raid.setGearReward(null);
        raid.setDurationSeconds(durationSeconds);
        raid.setRequiredDps(requiredDps);
        raids.save(raid);
    }
}
