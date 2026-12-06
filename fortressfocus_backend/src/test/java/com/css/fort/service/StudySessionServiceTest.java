// Unit tests verifying StudySessionService rules: blank subject, daily limit, early complete, reward calculation, and abandon.
package com.css.fort.service;

import com.css.fort.Entity.Materials;
import com.css.fort.Entity.User;
import com.css.fort.Exception.ApiException;
import com.css.fort.Repository.UserRepository;
import com.css.fort.Service.StudySessionService;
import com.css.fort.entities.SessionStatus;
import com.css.fort.entities.StudySession;
import com.css.fort.repo.StudySessionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StudySessionServiceTest {

    @Mock
    private StudySessionRepository sessionRepository;

    @Mock
    private UserRepository userRepository;

    private StudySessionService service;

    @BeforeEach
    void setUp() {
        service = new StudySessionService(sessionRepository, userRepository, 6);
    }

    @Test
    void startSession_rejectsBlankSubject() {
        ApiException ex = assertThrows(
                ApiException.class,
                () -> service.startSession(1L, "   ", 1500)
        );
        assertEquals("Pick a subject first.", ex.getMessage());
        verifyNoInteractions(sessionRepository);
    }

    @Test
    void startSession_rejectsWhenDailyLimitReached() {
        when(sessionRepository.countByUserIdAndStatusAndEndTimeBetween(
                eq(1L),
                eq(SessionStatus.COMPLETED),
                any(LocalDateTime.class),
                any(LocalDateTime.class)
        )).thenReturn(6L);

        ApiException ex = assertThrows(
                ApiException.class,
                () -> service.startSession(1L, "Data Structures", 1500)
        );
        assertTrue(ex.getMessage().contains("6"));
        verify(sessionRepository, never()).save(any());
    }

    @Test
    void completeSession_rejectsEarlyCompletion() {
        StudySession activeSession = new StudySession(
                1L,
                "Algorithms",
                1500,
                0,
                new BigDecimal("1.00"),
                SessionStatus.ACTIVE,
                LocalDateTime.now().minusSeconds(10),
                null
        );
        activeSession.setSessionId(10L);

        when(sessionRepository.findById(10L)).thenReturn(Optional.of(activeSession));

        ApiException ex = assertThrows(
                ApiException.class,
                () -> service.completeSession(1L, 10L)
        );
        assertTrue(ex.getMessage().contains("not finished yet"));
        verify(sessionRepository, never()).save(any());
        verifyNoInteractions(userRepository);
    }

    @Test
    void completeSession_addsRightKnowledgeToUserBalance() {
        User student = new User("student", "student@test.com", "hashed");
        int startingKnowledge = student.getMaterials().getKnowledge(); // 200

        // 25-minute quest that started 26 minutes ago so the server time check passes.
        StudySession activeSession = new StudySession(
                1L,
                "Operating Systems",
                1500,
                0,
                new BigDecimal("1.00"),
                SessionStatus.ACTIVE,
                LocalDateTime.now().minusMinutes(26),
                null
        );
        activeSession.setSessionId(20L);

        when(sessionRepository.findById(20L)).thenReturn(Optional.of(activeSession));
        when(sessionRepository.save(any(StudySession.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.findById(1L)).thenReturn(Optional.of(student));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        Map<String, Object> result = service.completeSession(1L, 20L);
        StudySession completed = (StudySession) result.get("session");
        int updatedBalance = (int) result.get("knowledgeBalance");

        assertEquals(SessionStatus.COMPLETED, completed.getStatus());
        assertNotNull(completed.getEndTime());
        assertEquals(25, completed.getKnowledgeEarned());
        assertEquals(startingKnowledge + 25, updatedBalance);
        assertEquals(Materials.STARTING_KNOWLEDGE + 25, student.getMaterials().getKnowledge());
    }

    @Test
    void completeSession_withBreweryBoost_addsHalfAndUsesItUp() {
        User student = new User("student", "student@test.com", "hashed");
        student.activateKnowledgeBoost();

        StudySession activeSession = new StudySession(
                1L, "Chemistry", 1500, 0, new BigDecimal("1.00"),
                SessionStatus.ACTIVE, LocalDateTime.now().minusMinutes(26), null);
        activeSession.setSessionId(40L);

        when(sessionRepository.findById(40L)).thenReturn(Optional.of(activeSession));
        when(sessionRepository.save(any(StudySession.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.findById(1L)).thenReturn(Optional.of(student));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        Map<String, Object> result = service.completeSession(1L, 40L);
        StudySession completed = (StudySession) result.get("session");

        // 25 minutes = 25 knowledge, +50% = 12.5 -> rounded down to 12, so 37 in total.
        assertEquals(37, completed.getKnowledgeEarned());
        assertEquals(true, result.get("boostApplied"));
        assertEquals(12, result.get("boostBonus"));
        assertEquals(Materials.STARTING_KNOWLEDGE + 37, student.getMaterials().getKnowledge());
        assertFalse(student.hasKnowledgeBoost());
    }

    @Test
    void completeSession_rejectsAnotherPlayersSession() {
        StudySession otherPlayers = new StudySession(
                2L, "Physics", 1500, 0, new BigDecimal("1.00"),
                SessionStatus.ACTIVE, LocalDateTime.now().minusMinutes(26), null);
        otherPlayers.setSessionId(50L);
        when(sessionRepository.findById(50L)).thenReturn(Optional.of(otherPlayers));

        ApiException ex = assertThrows(ApiException.class, () -> service.completeSession(1L, 50L));
        assertEquals("Study session not found.", ex.getMessage());
        verify(sessionRepository, never()).save(any());
    }

    @Test
    void abandonSession_awardsNothing() {
        StudySession activeSession = new StudySession(
                1L,
                "Networking",
                1500,
                0,
                new BigDecimal("1.00"),
                SessionStatus.ACTIVE,
                LocalDateTime.now().minusMinutes(5),
                null
        );
        activeSession.setSessionId(30L);

        when(sessionRepository.findById(30L)).thenReturn(Optional.of(activeSession));
        when(sessionRepository.save(any(StudySession.class))).thenAnswer(inv -> inv.getArgument(0));

        StudySession abandoned = service.abandonSession(1L, 30L);

        assertEquals(SessionStatus.ABANDONED, abandoned.getStatus());
        assertNotNull(abandoned.getEndTime());
        assertEquals(0, abandoned.getKnowledgeEarned());
        verifyNoInteractions(userRepository);
    }
}
