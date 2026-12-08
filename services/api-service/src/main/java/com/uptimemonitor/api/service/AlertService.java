package com.uptimemonitor.api.service;

import com.uptimemonitor.api.auth.SecurityPrincipal;
import com.uptimemonitor.api.dto.AlertEventResponse;
import com.uptimemonitor.common.entity.Monitor;
import com.uptimemonitor.common.entity.NotificationEvent;
import com.uptimemonitor.common.entity.Project;
import com.uptimemonitor.common.repository.MonitorRepository;
import com.uptimemonitor.common.repository.NotificationEventRepository;
import com.uptimemonitor.common.repository.ProjectRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class AlertService {

    private final NotificationEventRepository notificationEventRepository;
    private final MonitorRepository monitorRepository;
    private final ProjectRepository projectRepository;

    public AlertService(
            NotificationEventRepository notificationEventRepository,
            MonitorRepository monitorRepository,
            ProjectRepository projectRepository) {
        this.notificationEventRepository = notificationEventRepository;
        this.monitorRepository = monitorRepository;
        this.projectRepository = projectRepository;
    }

    @Transactional(readOnly = true)
    public Page<AlertEventResponse> listAlerts(
            SecurityPrincipal principal,
            String search,
            String type,
            String status,
            Pageable pageable) {

        principal.requirePermission("READ");

        // 1. Get monitors accessible to principal
        List<Monitor> accessibleMonitors;
        if (principal.isRoot()) {
            accessibleMonitors = monitorRepository.findByUserId(principal.rootUserId());
        } else if (principal.assignedProjectIds() != null && !principal.assignedProjectIds().isEmpty()) {
            accessibleMonitors = monitorRepository.findByUserIdAndProjectIdIn(
                    principal.rootUserId(), principal.assignedProjectIds());
        } else {
            accessibleMonitors = monitorRepository.findByUserId(principal.rootUserId());
        }

        // 2. Filter monitors by search if present
        if (search != null && !search.trim().isEmpty()) {
            String lowerSearch = search.trim().toLowerCase();
            accessibleMonitors = accessibleMonitors.stream()
                    .filter(m -> m.getName().toLowerCase().contains(lowerSearch))
                    .toList();
        }

        if (accessibleMonitors.isEmpty()) {
            return new PageImpl<>(Collections.emptyList(), pageable, 0);
        }

        Map<UUID, Monitor> monitorMap = accessibleMonitors.stream()
                .collect(Collectors.toMap(Monitor::getId, m -> m));

        Set<UUID> projectIds = accessibleMonitors.stream()
                .map(Monitor::getProjectId)
                .collect(Collectors.toSet());

        Map<UUID, Project> projectMap = projectRepository.findAllById(projectIds).stream()
                .collect(Collectors.toMap(Project::getId, p -> p));

        // 3. Query notification events
        Page<NotificationEvent> eventPage = notificationEventRepository.findFilteredEvents(
                monitorMap.keySet(), type, status, pageable);

        // 4. Map to DTO
        List<AlertEventResponse> responseList = eventPage.getContent().stream()
                .map(event -> {
                    Monitor mon = monitorMap.get(event.getMonitorId());
                    String monName = mon != null ? mon.getName() : "Unknown Monitor";
                    UUID projId = mon != null ? mon.getProjectId() : null;
                    Project proj = projId != null ? projectMap.get(projId) : null;
                    String projName = proj != null ? proj.getName() : "Unknown Project";

                    return new AlertEventResponse(
                            event.getId(),
                            event.getMonitorId(),
                            monName,
                            projId,
                            projName,
                            event.getType(),
                            event.getChannel(),
                            event.getRecipient(),
                            event.getStatus(),
                            event.getErrorMessage(),
                            event.getCreatedAt()
                    );
                })
                .toList();

        return new PageImpl<>(responseList, pageable, eventPage.getTotalElements());
    }

    @Transactional
    public AlertEventResponse triggerTestAlert(SecurityPrincipal principal) {
        principal.requirePermission("UPDATE");

        List<Monitor> monitors = monitorRepository.findByUserId(principal.rootUserId());
        UUID monitorId = monitors.isEmpty() ? UUID.randomUUID() : monitors.get(0).getId();

        NotificationEvent testEvent = NotificationEvent.builder()
                .monitorId(monitorId)
                .type("TEST")
                .channel("EMAIL")
                .recipient(principal.emailOrUsername())
                .status("SENT")
                .build();

        NotificationEvent saved = notificationEventRepository.save(testEvent);

        Monitor mon = monitors.isEmpty() ? null : monitors.get(0);
        String monName = mon != null ? mon.getName() : "Test Monitor";
        UUID projId = mon != null ? mon.getProjectId() : null;
        Project proj = projId != null ? projectRepository.findById(projId).orElse(null) : null;
        String projName = proj != null ? proj.getName() : "Test Project";

        return new AlertEventResponse(
                saved.getId(),
                saved.getMonitorId(),
                monName,
                projId,
                projName,
                saved.getType(),
                saved.getChannel(),
                saved.getRecipient(),
                saved.getStatus(),
                saved.getErrorMessage(),
                saved.getCreatedAt()
        );
    }
}
