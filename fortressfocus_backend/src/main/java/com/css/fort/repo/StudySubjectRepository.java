// Spring Data JPA repository for managing a student's study subjects.
package com.css.fort.repo;

import com.css.fort.entities.StudySubject;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudySubjectRepository extends JpaRepository<StudySubject, Long> {

    List<StudySubject> findByUserIdOrderBySubjectIdAsc(Long userId);

    Optional<StudySubject> findBySubjectIdAndUserId(Long subjectId, Long userId);

    boolean existsByUserIdAndNameIgnoreCase(Long userId, String name);
}
