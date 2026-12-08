package com.uptimemonitor.api.dto;

import java.time.Instant;
import java.util.UUID;

public record AuthAuditLogResponse(
        UUID id,
        String actorType,
        String actorName,
        String eventType,
        String location,
        String ipAddress,
        String sessionDuration,
        Instant createdAt
) {}
