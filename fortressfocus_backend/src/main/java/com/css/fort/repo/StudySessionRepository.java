// Spring Data JPA repository for querying and saving study quest sessions.
package com.css.fort.repo;

import com.css.fort.entities.SessionStatus;
import com.css.fort.entities.StudySession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface StudySessionRepository extends JpaRepository<StudySession, Long> {

    List<StudySession> findByUserIdAndStatus(Long userId, SessionStatus status);

    long countByUserIdAndStatusAndEndTimeBetween(
            Long userId,
            SessionStatus status,
            LocalDateTime start,
            LocalDateTime end
    );
}
