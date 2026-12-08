package com.uptimemonitor.api.controller;

import com.uptimemonitor.api.auth.SecurityPrincipal;
import com.uptimemonitor.api.auth.SecurityUtils;
import com.uptimemonitor.api.dto.NotificationPreferencesDto;
import com.uptimemonitor.api.service.UserSettingsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings/notifications")
@Tag(name = "Notification Settings", description = "Global user notification preferences and project mute toggles")
public class UserSettingsController {

    private final UserSettingsService userSettingsService;
    private final SecurityUtils securityUtils;

    public UserSettingsController(UserSettingsService userSettingsService, SecurityUtils securityUtils) {
        this.userSettingsService = userSettingsService;
        this.securityUtils = securityUtils;
    }

    @GetMapping
    @Operation(summary = "Get notification preferences", description = "Returns global notification triggers, latency thresholds, and project mute settings")
    public ResponseEntity<NotificationPreferencesDto> getNotificationPreferences() {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        return ResponseEntity.ok(userSettingsService.getPreferences(principal.rootUserId()));
    }

    @PutMapping
    @Operation(summary = "Update notification preferences", description = "Updates global notification triggers, latency thresholds, and project mute settings")
    public ResponseEntity<NotificationPreferencesDto> updateNotificationPreferences(
            @Valid @RequestBody NotificationPreferencesDto dto) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        return ResponseEntity.ok(userSettingsService.updatePreferences(principal.rootUserId(), dto));
    }
}
