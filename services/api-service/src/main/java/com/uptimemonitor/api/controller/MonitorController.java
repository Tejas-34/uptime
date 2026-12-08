package com.uptimemonitor.api.controller;

import com.uptimemonitor.api.auth.SecurityPrincipal;
import com.uptimemonitor.api.auth.SecurityUtils;
import com.uptimemonitor.api.dto.*;
import com.uptimemonitor.api.service.MonitorService;
import com.uptimemonitor.api.service.NotificationSettingsService;
import com.uptimemonitor.api.service.StatisticsService;
import com.uptimemonitor.common.entity.Monitor;
import com.uptimemonitor.common.entity.MonitorNotificationSettings;
import com.uptimemonitor.common.entity.Project;
import com.uptimemonitor.common.repository.MonitorCheckResultRepository;
import com.uptimemonitor.common.repository.ProjectRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/monitors")
@Tag(name = "Monitors", description = "Monitor CRUD, statistics, and notification settings")
public class MonitorController {

    private final MonitorService monitorService;
    private final StatisticsService statisticsService;
    private final NotificationSettingsService notificationSettingsService;
    private final MonitorCheckResultRepository checkResultRepository;
    private final ProjectRepository projectRepository;
    private final SecurityUtils securityUtils;

    public MonitorController(MonitorService monitorService,
                             StatisticsService statisticsService,
                             NotificationSettingsService notificationSettingsService,
                             MonitorCheckResultRepository checkResultRepository,
                             ProjectRepository projectRepository,
                             SecurityUtils securityUtils) {
        this.monitorService = monitorService;
        this.statisticsService = statisticsService;
        this.notificationSettingsService = notificationSettingsService;
        this.checkResultRepository = checkResultRepository;
        this.projectRepository = projectRepository;
        this.securityUtils = securityUtils;
    }

    // ── CRUD ──────────────────────────────────────────────

    @PostMapping
    @Operation(summary = "Create a monitor", description = "Creates a new monitor (max 3 per project)")
    public ResponseEntity<MonitorResponse> createMonitor(@Valid @RequestBody CreateMonitorRequest request) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("CREATE");

        Monitor monitor = monitorService.createMonitor(principal, request);
        String projectName = projectRepository.findById(monitor.getProjectId())
                .map(Project::getName)
                .orElse("Default Project");
        return ResponseEntity.status(HttpStatus.CREATED).body(MonitorResponse.from(monitor, projectName));
    }

    @GetMapping
    @Operation(summary = "List monitors", description = "Returns monitors accessible to the current user or filtered by projectId")
    public ResponseEntity<List<MonitorResponse>> listMonitors(@RequestParam(required = false) UUID projectId) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("READ");

        List<Monitor> monitors = monitorService.getMonitorsForPrincipal(principal, projectId);

        Map<UUID, String> projectNames = projectRepository.findByUserIdOrderByCreatedAtAsc(principal.rootUserId()).stream()
                .collect(Collectors.toMap(Project::getId, Project::getName, (a, b) -> a));

        List<MonitorResponse> response = monitors.stream()
                .map(m -> MonitorResponse.from(m, projectNames.getOrDefault(m.getProjectId(), "Default Project")))
                .toList();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get monitor", description = "Returns a specific monitor owned by the account")
    public ResponseEntity<MonitorResponse> getMonitor(@PathVariable UUID id) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("READ");

        Monitor monitor = monitorService.getMonitorByIdAndPrincipal(id, principal);
        String projectName = projectRepository.findById(monitor.getProjectId())
                .map(Project::getName)
                .orElse("Default Project");

        return ResponseEntity.ok(MonitorResponse.from(monitor, projectName));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update monitor")
    public ResponseEntity<MonitorResponse> updateMonitor(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateMonitorRequest request) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("UPDATE");

        Monitor updated = monitorService.updateMonitor(id, principal, request);
        String projectName = projectRepository.findById(updated.getProjectId())
                .map(Project::getName)
                .orElse("Default Project");

        return ResponseEntity.ok(MonitorResponse.from(updated, projectName));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete monitor")
    public ResponseEntity<Void> deleteMonitor(@PathVariable UUID id) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("DELETE");

        monitorService.deleteMonitor(id, principal);
        return ResponseEntity.noContent().build();
    }

    // ── Pause / Resume ────────────────────────────────────

    @PostMapping("/{id}/pause")
    @Operation(summary = "Pause monitor")
    public ResponseEntity<MonitorResponse> pauseMonitor(@PathVariable UUID id) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("UPDATE");

        Monitor paused = monitorService.pauseMonitor(id, principal);
        String projectName = projectRepository.findById(paused.getProjectId())
                .map(Project::getName)
                .orElse("Default Project");

        return ResponseEntity.ok(MonitorResponse.from(paused, projectName));
    }

    @PostMapping("/{id}/resume")
    @Operation(summary = "Resume monitor")
    public ResponseEntity<MonitorResponse> resumeMonitor(@PathVariable UUID id) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("UPDATE");

        Monitor resumed = monitorService.resumeMonitor(id, principal);
        String projectName = projectRepository.findById(resumed.getProjectId())
                .map(Project::getName)
                .orElse("Default Project");

        return ResponseEntity.ok(MonitorResponse.from(resumed, projectName));
    }

    // ── Check Results ─────────────────────────────────────

    @GetMapping("/{id}/checks")
    @Operation(summary = "Get check results", description = "Paginated historical check results")
    public ResponseEntity<List<CheckResultResponse>> getCheckResults(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("READ");

        monitorService.getMonitorByIdAndPrincipal(id, principal);

        var results = checkResultRepository
                .findByMonitorIdOrderByCheckedAtDesc(id, PageRequest.of(page, Math.min(size, 100)))
                .map(CheckResultResponse::from)
                .getContent();
        return ResponseEntity.ok(results);
    }

    // ── Statistics ─────────────────────────────────────────

    @GetMapping("/{id}/statistics")
    @Operation(summary = "Get uptime statistics")
    public ResponseEntity<List<UptimeStatisticsResponse>> getStatistics(@PathVariable UUID id) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("READ");

        monitorService.getMonitorByIdAndPrincipal(id, principal);
        return ResponseEntity.ok(statisticsService.getStatistics(id));
    }

    // ── Notification Settings ─────────────────────────────

    @GetMapping("/{id}/notifications")
    @Operation(summary = "Get notification settings")
    public ResponseEntity<NotificationSettingsResponse> getNotificationSettings(@PathVariable UUID id) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("READ");

        monitorService.getMonitorByIdAndPrincipal(id, principal);
        MonitorNotificationSettings settings = notificationSettingsService.getSettings(id);
        return ResponseEntity.ok(NotificationSettingsResponse.from(settings));
    }

    @PutMapping("/{id}/notifications")
    @Operation(summary = "Update notification settings")
    public ResponseEntity<NotificationSettingsResponse> updateNotificationSettings(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateNotificationSettingsRequest request) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("UPDATE");

        monitorService.getMonitorByIdAndPrincipal(id, principal);
        MonitorNotificationSettings updated = notificationSettingsService.updateSettings(id, request);
        return ResponseEntity.ok(NotificationSettingsResponse.from(updated));
    }
}
