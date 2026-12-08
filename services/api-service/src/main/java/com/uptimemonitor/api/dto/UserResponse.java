package com.uptimemonitor.api.dto;

import com.uptimemonitor.common.entity.IamUser;
import com.uptimemonitor.common.entity.User;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

public record UserResponse(
        UUID id,
        String email,
        String name,
        String pictureUrl,
        String status,
        Instant createdAt,
        String accountId,
        boolean isRoot,
        String role,
        Set<String> permissions,
        String iamUsername,
        String rootEmail,
        java.util.List<UUID> assignedProjectIds
) {
    public static UserResponse fromRoot(User user) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getPictureUrl(),
                user.getStatus().name(),
                user.getCreatedAt(),
                user.getAccountId(),
                true,
                "ROOT",
                Set.of("READ", "CREATE", "UPDATE", "DELETE", "ADMIN"),
                null,
                user.getEmail(),
                java.util.Collections.emptyList()
        );
    }

    public static UserResponse fromIam(IamUser iamUser, User rootUser) {
        return new UserResponse(
                iamUser.getId(),
                rootUser.getEmail(),
                iamUser.getName() != null ? iamUser.getName() : iamUser.getUsername(),
                null,
                iamUser.getStatus(),
                iamUser.getCreatedAt(),
                rootUser.getAccountId(),
                false,
                iamUser.getRole(),
                iamUser.getPermissionSet(),
                iamUser.getUsername(),
                rootUser.getEmail(),
                new java.util.ArrayList<>(iamUser.getAssignedProjectIdSet())
        );
    }

    public static UserResponse from(User user) {
        return fromRoot(user);
    }
}
