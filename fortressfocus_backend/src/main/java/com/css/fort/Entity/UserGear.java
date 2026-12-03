package com.css.fort.Entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * One piece of gear a player earned by clearing a raid. There is no equip system yet (see the use
 * case docs: UC-16 Equip Gear is a later feature) -- this is only a record of what was earned.
 */
@Entity
@Table(name = "user_gear")
public class UserGear {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long userGearId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 100)
    private String gearName;

    // Catalog code of the raid that dropped it, e.g. "bandit-ambush".
    @Column(nullable = false, length = 50)
    private String raidCode;

    @CreationTimestamp
    @Column(name = "earned_at", nullable = false, updatable = false)
    private LocalDateTime earnedAt;

    protected UserGear() {}

    public UserGear(User user, String gearName, String raidCode) {
        if (user == null || gearName == null || gearName.isBlank()) {
            throw new IllegalArgumentException("User and gear name are required");
        }
        this.user = user;
        this.gearName = gearName;
        this.raidCode = raidCode;
    }

    public Long getUserGearId() { return userGearId; }
    public User getUser() { return user; }
    public String getGearName() { return gearName; }
    public String getRaidCode() { return raidCode; }
    public LocalDateTime getEarnedAt() { return earnedAt; }
}
