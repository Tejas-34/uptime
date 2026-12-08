package com.uptimemonitor.api.dto;

import com.uptimemonitor.common.entity.IamUser;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public record IamUserResponse(
        UUID id,
        UUID rootUserId,
        String username,
        String name,
        String role,
        String permissions,
        Set<String> permissionList,
        String status,
        List<UUID> assignedProjectIds,
        Instant createdAt,
        Instant updatedAt
) {
    public static IamUserResponse from(IamUser iamUser) {
        return new IamUserResponse(
                iamUser.getId(),
                iamUser.getRootUserId(),
                iamUser.getUsername(),
                iamUser.getName(),
                iamUser.getRole(),
                iamUser.getPermissions(),
                iamUser.getPermissionSet(),
                iamUser.getStatus(),
                new ArrayList<>(iamUser.getAssignedProjectIdSet()),
                iamUser.getCreatedAt(),
                iamUser.getUpdatedAt()
        );
    }
}
