package com.css.fort.Entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.Locale;

/**
 * Account identity and login. Spendable balances live in Materials, the castle in CastleBase.
 */
@Entity
@Table(
        name = "users",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_users_username", columnNames = "username"),
                @UniqueConstraint(name = "uk_users_email", columnNames = "email")
        }
)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long userId;

    @Column(nullable = false, length = 30)
    private String username;

    @Column(nullable = false, length = 255)
    private String email;

    // Stores the Argon2 hash only. Never serialized to JSON, never accepted from JSON.
    @JsonIgnore
    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    // Created together with the user and deleted with the user.
    // EAGER because the header (coins, stone, knowledge) is needed on almost every screen.
    @OneToOne(fetch = FetchType.EAGER, cascade = CascadeType.ALL, orphanRemoval = true, optional = false)
    @JoinColumn(name = "materials_id", nullable = false, unique = true)
    private Materials materials;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "last_login_at")
    private LocalDateTime lastLoginAt;

    // Total experience earned from raids (see RaidService). Never negative, never spent.
    @Column(nullable = false)
    private long xp;

    // Brewery boost: true while a brewed tonic is waiting for the next completed study quest.
    // Set by BreweryService, used up (reset to false) by StudySessionService when a quest completes.
    @Column(name = "knowledge_boost", nullable = false, columnDefinition = "boolean default false")
    private boolean knowledgeBoost;

    protected User() {}

    /**
     * @param passwordHash the already-hashed password (hash it in the service layer first)
     */
    public User(String username, String email, String passwordHash) {
        setUsername(username);
        setEmail(email);
        this.passwordHash = passwordHash;
        this.role = Role.USER;
        this.materials = Materials.starter();
        this.xp = 0;
    }

    // ----- Getters / setters (no public setters for ids, materials or timestamps) -----

    public Long getUserId() { return userId; }

    public String getUsername() { return username; }
    public void setUsername(String username) {
        this.username = username == null ? null : username.trim();
    }

    public String getEmail() { return email; }
    public void setEmail(String email) {
        this.email = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public Materials getMaterials() { return materials; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public LocalDateTime getLastLoginAt() { return lastLoginAt; }

    public long getXp() { return xp; }

    /** Adds raid experience. Never negative: XP is only ever earned, never spent. */
    public void addXp(int amount) {
        if (amount < 0) {
            throw new IllegalArgumentException("XP cannot be negative");
        }
        this.xp += amount;
    }

    // ----- Brewery boost -----

    public boolean hasKnowledgeBoost() { return knowledgeBoost; }

    /** A brewed tonic is ready; it applies to the next completed study quest. */
    public void activateKnowledgeBoost() { this.knowledgeBoost = true; }

    /** Uses the tonic up. Called once when a quest that had the boost completes. */
    public void consumeKnowledgeBoost() { this.knowledgeBoost = false; }

    // ----- Activity -----

    public void recordLogin() {
        this.lastLoginAt = LocalDateTime.now();
    }
}
