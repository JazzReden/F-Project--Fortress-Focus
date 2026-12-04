// Handles business rules for listing, adding, renaming, and deleting study subjects.
package com.css.fort.Service;

import com.css.fort.Exception.ApiException;
import com.css.fort.entities.StudySubject;
import com.css.fort.repo.StudySubjectRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StudySubjectService {

    private final StudySubjectRepository subjectRepository;

    public StudySubjectService(StudySubjectRepository subjectRepository) {
        this.subjectRepository = subjectRepository;
    }

    public List<StudySubject> getSubjectsForUser(Long userId) {
        requireUserId(userId);
        return subjectRepository.findByUserIdOrderBySubjectIdAsc(userId);
    }

    @Transactional
    public StudySubject addSubject(Long userId, String rawName) {
        requireUserId(userId);
        String cleanName = validateAndCleanName(rawName);

        // Prevent duplicate subject names for the same student (ignoring upper/lower case).
        if (subjectRepository.existsByUserIdAndNameIgnoreCase(userId, cleanName)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "You already have a subject named \"" + cleanName + "\".");
        }

        return subjectRepository.save(new StudySubject(userId, cleanName));
    }

    @Transactional
    public StudySubject renameSubject(Long subjectId, Long userId, String rawName) {
        requireUserId(userId);
        String cleanName = validateAndCleanName(rawName);

        StudySubject subject = subjectRepository.findBySubjectIdAndUserId(subjectId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Subject not found."));

        // Allow saving the same name with different casing, but block colliding with another subject.
        boolean sameName = subject.getName().equalsIgnoreCase(cleanName);
        if (!sameName && subjectRepository.existsByUserIdAndNameIgnoreCase(userId, cleanName)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "You already have a subject named \"" + cleanName + "\".");
        }

        subject.setName(cleanName);
        return subjectRepository.save(subject);
    }

    @Transactional
    public void deleteSubject(Long subjectId, Long userId) {
        requireUserId(userId);
        StudySubject subject = subjectRepository.findBySubjectIdAndUserId(subjectId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Subject not found."));
        subjectRepository.delete(subject);
    }

    private void requireUserId(Long userId) {
        if (userId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "User ID is required.");
        }
    }

    private String validateAndCleanName(String rawName) {
        if (rawName == null || rawName.trim().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Subject name cannot be blank.");
        }
        return rawName.trim();
    }
}
