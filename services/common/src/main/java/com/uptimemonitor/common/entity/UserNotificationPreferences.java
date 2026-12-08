package com.uptimemonitor.common.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_notification_preferences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserNotificationPreferences {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", unique = true, nullable = false)
    private UUID userId;

    @Column(name = "email_enabled", nullable = false)
    @Builder.Default
    private Boolean emailEnabled = true;

    @Column(name = "notify_on_down", nullable = false)
    @Builder.Default
    private Boolean notifyOnDown = true;

    @Column(name = "notify_on_recovery", nullable = false)
    @Builder.Default
    private Boolean notifyOnRecovery = true;

    @Column(name = "notify_on_slow", nullable = false)
    @Builder.Default
    private Boolean notifyOnSlow = true;

    @Column(name = "slow_threshold_ms", nullable = false)
    @Builder.Default
    private Integer slowThresholdMs = 2000;

    @Column(name = "repeat_reminder", nullable = false, length = 20)
    @Builder.Default
    private String repeatReminder = "1h";

    @Column(name = "muted_project_ids", columnDefinition = "TEXT")
    @Builder.Default
    private String mutedProjectIds = "";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public boolean isProjectEmailEnabled(UUID projectId) {
        if (Boolean.FALSE.equals(this.emailEnabled)) {
            return false;
        }
        if (projectId == null) {
            return true;
        }
        if (this.mutedProjectIds == null || this.mutedProjectIds.isBlank()) {
            return true;
        }
        String idStr = projectId.toString();
        for (String muted : this.mutedProjectIds.split(",")) {
            if (muted.trim().equalsIgnoreCase(idStr)) {
                return false;
            }
        }
        return true;
    }
}
