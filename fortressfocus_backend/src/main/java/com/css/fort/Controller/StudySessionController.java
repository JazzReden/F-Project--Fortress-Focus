// Exposes REST endpoints for starting, completing, abandoning, and checking daily study sessions.
package com.css.fort.controller;

import com.css.fort.entities.StudySession;
import com.css.fort.service.StudySessionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/sessions")
public class StudySessionController {

    private final StudySessionService sessionService;

    public StudySessionController(StudySessionService sessionService) {
        this.sessionService = sessionService;
    }

    public static class StartSessionRequest {
        // TODO: replace with the logged-in user's id from the token once sign in is merged.
        public Long userId;
        public String subject;
        public int durationSeconds;
    }

    @PostMapping("/start")
    public ResponseEntity<StudySession> startSession(@RequestBody StartSessionRequest request) {
        // TODO: replace with the logged-in user's id from the token once sign in is merged.
        StudySession started = sessionService.startSession(
                request.userId,
                request.subject,
                request.durationSeconds
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(started);
    }

    @PostMapping("/{id}/complete")
    public Map<String, Object> completeSession(@PathVariable Long id) {
        return sessionService.completeSession(id);
    }

    @PostMapping("/{id}/abandon")
    public StudySession abandonSession(@PathVariable Long id) {
        return sessionService.abandonSession(id);
    }

    @GetMapping("/today")
    public Map<String, Object> getTodayProgress(
            // TODO: replace with the logged-in user's id from the token once sign in is merged.
            @RequestParam Long userId
    ) {
        return sessionService.getTodayProgress(userId);
    }
}
