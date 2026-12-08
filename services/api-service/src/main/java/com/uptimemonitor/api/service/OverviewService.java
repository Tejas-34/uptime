package com.uptimemonitor.api.service;

import com.uptimemonitor.api.auth.SecurityPrincipal;
import com.uptimemonitor.api.dto.OverviewResponse;
import com.uptimemonitor.common.entity.Monitor;
import com.uptimemonitor.common.entity.Project;
import com.uptimemonitor.common.enums.MonitorStatus;
import com.uptimemonitor.common.repository.MonitorCheckResultRepository;
import com.uptimemonitor.common.repository.ProjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class OverviewService {

    private final MonitorService monitorService;
    private final ProjectRepository projectRepository;
    private final MonitorCheckResultRepository checkResultRepository;

    public OverviewService(MonitorService monitorService,
                           ProjectRepository projectRepository,
                           MonitorCheckResultRepository checkResultRepository) {
        this.monitorService = monitorService;
        this.projectRepository = projectRepository;
        this.checkResultRepository = checkResultRepository;
    }

    @Transactional(readOnly = true)
    public OverviewResponse getOverviewForPrincipal(SecurityPrincipal principal) {
        List<Monitor> monitors = monitorService.getMonitorsForPrincipal(principal, null);
        List<Project> allProjects = projectRepository.findByUserIdOrderByCreatedAtAsc(principal.rootUserId());

        // Filter projects based on principal access
        List<Project> accessibleProjects = allProjects.stream()
                .filter(p -> principal.canAccessProject(p.getId()))
                .toList();

        Map<UUID, String> projectNames = accessibleProjects.stream()
                .collect(Collectors.toMap(Project::getId, Project::getName, (a, b) -> a));

        long total = monitors.size();
        long up = monitors.stream().filter(m -> m.getCurrentStatus() == MonitorStatus.UP).count();
        long down = monitors.stream().filter(m -> m.getCurrentStatus() == MonitorStatus.DOWN).count();
        long paused = monitors.stream().filter(m -> m.getCurrentStatus() == MonitorStatus.PAUSED).count();

        // Calculate Overall Health Score (0-100)
        int overallScore;
        String overallStatus;
        if (total == 0) {
            overallScore = 100;
            overallStatus = "Healthy";
        } else {
            long active = total - paused;
            if (active <= 0) {
                overallScore = 100;
                overallStatus = "Paused";
            } else {
                overallScore = (int) Math.round(((double) up / active) * 100.0);
                if (overallScore >= 90) {
                    overallStatus = "Healthy";
                } else if (overallScore >= 70) {
                    overallStatus = "Degraded";
                } else {
                    overallStatus = "Critical";
                }
            }
        }

        // Alert Banner
        boolean hasActiveIncident = down > 0;
        String bannerMsg = hasActiveIncident ? down + (down == 1 ? " monitor needs attention" : " monitors need attention") : "All systems operational";
        String firstDownName = monitors.stream()
                .filter(m -> m.getCurrentStatus() == MonitorStatus.DOWN)
                .findFirst()
                .map(m -> m.getName() + " in " + projectNames.getOrDefault(m.getProjectId(), "Default") + " is down. ")
                .orElse("");
        String bannerDetails = hasActiveIncident ? firstDownName + up + " of " + total + " monitors are up." : "All " + total + " monitors are functioning within expected latency thresholds.";

        OverviewResponse.AlertBanner banner = OverviewResponse.AlertBanner.builder()
                .hasActiveIncident(hasActiveIncident)
                .message(bannerMsg)
                .details(bannerDetails)
                .build();

        // Project Summaries
        String[] colors = {"blue", "purple", "emerald", "amber", "rose"};
        List<OverviewResponse.ProjectSummary> projectSummaries = new ArrayList<>();
        int colorIdx = 0;

        for (Project proj : accessibleProjects) {
            List<Monitor> projMonitors = monitors.stream()
                    .filter(m -> Objects.equals(m.getProjectId(), proj.getId()))
                    .toList();

            int count = projMonitors.size();
            long projUp = projMonitors.stream().filter(m -> m.getCurrentStatus() == MonitorStatus.UP).count();
            long projDown = projMonitors.stream().filter(m -> m.getCurrentStatus() == MonitorStatus.DOWN).count();
            long projPaused = projMonitors.stream().filter(m -> m.getCurrentStatus() == MonitorStatus.PAUSED).count();

            double uptimePercent;
            String statusPill;
            String statusLevel;

            if (count == 0) {
                uptimePercent = 100.0;
                statusPill = "No monitors";
                statusLevel = "UP";
            } else if (projDown > 0) {
                uptimePercent = Math.round(((double) projUp / count) * 10000.0) / 100.0;
                statusPill = projDown + " down";
                statusLevel = "DOWN";
            } else if (projPaused > 0) {
                uptimePercent = 100.0;
                statusPill = projPaused + " paused";
                statusLevel = "PAUSED";
            } else {
                uptimePercent = 100.0;
                statusPill = "All up";
                statusLevel = "UP";
            }

            String initial = (proj.getName() != null && !proj.getName().isEmpty())
                    ? proj.getName().substring(0, 1).toUpperCase()
                    : "P";

            projectSummaries.add(OverviewResponse.ProjectSummary.builder()
                    .id(proj.getId())
                    .name(proj.getName())
                    .badgeInitial(initial)
                    .badgeColor(colors[colorIdx % colors.length])
                    .monitorCount(count)
                    .uptimePercentage(uptimePercent)
                    .statusPill(statusPill)
                    .statusLevel(statusLevel)
                    .build());

            colorIdx++;
        }

        // Recent Incidents
        List<OverviewResponse.RecentIncident> recentIncidents = new ArrayList<>();
        monitors.stream()
                .filter(m -> m.getCurrentStatus() == MonitorStatus.DOWN)
                .forEach(m -> recentIncidents.add(OverviewResponse.RecentIncident.builder()
                        .monitorId(m.getId())
                        .monitorName(m.getName())
                        .projectName(projectNames.getOrDefault(m.getProjectId(), "Default"))
                        .status("Ongoing")
                        .description("Endpoint down / failing health check")
                        .timestamp(m.getLastCheckedAt() != null ? m.getLastCheckedAt().toString() : Instant.now().toString())
                        .build()));

        // Slowest Monitors (24h average)
        Instant since24h = Instant.now().minus(Duration.ofHours(24));
        List<OverviewResponse.SlowestMonitor> slowest = new ArrayList<>();

        for (Monitor m : monitors) {
            double avg = checkResultRepository.avgResponseTime(m.getId(), since24h);
            if (avg > 0) {
                slowest.add(OverviewResponse.SlowestMonitor.builder()
                        .monitorId(m.getId())
                        .monitorName(m.getName())
                        .projectName(projectNames.getOrDefault(m.getProjectId(), "Default"))
                        .avgResponseTimeMs(Math.round(avg))
                        .relativePercent(10)
                        .build());
            }
        }

        slowest.sort(Comparator.comparingLong(OverviewResponse.SlowestMonitor::getAvgResponseTimeMs).reversed());
        long maxLatency = slowest.isEmpty() ? 1000 : Math.max(1, slowest.get(0).getAvgResponseTimeMs());

        List<OverviewResponse.SlowestMonitor> topSlowest = slowest.stream()
                .limit(5)
                .peek(s -> s.setRelativePercent(Math.max(5, (int) Math.round(((double) s.getAvgResponseTimeMs() / maxLatency) * 95.0))))
                .toList();

        return OverviewResponse.builder()
                .overallHealthScore(overallScore)
                .overallHealthStatus(overallStatus)
                .operationalSummary(OverviewResponse.OperationalSummary.builder()
                        .total(total)
                        .up(up)
                        .down(down)
                        .paused(paused)
                        .build())
                .alertBanner(banner)
                .projectSummaries(projectSummaries)
                .recentIncidents(recentIncidents)
                .slowestMonitors(topSlowest)
                .build();
    }
}
