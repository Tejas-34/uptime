package com.uptimemonitor.common.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.Arrays;
import java.util.Collections;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Entity
@Table(name = "iam_users", indexes = {
        @Index(name = "idx_iam_users_root_user", columnList = "root_user_id"),
        @Index(name = "idx_iam_users_lookup", columnList = "root_user_id, username")
}, uniqueConstraints = {
        @UniqueConstraint(name = "uq_iam_user_root_username", columnNames = {"root_user_id", "username"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IamUser {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Root user who created and manages this IAM user */
    @Column(name = "root_user_id", nullable = false)
    private UUID rootUserId;

    @Column(nullable = false, length = 64)
    private String username;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(length = 255)
    private String name;

    @Column(nullable = false, length = 50)
    @Builder.Default
    private String role = "CUSTOM";

    /** Comma-separated permissions: e.g. "READ,CREATE,UPDATE,DELETE" */
    @Column(nullable = false, length = 255)
    @Builder.Default
    private String permissions = "READ";

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "ACTIVE";

    /** Comma-separated assigned project UUIDs: e.g. "uuid1,uuid2" */
    @Column(name = "assigned_project_ids", length = 4096)
    @Builder.Default
    private String assignedProjectIds = "";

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

    /**
     * Helper to get permissions as a Set of strings.
     */
    public Set<String> getPermissionSet() {
        if (permissions == null || permissions.isBlank()) {
            return Collections.emptySet();
        }
        return Arrays.stream(permissions.split(","))
                .map(String::trim)
                .map(String::toUpperCase)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toSet());
    }

    public boolean hasPermission(String permission) {
        if (permission == null) return false;
        return getPermissionSet().contains(permission.toUpperCase());
    }

    public Set<UUID> getAssignedProjectIdSet() {
        if (assignedProjectIds == null || assignedProjectIds.isBlank()) {
            return Collections.emptySet();
        }
        return Arrays.stream(assignedProjectIds.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(s -> {
                    try {
                        return UUID.fromString(s);
                    } catch (Exception e) {
                        return null;
                    }
                })
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.toSet());
    }

    public void setAssignedProjectIdSet(java.util.Collection<UUID> projectIds) {
        if (projectIds == null || projectIds.isEmpty()) {
            this.assignedProjectIds = "";
        } else {
            this.assignedProjectIds = projectIds.stream()
                    .filter(java.util.Objects::nonNull)
                    .map(UUID::toString)
                    .collect(Collectors.joining(","));
        }
    }
}
