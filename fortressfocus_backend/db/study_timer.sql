-- Creates the Study Timer tables (study_subjects and study_sessions) and seeds a dev student (user id 1).
-- Note: The project's application.properties currently uses schema `fortress_focus`.
-- Change `USE fortress_focus;` below if you run a separate `study_timer` schema.

CREATE DATABASE IF NOT EXISTS fortress_focus;
USE fortress_focus;

CREATE TABLE IF NOT EXISTS study_subjects (
    subject_id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    name VARCHAR(100) NOT NULL,
    PRIMARY KEY (subject_id),
    INDEX idx_study_subjects_user (user_id)
);

CREATE TABLE IF NOT EXISTS study_sessions (
    session_id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    subject VARCHAR(100) NOT NULL,
    duration_seconds INT NOT NULL,
    knowledge_earned INT NOT NULL DEFAULT 0,
    streak_multiplier DECIMAL(4, 2) NOT NULL DEFAULT 1.00,
    status VARCHAR(20) NOT NULL,
    start_time DATETIME(6) NOT NULL,
    end_time DATETIME(6) NULL,
    PRIMARY KEY (session_id),
    INDEX idx_study_sessions_user_status (user_id, status)
);

-- Seed one test student (user_id = 1) if no users exist yet.
-- Matches the existing `materials` and `users` tables in fortress_focus.
INSERT INTO materials (materials_id, coins, diamonds, stone, wood, knowledge, version)
SELECT 1, 1000, 50, 200, 200, 200, 0
WHERE NOT EXISTS (SELECT 1 FROM users WHERE user_id = 1);

INSERT INTO users (user_id, username, email, password_hash, role, materials_id, created_at)
SELECT 1, 'teststudent', 'student@fortressfocus.local', 'dev-placeholder-hash', 'USER', 1, NOW()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE user_id = 1);
