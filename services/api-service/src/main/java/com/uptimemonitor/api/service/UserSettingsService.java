package com.uptimemonitor.api.service;

import com.uptimemonitor.api.dto.NotificationPreferencesDto;
import com.uptimemonitor.common.entity.UserNotificationPreferences;
import com.uptimemonitor.common.repository.UserNotificationPreferencesRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class UserSettingsService {

    private final UserNotificationPreferencesRepository preferencesRepository;

    public UserSettingsService(UserNotificationPreferencesRepository preferencesRepository) {
        this.preferencesRepository = preferencesRepository;
    }

    @Transactional(readOnly = true)
    public NotificationPreferencesDto getPreferences(UUID userId) {
        UserNotificationPreferences prefs = preferencesRepository.findByUserId(userId)
                .orElseGet(() -> UserNotificationPreferences.builder()
                        .userId(userId)
                        .emailEnabled(true)
                        .notifyOnDown(true)
                        .notifyOnRecovery(true)
                        .notifyOnSlow(true)
                        .slowThresholdMs(2000)
                        .repeatReminder("1h")
                        .mutedProjectIds("")
                        .build());

        return toDto(prefs);
    }

    @Transactional
    public NotificationPreferencesDto updatePreferences(UUID userId, NotificationPreferencesDto dto) {
        UserNotificationPreferences prefs = preferencesRepository.findByUserId(userId)
                .orElseGet(() -> UserNotificationPreferences.builder()
                        .userId(userId)
                        .build());

        if (dto.emailEnabled() != null) prefs.setEmailEnabled(dto.emailEnabled());
        if (dto.notifyOnDown() != null) prefs.setNotifyOnDown(dto.notifyOnDown());
        if (dto.notifyOnRecovery() != null) prefs.setNotifyOnRecovery(dto.notifyOnRecovery());
        if (dto.notifyOnSlow() != null) prefs.setNotifyOnSlow(dto.notifyOnSlow());
        if (dto.slowThresholdMs() != null) prefs.setSlowThresholdMs(dto.slowThresholdMs());
        if (dto.repeatReminder() != null && !dto.repeatReminder().isBlank()) {
            prefs.setRepeatReminder(dto.repeatReminder().trim());
        }

        if (dto.mutedProjectIds() != null) {
            String joined = String.join(",", dto.mutedProjectIds());
            prefs.setMutedProjectIds(joined);
        }

        UserNotificationPreferences saved = preferencesRepository.save(prefs);
        return toDto(saved);
    }

    private NotificationPreferencesDto toDto(UserNotificationPreferences prefs) {
        List<String> mutedIds = Collections.emptyList();
        if (prefs.getMutedProjectIds() != null && !prefs.getMutedProjectIds().isBlank()) {
            mutedIds = Arrays.stream(prefs.getMutedProjectIds().split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .collect(Collectors.toList());
        }

        return new NotificationPreferencesDto(
                prefs.getEmailEnabled() != null ? prefs.getEmailEnabled() : true,
                prefs.getNotifyOnDown() != null ? prefs.getNotifyOnDown() : true,
                prefs.getNotifyOnRecovery() != null ? prefs.getNotifyOnRecovery() : true,
                prefs.getNotifyOnSlow() != null ? prefs.getNotifyOnSlow() : true,
                prefs.getSlowThresholdMs() != null ? prefs.getSlowThresholdMs() : 2000,
                prefs.getRepeatReminder() != null ? prefs.getRepeatReminder() : "1h",
                mutedIds
        );
    }
}
