package com.css.fort.service;

import com.css.fort.Dto.RaidResponse;
import com.css.fort.Entity.BuildCost;
import com.css.fort.Entity.BuildingCategory;
import com.css.fort.Entity.BuildingDefinition;
import com.css.fort.Entity.CastleBase;
import com.css.fort.Entity.CastleSlot;
import com.css.fort.Entity.Materials;
import com.css.fort.Entity.RaidDefinition;
import com.css.fort.Entity.RaidProgress;
import com.css.fort.Entity.User;
import com.css.fort.Exception.ApiException;
import com.css.fort.Repository.CastleRepository;
import com.css.fort.Repository.RaidDefinitionRepository;
import com.css.fort.Repository.RaidProgressRepository;
import com.css.fort.Repository.UserGearRepository;
import com.css.fort.Repository.UserRepository;
import com.css.fort.Service.RaidService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RaidServiceTest {

    @Mock private RaidDefinitionRepository definitions;
    @Mock private RaidProgressRepository progresses;
    @Mock private UserGearRepository gearRepository;
    @Mock private UserRepository users;
    @Mock private CastleRepository castles;

    private RaidService service;

    @BeforeEach
    void setUp() {
        service = new RaidService(definitions, progresses, gearRepository, users, castles);
    }

    @Test
    void effectiveDurationSeconds_onlySpeedsUpAboveRequiredDpsAndRespectsFloor() {
        // Meeting exact requirement takes full base duration
        assertEquals(180, RaidService.effectiveDurationSeconds(180, 55, 55));
        assertEquals(60, RaidService.effectiveDurationSeconds(60, 5, 5));

        // Exceeding required DPS speeds up clears proportionally
        assertEquals(48, RaidService.effectiveDurationSeconds(60, 5, 10));
        assertEquals(90, RaidService.effectiveDurationSeconds(180, 55, 125));

        // Capped at 40% of base duration (or 15s floor)
        assertEquals(24, RaidService.effectiveDurationSeconds(60, 5, 500));
        assertEquals(15, RaidService.effectiveDurationSeconds(30, 5, 500));
    }

    @Test
    void start_allowsWeakFallbackWizardOnStage2DespiteLowDps() {
        User user = new User("defender", "def@test.com", "hashed");
        RaidDefinition stage1 = new RaidDefinition("goblin-skirmish", "Goblin Skirmish", 1, "Stage 1", 0, 75, 60, 5);
        RaidDefinition stage2 = new RaidDefinition("wolf-den", "Wolf Den", 2, "Stage 2", 5, 120, 90, 10);

        RaidProgress cleared1 = new RaidProgress(user, stage1);
        cleared1.begin(60);
        cleared1.clear(60);

        java.util.List<RaidProgress> userProgress = new java.util.ArrayList<>(List.of(cleared1));
        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(progresses.findByUserUserIdAndInProgressTrue(1L)).thenReturn(Optional.empty());
        when(definitions.findByCode("wolf-den")).thenReturn(Optional.of(stage2));
        when(definitions.findAllByOrderBySequenceAsc()).thenReturn(List.of(stage1, stage2));
        when(progresses.findByUserUserId(1L)).thenAnswer(inv -> userProgress);
        when(progresses.save(any())).thenAnswer(inv -> {
            RaidProgress saved = inv.getArgument(0);
            userProgress.add(saved);
            return saved;
        });
        when(castles.findByUserUserId(1L)).thenReturn(Optional.empty()); // fallback 5 dps wizard
        when(gearRepository.findByUserUserIdOrderByEarnedAtDesc(1L)).thenReturn(List.of());

        RaidResponse response = service.start(1L, "wolf-den");

        assertEquals(Materials.STARTING_KNOWLEDGE - 5, user.getMaterials().getKnowledge());
        assertTrue(response.defense().usingFallbackWizard());
        assertEquals(5, response.defense().totalDps());
        assertTrue(response.stages().get(1).inProgress());
    }

    @Test
    void finish_weakDefenseResultsInDefeatWithZeroCoinsAndLeavesStageUncleared() throws Exception {
        User user = new User("defender", "def@test.com", "hashed");
        RaidDefinition stage1 = new RaidDefinition("goblin-skirmish", "Goblin Skirmish", 1, "Stage 1", 0, 75, 60, 5);
        RaidDefinition stage2 = new RaidDefinition("wolf-den", "Wolf Den", 2, "Stage 2", 5, 120, 90, 10);

        RaidProgress cleared1 = new RaidProgress(user, stage1);
        cleared1.begin(60);
        cleared1.clear(60);

        RaidProgress running2 = new RaidProgress(user, stage2);
        running2.begin(90);
        var startedField = RaidProgress.class.getDeclaredField("startedAt");
        startedField.setAccessible(true);
        startedField.set(running2, Instant.now().minusSeconds(120));

        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(definitions.findByCode("wolf-den")).thenReturn(Optional.of(stage2));
        when(progresses.findByUserUserIdAndRaidDefinitionCode(1L, "wolf-den")).thenReturn(Optional.of(running2));
        when(definitions.findAllByOrderBySequenceAsc()).thenReturn(List.of(stage1, stage2));
        when(progresses.findByUserUserId(1L)).thenReturn(List.of(cleared1, running2));
        when(castles.findByUserUserId(1L)).thenReturn(Optional.empty()); // 5 dps < 10 dps required
        when(gearRepository.findByUserUserIdOrderByEarnedAtDesc(1L)).thenReturn(List.of());

        RaidResponse response = service.finish(1L, "wolf-den");

        assertFalse(running2.isCleared());
        assertFalse(running2.isInProgress());
        assertEquals(0, running2.getTimesCleared());
        assertEquals(Materials.STARTING_COINS, user.getMaterials().getCoins());
        assertNotNull(response.lastReward());
        assertFalse(response.lastReward().victory());
        assertEquals(0, response.lastReward().rewardCoins());
        assertEquals(5, response.lastReward().defenderDps());
        assertEquals(10, response.lastReward().requiredDps());

        // Idempotent finish within 15 seconds returns the same defeat outcome.
        RaidResponse retry = service.finish(1L, "wolf-den");
        assertNotNull(retry.lastReward());
        assertFalse(retry.lastReward().victory());
        assertEquals(0, retry.lastReward().rewardCoins());
    }

    @Test
    void list_autoSettlesExpiredLosingRaidAsDefeat() throws Exception {
        User user = new User("defender", "def@test.com", "hashed");
        RaidDefinition stage2 = new RaidDefinition("wolf-den", "Wolf Den", 2, "Stage 2", 5, 120, 90, 10);

        RaidProgress running2 = new RaidProgress(user, stage2);
        running2.begin(90);
        var startedField = RaidProgress.class.getDeclaredField("startedAt");
        startedField.setAccessible(true);
        startedField.set(running2, Instant.now().minusSeconds(120));

        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(progresses.findByUserUserIdAndInProgressTrue(1L)).thenReturn(Optional.of(running2));
        when(definitions.findAllByOrderBySequenceAsc()).thenReturn(List.of(stage2));
        when(progresses.findByUserUserId(1L)).thenReturn(List.of(running2));
        when(castles.findByUserUserId(1L)).thenReturn(Optional.empty());
        when(gearRepository.findByUserUserIdOrderByEarnedAtDesc(1L)).thenReturn(List.of());

        RaidResponse response = service.list(1L);

        assertFalse(running2.isCleared());
        assertFalse(running2.isInProgress());
        assertEquals(Materials.STARTING_COINS, user.getMaterials().getCoins());
        assertNotNull(response.lastReward());
        assertFalse(response.lastReward().victory());
        assertEquals(0, response.lastReward().rewardCoins());
    }

    @Test
    void start_allowsStage2OnceDefenseStructuresMeetRequiredDps() {
        User user = new User("defender", "def@test.com", "hashed");
        RaidDefinition stage1 = new RaidDefinition("goblin-skirmish", "Goblin Skirmish", 1, "Stage 1", 0, 75, 60, 5);
        RaidDefinition stage2 = new RaidDefinition("wolf-den", "Wolf Den", 2, "Stage 2", 5, 120, 90, 10);

        RaidProgress cleared1 = new RaidProgress(user, stage1);
        cleared1.begin(60);
        cleared1.clear(60);

        CastleBase castle = starterCastleWithArcherTower(user); // 10 dps

        java.util.List<RaidProgress> userProgress = new java.util.ArrayList<>(List.of(cleared1));
        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(progresses.findByUserUserIdAndInProgressTrue(1L)).thenReturn(Optional.empty());
        when(definitions.findByCode("wolf-den")).thenReturn(Optional.of(stage2));
        when(definitions.findAllByOrderBySequenceAsc()).thenReturn(List.of(stage1, stage2));
        when(progresses.findByUserUserId(1L)).thenAnswer(inv -> userProgress);
        when(progresses.save(any())).thenAnswer(inv -> {
            RaidProgress saved = inv.getArgument(0);
            userProgress.add(saved);
            return saved;
        });
        when(castles.findByUserUserId(1L)).thenReturn(Optional.of(castle));
        when(gearRepository.findByUserUserIdOrderByEarnedAtDesc(1L)).thenReturn(List.of());

        RaidResponse response = service.start(1L, "wolf-den");

        assertEquals(Materials.STARTING_KNOWLEDGE - 5, user.getMaterials().getKnowledge());
        assertFalse(response.defense().usingFallbackWizard());
        assertEquals(10, response.defense().totalDps());
        assertTrue(response.stages().get(1).inProgress());
    }

    @Test
    void list_autoSettlesExpiredRaidAndPaysCoinsOnly() throws Exception {
        User user = new User("defender", "def@test.com", "hashed");
        RaidDefinition stage1 = new RaidDefinition("goblin-skirmish", "Goblin Skirmish", 1, "Stage 1", 0, 75, 60, 5);

        RaidProgress running = new RaidProgress(user, stage1);
        running.begin(60);
        // Backdate startedAt by 120s so the 60s raid has already elapsed.
        var startedField = RaidProgress.class.getDeclaredField("startedAt");
        startedField.setAccessible(true);
        startedField.set(running, Instant.now().minusSeconds(120));

        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(progresses.findByUserUserIdAndInProgressTrue(1L)).thenReturn(Optional.of(running));
        when(definitions.findAllByOrderBySequenceAsc()).thenReturn(List.of(stage1));
        when(progresses.findByUserUserId(1L)).thenReturn(List.of(running));
        when(castles.findByUserUserId(1L)).thenReturn(Optional.empty());
        when(gearRepository.findByUserUserIdOrderByEarnedAtDesc(1L)).thenReturn(List.of());

        RaidResponse response = service.list(1L);

        assertTrue(running.isCleared());
        assertFalse(running.isInProgress());
        assertEquals(Materials.STARTING_COINS + 75, user.getMaterials().getCoins());
        assertEquals(Materials.STARTING_KNOWLEDGE, user.getMaterials().getKnowledge());
        assertEquals(0, user.getXp());
        assertNotNull(response.lastReward());
        assertTrue(response.lastReward().victory());
        assertEquals(75, response.lastReward().rewardCoins());
    }

    private static CastleBase starterCastleWithArcherTower(User user) {
        BuildingDefinition keep = new BuildingDefinition("keep", "Keep", BuildingCategory.CORE, "Keep", BuildCost.free(), 500);
        BuildingDefinition housing = new BuildingDefinition("housing", "Housing", BuildingCategory.CORE, "Housing", BuildCost.free(), 100);
        BuildingDefinition archer = new BuildingDefinition("archer-tower", "Archer Tower", BuildingCategory.DEFENSE, "Arrows", BuildCost.free(), 100);
        archer.setBaseDamage(10);
        CastleBase castle = new CastleBase(user, keep, housing);
        castle.placeBuilding(archer, CastleSlot.SLOT_1);
        return castle;
    }
}
