// JPA entity for a single study quest session in the study_sessions table.
package com.css.fort.entities;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "study_sessions")
public class StudySession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long sessionId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, length = 100)
    private String subject;

    @Column(name = "duration_seconds", nullable = false)
    private int durationSeconds;

    @Column(name = "knowledge_earned", nullable = false)
    private int knowledgeEarned;

    @Column(name = "streak_multiplier", nullable = false, precision = 4, scale = 2)
    private BigDecimal streakMultiplier;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SessionStatus status;

    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    @Column(name = "end_time")
    private LocalDateTime endTime;

    public StudySession() {
    }

    public StudySession(
            Long userId,
            String subject,
            int durationSeconds,
            int knowledgeEarned,
            BigDecimal streakMultiplier,
            SessionStatus status,
            LocalDateTime startTime,
            LocalDateTime endTime
    ) {
        this.userId = userId;
        this.subject = subject;
        this.durationSeconds = durationSeconds;
        this.knowledgeEarned = knowledgeEarned;
        this.streakMultiplier = streakMultiplier;
        this.status = status;
        this.startTime = startTime;
        this.endTime = endTime;
    }

    public Long getSessionId() {
        return sessionId;
    }

    public void setSessionId(Long sessionId) {
        this.sessionId = sessionId;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public int getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(int durationSeconds) {
        this.durationSeconds = durationSeconds;
    }

    public int getKnowledgeEarned() {
        return knowledgeEarned;
    }

    public void setKnowledgeEarned(int knowledgeEarned) {
        this.knowledgeEarned = knowledgeEarned;
    }

    public BigDecimal getStreakMultiplier() {
        return streakMultiplier;
    }

    public void setStreakMultiplier(BigDecimal streakMultiplier) {
        this.streakMultiplier = streakMultiplier;
    }

    public SessionStatus getStatus() {
        return status;
    }

    public void setStatus(SessionStatus status) {
        this.status = status;
    }

    public LocalDateTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalDateTime startTime) {
        this.startTime = startTime;
    }

    public LocalDateTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalDateTime endTime) {
        this.endTime = endTime;
    }
}
