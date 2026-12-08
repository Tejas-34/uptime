package com.uptimemonitor.api.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OverviewResponse {
    private int overallHealthScore;
    private String overallHealthStatus;
    private OperationalSummary operationalSummary;
    private AlertBanner alertBanner;
    private List<ProjectSummary> projectSummaries;
    private List<RecentIncident> recentIncidents;
    private List<SlowestMonitor> slowestMonitors;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OperationalSummary {
        private long total;
        private long up;
        private long down;
        private long paused;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AlertBanner {
        private boolean hasActiveIncident;
        private String message;
        private String details;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProjectSummary {
        private UUID id;
        private String name;
        private String badgeInitial;
        private String badgeColor;
        private int monitorCount;
        private double uptimePercentage;
        private String statusPill;
        private String statusLevel;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecentIncident {
        private UUID monitorId;
        private String monitorName;
        private String projectName;
        private String status;
        private String description;
        private String timestamp;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SlowestMonitor {
        private UUID monitorId;
        private String monitorName;
        private String projectName;
        private long avgResponseTimeMs;
        private int relativePercent;
    }
}
