// Unit tests for the Brewery: the +50% rule (rounded down to a whole number) and brewing.
package com.css.fort.service;

import com.css.fort.Dto.BreweryResponse;
import com.css.fort.Entity.Materials;
import com.css.fort.Entity.User;
import com.css.fort.Exception.ApiException;
import com.css.fort.Repository.UserRepository;
import com.css.fort.Service.BreweryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BreweryServiceTest {

    @Mock
    private UserRepository userRepository;

    private BreweryService service;

    @BeforeEach
    void setUp() {
        service = new BreweryService(userRepository);
    }

    @Test
    void boostedKnowledge_addsHalfRoundedDown() {
        assertEquals(37, BreweryService.boostedKnowledge(25)); // 25 + 12
        assertEquals(7, BreweryService.boostedKnowledge(5));   // 5 + 2
        assertEquals(1, BreweryService.boostedKnowledge(1));   // 1 + 0
        assertEquals(180, BreweryService.boostedKnowledge(120)); // 120 + 60
    }

    @Test
    void brew_paysWoodAndStoneAndArmsTheBoost() {
        User user = new User("student", "student@test.com", "hashed");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        BreweryResponse response = service.brew(1L);

        assertTrue(user.hasKnowledgeBoost());
        assertTrue(response.boostActive());
        assertEquals(Materials.STARTING_WOOD - BreweryService.WOOD_COST, user.getMaterials().getWood());
        assertEquals(Materials.STARTING_STONE - BreweryService.STONE_COST, user.getMaterials().getStone());
        verify(userRepository).saveAndFlush(user);
    }

    @Test
    void brew_rejectsWhenATonicIsAlreadyWaiting() {
        User user = new User("student", "student@test.com", "hashed");
        user.activateKnowledgeBoost();
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        ApiException ex = assertThrows(ApiException.class, () -> service.brew(1L));
        assertEquals(409, ex.getStatus().value());
        assertEquals(Materials.STARTING_WOOD, user.getMaterials().getWood());
        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    void brew_rejectsWhenMaterialsAreShort() {
        User user = new User("student", "student@test.com", "hashed");
        user.getMaterials().spendWood(user.getMaterials().getWood() - 10); // leaves 10 wood
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        ApiException ex = assertThrows(ApiException.class, () -> service.brew(1L));
        assertEquals("Not enough wood to brew.", ex.getMessage());
        assertFalse(user.hasKnowledgeBoost());
        assertEquals(Materials.STARTING_STONE, user.getMaterials().getStone());
    }
}
