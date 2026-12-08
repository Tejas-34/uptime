package com.uptimemonitor.api.controller;

import com.uptimemonitor.api.auth.SecurityPrincipal;
import com.uptimemonitor.api.auth.SecurityUtils;
import com.uptimemonitor.api.dto.OverviewResponse;
import com.uptimemonitor.api.service.OverviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/overview")
@Tag(name = "Overview", description = "Aggregated workspace uptime metrics and health status")
public class OverviewController {

    private final OverviewService overviewService;
    private final SecurityUtils securityUtils;

    public OverviewController(OverviewService overviewService, SecurityUtils securityUtils) {
        this.overviewService = overviewService;
        this.securityUtils = securityUtils;
    }

    @GetMapping
    @Operation(summary = "Get overview dashboard data", description = "Returns aggregated health score, operational counts, project breakdown, and incident telemetry")
    public ResponseEntity<OverviewResponse> getOverview() {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("READ");
        return ResponseEntity.ok(overviewService.getOverviewForPrincipal(principal));
    }
}
