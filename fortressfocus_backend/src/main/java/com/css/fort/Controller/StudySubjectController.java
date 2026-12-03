// Exposes REST endpoints for listing, adding, renaming, and deleting study subjects.
package com.css.fort.controller;

import com.css.fort.entities.StudySubject;
import com.css.fort.service.StudySubjectService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/subjects")
public class StudySubjectController {

    private final StudySubjectService subjectService;

    public StudySubjectController(StudySubjectService subjectService) {
        this.subjectService = subjectService;
    }

    public static class SubjectRequest {
        // TODO: replace with the logged-in user's id from the token once sign in is merged.
        public Long userId;
        public String name;
    }

    @GetMapping
    public List<StudySubject> listSubjects(
            // TODO: replace with the logged-in user's id from the token once sign in is merged.
            @RequestParam Long userId
    ) {
        return subjectService.getSubjectsForUser(userId);
    }

    @PostMapping
    public ResponseEntity<StudySubject> addSubject(@RequestBody SubjectRequest request) {
        // TODO: replace with the logged-in user's id from the token once sign in is merged.
        StudySubject created = subjectService.addSubject(request.userId, request.name);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public StudySubject renameSubject(@PathVariable Long id, @RequestBody SubjectRequest request) {
        // TODO: replace with the logged-in user's id from the token once sign in is merged.
        return subjectService.renameSubject(id, request.userId, request.name);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSubject(
            @PathVariable Long id,
            // TODO: replace with the logged-in user's id from the token once sign in is merged.
            @RequestParam Long userId
    ) {
        subjectService.deleteSubject(id, userId);
        return ResponseEntity.noContent().build();
    }
}
