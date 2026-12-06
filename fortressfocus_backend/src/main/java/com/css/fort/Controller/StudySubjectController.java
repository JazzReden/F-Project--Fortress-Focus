// Exposes REST endpoints for listing, adding, renaming, and deleting study subjects.
package com.css.fort.Controller;

import com.css.fort.entities.StudySubject;
import com.css.fort.Service.StudySubjectService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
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
        // The user id comes from the signed-in session, never from the request.
        public String name;
    }

    @GetMapping
    public List<StudySubject> listSubjects(Authentication authentication) {
        return subjectService.getSubjectsForUser((Long) authentication.getPrincipal());
    }

    @PostMapping
    public ResponseEntity<StudySubject> addSubject(Authentication authentication, @RequestBody SubjectRequest request) {
        StudySubject created = subjectService.addSubject((Long) authentication.getPrincipal(), request.name);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public StudySubject renameSubject(Authentication authentication, @PathVariable Long id,
                                      @RequestBody SubjectRequest request) {
        return subjectService.renameSubject(id, (Long) authentication.getPrincipal(), request.name);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSubject(Authentication authentication, @PathVariable Long id) {
        subjectService.deleteSubject(id, (Long) authentication.getPrincipal());
        return ResponseEntity.noContent().build();
    }
}
