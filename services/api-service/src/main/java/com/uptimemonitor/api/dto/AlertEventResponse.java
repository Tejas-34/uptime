package com.uptimemonitor.api.dto;

import java.time.Instant;
import java.util.UUID;

public record AlertEventResponse(
        UUID id,
        UUID monitorId,
        String monitorName,
        UUID projectId,
        String projectName,
        String type,
        String channel,
        String recipient,
        String status,
        String errorMessage,
        Instant createdAt
) {}
