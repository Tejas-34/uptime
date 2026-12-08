package com.uptimemonitor.api.dto;

import com.uptimemonitor.common.entity.Project;

import java.time.Instant;
import java.util.UUID;

public record ProjectResponse(
        UUID id,
        UUID userId,
        String name,
        String description,
        int monitorCount,
        Instant createdAt,
        Instant updatedAt
) {
    public static ProjectResponse from(Project project, int monitorCount) {
        return new ProjectResponse(
                project.getId(),
                project.getUserId(),
                project.getName(),
                project.getDescription(),
                monitorCount,
                project.getCreatedAt(),
                project.getUpdatedAt()
        );
    }
}
