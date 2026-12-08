package com.uptimemonitor.api.auth;

import org.springframework.security.access.AccessDeniedException;

import java.util.Set;
import java.util.UUID;

public record SecurityPrincipal(
        UUID rootUserId,
        UUID actorId,
        String displayName,
        String emailOrUsername,
        boolean isRoot,
        String role,
        Set<String> permissions,
        Set<UUID> assignedProjectIds
) {
    public boolean hasPermission(String permission) {
        if (isRoot) return true;
        if (permission == null) return false;
        return permissions != null && permissions.contains(permission.toUpperCase());
    }

    public void requirePermission(String permission) {
        if (!hasPermission(permission)) {
            throw new AccessDeniedException(
                    "Action '" + permission + "' is not permitted by current IAM policy"
            );
        }
    }

    public boolean canAccessProject(UUID projectId) {
        if (isRoot) return true;
        if (projectId == null) return false;
        return assignedProjectIds != null && assignedProjectIds.contains(projectId);
    }
}
