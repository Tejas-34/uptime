package com.uptimemonitor.api.controller;

import com.uptimemonitor.api.auth.SecurityPrincipal;
import com.uptimemonitor.api.auth.SecurityUtils;
import com.uptimemonitor.api.dto.AlertEventResponse;
import com.uptimemonitor.api.service.AlertService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/alerts")
@Tag(name = "Alerts", description = "Alert event history and notification delivery audit")
public class AlertController {

    private final AlertService alertService;
    private final SecurityUtils securityUtils;

    public AlertController(AlertService alertService, SecurityUtils securityUtils) {
        this.alertService = alertService;
        this.securityUtils = securityUtils;
    }

    @GetMapping
    @Operation(summary = "List alert events", description = "Returns paginated notification events with optional search and type filtering")
    public ResponseEntity<Page<AlertEventResponse>> listAlerts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        int safeSize = Math.min(Math.max(size, 1), 100);
        Page<AlertEventResponse> response = alertService.listAlerts(
                principal, search, type, status, PageRequest.of(page, safeSize));
        return ResponseEntity.ok(response);
    }

    @PostMapping("/test")
    @Operation(summary = "Trigger test alert", description = "Dispatches an immediate test alert to verify notification delivery")
    public ResponseEntity<Map<String, Object>> triggerTestAlert() {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        AlertEventResponse alert = alertService.triggerTestAlert(principal);
        return ResponseEntity.ok(Map.of(
                "status", "SUCCESS",
                "message", "Test alert email dispatched successfully to " + principal.emailOrUsername(),
                "event", alert
        ));
    }
}
