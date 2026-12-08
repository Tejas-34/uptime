package com.uptimemonitor.api.controller;

import com.uptimemonitor.api.auth.SecurityPrincipal;
import com.uptimemonitor.api.auth.SecurityUtils;
import com.uptimemonitor.api.dto.UpdateWorkspaceRequest;
import com.uptimemonitor.api.dto.WorkspaceResponse;
import com.uptimemonitor.api.service.WorkspaceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/workspace")
@Tag(name = "Workspace", description = "Workspace configuration and IAM sign-in parameters")
public class WorkspaceController {

    private final WorkspaceService workspaceService;
    private final SecurityUtils securityUtils;

    public WorkspaceController(WorkspaceService workspaceService, SecurityUtils securityUtils) {
        this.workspaceService = workspaceService;
        this.securityUtils = securityUtils;
    }

    @GetMapping
    @Operation(summary = "Get workspace details", description = "Returns workspace name, account ID, and login URL")
    public ResponseEntity<WorkspaceResponse> getWorkspace() {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        if (!principal.isRoot()) {
            throw new AccessDeniedException("Only the root account owner can view workspace configuration");
        }
        return ResponseEntity.ok(workspaceService.getWorkspace(principal.rootUserId()));
    }

    @PutMapping
    @Operation(summary = "Update workspace name", description = "Updates workspace name (Root user only)")
    public ResponseEntity<WorkspaceResponse> updateWorkspace(@Valid @RequestBody UpdateWorkspaceRequest request) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        if (!principal.isRoot()) {
            throw new AccessDeniedException("Only the root account owner can rename the workspace");
        }
        return ResponseEntity.ok(workspaceService.updateWorkspace(principal.rootUserId(), request));
    }
}
