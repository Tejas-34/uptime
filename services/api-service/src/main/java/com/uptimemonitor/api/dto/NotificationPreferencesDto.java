package com.uptimemonitor.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record NotificationPreferencesDto(
        @NotNull Boolean emailEnabled,
        @NotNull Boolean notifyOnDown,
        @NotNull Boolean notifyOnRecovery,
        @NotNull Boolean notifyOnSlow,
        @Min(100) @Max(60000) Integer slowThresholdMs,
        String repeatReminder,
        List<String> mutedProjectIds
) {}
