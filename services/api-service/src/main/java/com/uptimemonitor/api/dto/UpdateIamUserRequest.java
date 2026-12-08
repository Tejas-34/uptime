package com.uptimemonitor.api.dto;

import java.util.List;
import java.util.UUID;

public record UpdateIamUserRequest(
        String name,
        String role,
        String permissions,
        String status,
        String password,
        List<UUID> assignedProjectIds
) {}
