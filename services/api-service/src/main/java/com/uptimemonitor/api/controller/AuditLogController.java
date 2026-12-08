package com.uptimemonitor.api.controller;

import com.uptimemonitor.api.auth.SecurityPrincipal;
import com.uptimemonitor.api.auth.SecurityUtils;
import com.uptimemonitor.api.dto.AuthAuditLogResponse;
import com.uptimemonitor.api.service.AuditLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth/audit-logs")
@Tag(name = "Auth Audit Logs", description = "Authentication and session audit trail")
public class AuditLogController {

    private final AuditLogService auditLogService;
    private final SecurityUtils securityUtils;

    public AuditLogController(AuditLogService auditLogService, SecurityUtils securityUtils) {
        this.auditLogService = auditLogService;
        this.securityUtils = securityUtils;
    }

    @GetMapping
    @Operation(summary = "List auth audit logs", description = "Returns login and logout audit trail for root account and IAM users")
    public ResponseEntity<Page<AuthAuditLogResponse>> listAuditLogs(
            @RequestParam(required = false) String eventType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        if (!principal.isRoot()) {
            throw new org.springframework.security.access.AccessDeniedException("Only the root account owner can view auth audit logs");
        }
        int safeSize = Math.min(Math.max(size, 1), 100);
        Page<AuthAuditLogResponse> response = auditLogService.listAuditLogs(
                principal.rootUserId(), eventType, PageRequest.of(page, safeSize));
        return ResponseEntity.ok(response);
    }
}
