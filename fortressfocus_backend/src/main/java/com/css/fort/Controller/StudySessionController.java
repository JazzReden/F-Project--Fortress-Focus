// Exposes REST endpoints for starting, completing, abandoning, and checking daily study sessions.
package com.css.fort.Controller;

import com.css.fort.entities.StudySession;
import com.css.fort.Service.StudySessionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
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
        // The user id comes from the signed-in session, never from the request.
        public String subject;
        public int durationSeconds;
    }

    @PostMapping("/start")
    public ResponseEntity<StudySession> startSession(Authentication authentication,
                                                     @RequestBody StartSessionRequest request) {
        StudySession started = sessionService.startSession(
                (Long) authentication.getPrincipal(),
                request.subject,
                request.durationSeconds
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(started);
    }

    @PostMapping("/{id}/complete")
    public Map<String, Object> completeSession(Authentication authentication, @PathVariable Long id) {
        return sessionService.completeSession((Long) authentication.getPrincipal(), id);
    }

    @PostMapping("/{id}/abandon")
    public StudySession abandonSession(Authentication authentication, @PathVariable Long id) {
        return sessionService.abandonSession((Long) authentication.getPrincipal(), id);
    }

    @GetMapping("/today")
    public Map<String, Object> getTodayProgress(Authentication authentication) {
        return sessionService.getTodayProgress((Long) authentication.getPrincipal());
    }
}
