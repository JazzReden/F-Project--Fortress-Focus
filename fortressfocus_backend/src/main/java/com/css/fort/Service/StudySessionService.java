// Handles business rules for starting, completing, abandoning, and counting daily study quest sessions.
package com.css.fort.Service;

import com.css.fort.Entity.User;
import com.css.fort.Exception.ApiException;
import com.css.fort.Repository.UserRepository;
import com.css.fort.entities.SessionStatus;
import com.css.fort.entities.StudySession;
import com.css.fort.repo.StudySessionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

@Service
public class StudySessionService {

    private static final BigDecimal DEFAULT_MULTIPLIER = new BigDecimal("1.00");

    private final StudySessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final int dailyQuestLimit;

    public StudySessionService(
            StudySessionRepository sessionRepository,
            UserRepository userRepository,
            @Value("${app.study.daily-quest-limit:6}") int dailyQuestLimit
    ) {
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.dailyQuestLimit = dailyQuestLimit;
    }

    @Transactional
    public StudySession startSession(Long userId, String rawSubject, int durationSeconds) {
        if (userId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "User ID is required.");
        }
        if (rawSubject == null || rawSubject.trim().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Pick a subject first.");
        }
        if (durationSeconds <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Quest duration must be greater than zero.");
        }

        // Stop the student from starting another quest once they hit today's limit.
        long completedToday = countCompletedToday(userId);
        if (completedToday >= dailyQuestLimit) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Daily limit of " + dailyQuestLimit + " quests reached for today."
            );
        }

        // A student can only have one ACTIVE quest at a time, so abandon any leftover active ones first.
        abandonPreviousActiveSessions(userId);

        StudySession session = new StudySession(
                userId,
                rawSubject.trim(),
                durationSeconds,
                0,
                DEFAULT_MULTIPLIER,
                SessionStatus.ACTIVE,
                LocalDateTime.now(),
                null
        );
        return sessionRepository.save(session);
    }

    @Transactional
    public Map<String, Object> completeSession(Long userId, Long sessionId) {
        StudySession session = findOwnedSessionOrThrow(userId, sessionId);

        if (session.getStatus() != SessionStatus.ACTIVE) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This study quest is no longer active.");
        }

        LocalDateTime now = LocalDateTime.now();
        long elapsedSeconds = Duration.between(session.getStartTime(), now).getSeconds();

        // Always verify elapsed time on the server so a client cannot claim Knowledge early.
        if (elapsedSeconds < session.getDurationSeconds()) {
            long remaining = session.getDurationSeconds() - elapsedSeconds;
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Quest is not finished yet. Keep studying (" + remaining + "s left)."
            );
        }

        User user = findUserOrThrow(session.getUserId());
        int baseEarned = calculateKnowledgeEarned(session.getDurationSeconds(), session.getStreakMultiplier());

        // Brewery tonic: +50% knowledge on this quest, rounded down to a whole number, then used up.
        // A quest that earns nothing (under one minute) keeps the tonic for the next one.
        boolean boostApplied = user.hasKnowledgeBoost() && baseEarned > 0;
        int earned = boostApplied ? BreweryService.boostedKnowledge(baseEarned) : baseEarned;

        session.setStatus(SessionStatus.COMPLETED);
        session.setEndTime(now);
        session.setKnowledgeEarned(earned);
        StudySession savedSession = sessionRepository.save(session);

        // Materials.addKnowledge rejects 0, so only call it when at least 1 Knowledge was earned.
        if (earned > 0) {
            user.getMaterials().addKnowledge(earned);
        }
        if (boostApplied) {
            user.consumeKnowledgeBoost();
        }
        if (earned > 0 || boostApplied) {
            userRepository.save(user);
        }

        int updatedBalance = user.getMaterials().getKnowledge();
        return Map.of(
                "session", savedSession,
                "knowledgeBalance", updatedBalance,
                "boostApplied", boostApplied,
                "boostBonus", earned - baseEarned
        );
    }

    @Transactional
    public StudySession abandonSession(Long userId, Long sessionId) {
        StudySession session = findOwnedSessionOrThrow(userId, sessionId);

        if (session.getStatus() != SessionStatus.ACTIVE) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This study quest is no longer active.");
        }

        // Interrupted quests earn nothing, so knowledgeEarned stays 0 and Materials is untouched.
        session.setStatus(SessionStatus.ABANDONED);
        session.setEndTime(LocalDateTime.now());
        session.setKnowledgeEarned(0);
        return sessionRepository.save(session);
    }

    public Map<String, Object> getTodayProgress(Long userId) {
        if (userId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "User ID is required.");
        }
        long completedToday = countCompletedToday(userId);
        User user = findUserOrThrow(userId);
        return Map.of(
                "completedToday", completedToday,
                "dailyLimit", dailyQuestLimit,
                "knowledgeBalance", user.getMaterials().getKnowledge(),
                "boostActive", user.hasKnowledgeBoost()
        );
    }

    // Base reward rule: completed minutes x 2 x streakMultiplier (1.00 for now). The Brewery boost is added on top.
    public int calculateKnowledgeEarned(int durationSeconds, BigDecimal streakMultiplier) {
        int completedMinutes = durationSeconds / 60;
        BigDecimal multiplier = streakMultiplier != null ? streakMultiplier : DEFAULT_MULTIPLIER;
        return BigDecimal.valueOf(completedMinutes * 2L)
                .multiply(multiplier)
                .setScale(0, RoundingMode.DOWN)
                .intValue();
    }

    private void abandonPreviousActiveSessions(Long userId) {
        List<StudySession> activeSessions = sessionRepository.findByUserIdAndStatus(userId, SessionStatus.ACTIVE);
        if (activeSessions.isEmpty()) {
            return;
        }
        LocalDateTime now = LocalDateTime.now();
        for (StudySession active : activeSessions) {
            active.setStatus(SessionStatus.ABANDONED);
            active.setEndTime(now);
            active.setKnowledgeEarned(0);
        }
        sessionRepository.saveAll(activeSessions);
    }

    private long countCompletedToday(Long userId) {
        LocalDate today = LocalDate.now();
        LocalDateTime startOfDay = today.atStartOfDay();
        LocalDateTime endOfDay = today.atTime(LocalTime.MAX);
        return sessionRepository.countByUserIdAndStatusAndEndTimeBetween(
                userId,
                SessionStatus.COMPLETED,
                startOfDay,
                endOfDay
        );
    }

    /** A session of this user, or 404 (another player's session looks the same as a missing one). */
    private StudySession findOwnedSessionOrThrow(Long userId, Long sessionId) {
        return sessionRepository.findById(sessionId)
                .filter(session -> session.getUserId().equals(userId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Study session not found."));
    }

    private User findUserOrThrow(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student account not found."));
    }
}
