package com.uptimemonitor.api.service;

import com.uptimemonitor.api.dto.CreateMonitorRequest;
import com.uptimemonitor.api.dto.UpdateMonitorRequest;
import com.uptimemonitor.api.exception.BadRequestException;
import com.uptimemonitor.api.exception.ResourceNotFoundException;
import com.uptimemonitor.api.policy.MonitorLimitPolicy;
import com.uptimemonitor.common.entity.Monitor;
import com.uptimemonitor.common.entity.MonitorNotificationSettings;
import com.uptimemonitor.common.enums.MonitorStatus;
import com.uptimemonitor.common.repository.MonitorNotificationSettingsRepository;
import com.uptimemonitor.common.repository.MonitorRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class MonitorService {

    private static final Logger log = LoggerFactory.getLogger(MonitorService.class);

    private final MonitorRepository monitorRepository;
    private final MonitorNotificationSettingsRepository notificationSettingsRepository;
    private final MonitorLimitPolicy limitPolicy;
    private final ProjectService projectService;

    public MonitorService(MonitorRepository monitorRepository,
                          MonitorNotificationSettingsRepository notificationSettingsRepository,
                          MonitorLimitPolicy limitPolicy,
                          ProjectService projectService) {
        this.monitorRepository = monitorRepository;
        this.notificationSettingsRepository = notificationSettingsRepository;
        this.limitPolicy = limitPolicy;
        this.projectService = projectService;
    }

    /**
     * Create a new monitor. Enforces the 3-monitors-per-project quota.
     * Also creates default notification settings for the new monitor.
     */
    @Transactional
    public Monitor createMonitor(com.uptimemonitor.api.auth.SecurityPrincipal principal, CreateMonitorRequest request) {
        UUID targetProjectId = request.projectId();

        if (targetProjectId == null) {
            if (!principal.isRoot()) {
                throw new BadRequestException("Project is required. IAM users cannot add monitors to default project.");
            }
            targetProjectId = projectService.getOrCreateDefaultProject(principal.rootUserId()).getId();
        } else {
            projectService.getProjectEntity(targetProjectId, principal.rootUserId());
            if (!principal.canAccessProject(targetProjectId)) {
                throw new org.springframework.security.access.AccessDeniedException("You do not have access to this project.");
            }
        }

        // Enforce 3 monitors per project limit
        int currentProjectCount = monitorRepository.countByProjectId(targetProjectId);
        if (currentProjectCount >= 3) {
            throw new BadRequestException("Project monitor quota reached. Each project can have a maximum of 3 monitors.");
        }

        Monitor monitor = Monitor.builder()
                .userId(principal.rootUserId())
                .projectId(targetProjectId)
                .name(request.name())
                .url(request.url())
                .httpMethod(request.httpMethod())
                .expectedStatusCode(request.expectedStatusCode())
                .intervalSeconds(request.intervalSeconds())
                .timeoutMs(request.timeoutMs())
                .enabled(true)
                .currentStatus(MonitorStatus.UNKNOWN)
                .build();

        Monitor saved = monitorRepository.save(monitor);

        // Create default notification settings (email enabled, notify on down + recovery)
        MonitorNotificationSettings notifSettings = MonitorNotificationSettings.builder()
                .monitorId(saved.getId())
                .emailEnabled(true)
                .notifyOnDown(true)
                .notifyOnRecovery(true)
                .build();
        notificationSettingsRepository.save(notifSettings);

        log.info("Created monitor: id={}, name={}, url={}, userId={}, projectId={}",
                saved.getId(), saved.getName(), saved.getUrl(), principal.rootUserId(), targetProjectId);
        return saved;
    }

    @Transactional
    public Monitor createMonitor(UUID userId, CreateMonitorRequest request) {
        UUID targetProjectId = request.projectId();
        if (targetProjectId == null) {
            targetProjectId = projectService.getOrCreateDefaultProject(userId).getId();
        } else {
            projectService.getProjectEntity(targetProjectId, userId);
        }

        int currentProjectCount = monitorRepository.countByProjectId(targetProjectId);
        if (currentProjectCount >= 3) {
            throw new BadRequestException("Project monitor quota reached. Each project can have a maximum of 3 monitors.");
        }

        Monitor monitor = Monitor.builder()
                .userId(userId)
                .projectId(targetProjectId)
                .name(request.name())
                .url(request.url())
                .httpMethod(request.httpMethod())
                .expectedStatusCode(request.expectedStatusCode())
                .intervalSeconds(request.intervalSeconds())
                .timeoutMs(request.timeoutMs())
                .enabled(true)
                .currentStatus(MonitorStatus.UNKNOWN)
                .build();

        Monitor saved = monitorRepository.save(monitor);

        MonitorNotificationSettings notifSettings = MonitorNotificationSettings.builder()
                .monitorId(saved.getId())
                .emailEnabled(true)
                .notifyOnDown(true)
                .notifyOnRecovery(true)
                .build();
        notificationSettingsRepository.save(notifSettings);

        return saved;
    }

    @Transactional(readOnly = true)
    public List<Monitor> getMonitorsForPrincipal(com.uptimemonitor.api.auth.SecurityPrincipal principal, UUID projectId) {
        if (principal.isRoot()) {
            if (projectId != null) {
                return monitorRepository.findByProjectIdAndUserId(projectId, principal.rootUserId());
            }
            return monitorRepository.findByUserId(principal.rootUserId());
        } else {
            // IAM user: only see monitors belonging to assigned projects, never default project
            java.util.Set<UUID> assigned = principal.assignedProjectIds();
            if (assigned == null || assigned.isEmpty()) {
                return java.util.Collections.emptyList();
            }
            if (projectId != null) {
                if (!principal.canAccessProject(projectId)) {
                    return java.util.Collections.emptyList();
                }
                return monitorRepository.findByProjectIdAndUserId(projectId, principal.rootUserId());
            }
            return monitorRepository.findByUserIdAndProjectIdIn(principal.rootUserId(), assigned);
        }
    }

    @Transactional(readOnly = true)
    public List<Monitor> getMonitorsByUser(UUID userId) {
        return monitorRepository.findByUserId(userId);
    }

    @Transactional(readOnly = true)
    public List<Monitor> getMonitorsByProjectAndUser(UUID projectId, UUID userId) {
        return monitorRepository.findByProjectIdAndUserId(projectId, userId);
    }

    @Transactional(readOnly = true)
    public Monitor getMonitorByIdAndPrincipal(UUID monitorId, com.uptimemonitor.api.auth.SecurityPrincipal principal) {
        Monitor monitor = monitorRepository.findByIdAndUserId(monitorId, principal.rootUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Monitor", monitorId));
        if (!principal.canAccessProject(monitor.getProjectId())) {
            throw new org.springframework.security.access.AccessDeniedException("You do not have access to this monitor's project.");
        }
        return monitor;
    }

    @Transactional(readOnly = true)
    public Monitor getMonitorByIdAndUser(UUID monitorId, UUID userId) {
        return monitorRepository.findByIdAndUserId(monitorId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Monitor", monitorId));
    }

    @Transactional
    public Monitor updateMonitor(UUID monitorId, com.uptimemonitor.api.auth.SecurityPrincipal principal, UpdateMonitorRequest request) {
        Monitor monitor = getMonitorByIdAndPrincipal(monitorId, principal);

        if (request.projectId() != null && !request.projectId().equals(monitor.getProjectId())) {
            if (!principal.canAccessProject(request.projectId())) {
                throw new org.springframework.security.access.AccessDeniedException("Cannot move monitor to a project you cannot access.");
            }
            projectService.getProjectEntity(request.projectId(), principal.rootUserId());
            int targetCount = monitorRepository.countByProjectId(request.projectId());
            if (targetCount >= 3) {
                throw new BadRequestException("Target project has already reached maximum 3 monitors.");
            }
            monitor.setProjectId(request.projectId());
        }
        if (request.name() != null) monitor.setName(request.name());
        if (request.url() != null) monitor.setUrl(request.url());
        if (request.httpMethod() != null) monitor.setHttpMethod(request.httpMethod());
        if (request.expectedStatusCode() != null) monitor.setExpectedStatusCode(request.expectedStatusCode());
        if (request.intervalSeconds() != null) monitor.setIntervalSeconds(request.intervalSeconds());
        if (request.timeoutMs() != null) monitor.setTimeoutMs(request.timeoutMs());

        log.info("Updated monitor: id={}", monitorId);
        return monitorRepository.save(monitor);
    }

    @Transactional
    public Monitor updateMonitor(UUID monitorId, UUID userId, UpdateMonitorRequest request) {
        Monitor monitor = getMonitorByIdAndUser(monitorId, userId);

        if (request.projectId() != null && !request.projectId().equals(monitor.getProjectId())) {
            projectService.getProjectEntity(request.projectId(), userId);
            int targetCount = monitorRepository.countByProjectId(request.projectId());
            if (targetCount >= 3) {
                throw new BadRequestException("Target project has already reached maximum 3 monitors.");
            }
            monitor.setProjectId(request.projectId());
        }
        if (request.name() != null) monitor.setName(request.name());
        if (request.url() != null) monitor.setUrl(request.url());
        if (request.httpMethod() != null) monitor.setHttpMethod(request.httpMethod());
        if (request.expectedStatusCode() != null) monitor.setExpectedStatusCode(request.expectedStatusCode());
        if (request.intervalSeconds() != null) monitor.setIntervalSeconds(request.intervalSeconds());
        if (request.timeoutMs() != null) monitor.setTimeoutMs(request.timeoutMs());

        log.info("Updated monitor: id={}", monitorId);
        return monitorRepository.save(monitor);
    }

    @Transactional
    public void deleteMonitor(UUID monitorId, com.uptimemonitor.api.auth.SecurityPrincipal principal) {
        Monitor monitor = getMonitorByIdAndPrincipal(monitorId, principal);
        monitorRepository.delete(monitor);
        log.info("Deleted monitor: id={}", monitorId);
    }

    @Transactional
    public void deleteMonitor(UUID monitorId, UUID userId) {
        Monitor monitor = getMonitorByIdAndUser(monitorId, userId);
        monitorRepository.delete(monitor);
        log.info("Deleted monitor: id={}", monitorId);
    }

    @Transactional
    public Monitor pauseMonitor(UUID monitorId, com.uptimemonitor.api.auth.SecurityPrincipal principal) {
        Monitor monitor = getMonitorByIdAndPrincipal(monitorId, principal);
        monitor.setEnabled(false);
        monitor.setCurrentStatus(MonitorStatus.PAUSED);
        log.info("Paused monitor: id={}", monitorId);
        return monitorRepository.save(monitor);
    }

    @Transactional
    public Monitor pauseMonitor(UUID monitorId, UUID userId) {
        Monitor monitor = getMonitorByIdAndUser(monitorId, userId);
        monitor.setEnabled(false);
        monitor.setCurrentStatus(MonitorStatus.PAUSED);
        log.info("Paused monitor: id={}", monitorId);
        return monitorRepository.save(monitor);
    }

    @Transactional
    public Monitor resumeMonitor(UUID monitorId, com.uptimemonitor.api.auth.SecurityPrincipal principal) {
        Monitor monitor = getMonitorByIdAndPrincipal(monitorId, principal);
        monitor.setEnabled(true);
        monitor.setCurrentStatus(MonitorStatus.UNKNOWN);
        log.info("Resumed monitor: id={}", monitorId);
        return monitorRepository.save(monitor);
    }

    @Transactional
    public Monitor resumeMonitor(UUID monitorId, UUID userId) {
        Monitor monitor = getMonitorByIdAndUser(monitorId, userId);
        monitor.setEnabled(true);
        monitor.setCurrentStatus(MonitorStatus.UNKNOWN);
        log.info("Resumed monitor: id={}", monitorId);
        return monitorRepository.save(monitor);
    }

    @Transactional(readOnly = true)
    public int getMonitorCount(UUID userId) {
        return monitorRepository.countByUserId(userId);
    }

    public int getMaxMonitorsPerUser() {
        return limitPolicy.getMaxMonitorsPerUser();
    }
}
