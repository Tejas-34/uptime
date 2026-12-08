package com.uptimemonitor.api.controller;

import com.uptimemonitor.api.auth.SecurityPrincipal;
import com.uptimemonitor.api.auth.SecurityUtils;
import com.uptimemonitor.api.dto.ProjectRequest;
import com.uptimemonitor.api.dto.ProjectResponse;
import com.uptimemonitor.api.service.ProjectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/projects")
@Tag(name = "Projects", description = "Project hierarchy management")
public class ProjectController {

    private final ProjectService projectService;
    private final SecurityUtils securityUtils;

    public ProjectController(ProjectService projectService, SecurityUtils securityUtils) {
        this.projectService = projectService;
        this.securityUtils = securityUtils;
    }

    @GetMapping
    @Operation(summary = "List projects", description = "Returns all projects accessible to the current user")
    public ResponseEntity<List<ProjectResponse>> listProjects() {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("READ");
        return ResponseEntity.ok(projectService.getProjectsForPrincipal(principal));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get project", description = "Returns details of a specific project")
    public ResponseEntity<ProjectResponse> getProject(@PathVariable UUID id) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("READ");
        return ResponseEntity.ok(projectService.getProject(id, principal));
    }

    @PostMapping
    @Operation(summary = "Create project", description = "Creates a new project under the account")
    public ResponseEntity<ProjectResponse> createProject(@Valid @RequestBody ProjectRequest request) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("CREATE");
        ProjectResponse created = projectService.createProject(principal, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update project", description = "Updates project details")
    public ResponseEntity<ProjectResponse> updateProject(
            @PathVariable UUID id,
            @Valid @RequestBody ProjectRequest request) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("UPDATE");
        ProjectResponse updated = projectService.updateProject(id, principal, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete project", description = "Deletes a project and its monitors")
    public ResponseEntity<Void> deleteProject(@PathVariable UUID id) {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        principal.requirePermission("DELETE");
        if (!principal.canAccessProject(id)) {
            throw new org.springframework.security.access.AccessDeniedException("You do not have access to delete this project.");
        }
        projectService.deleteProject(id, principal.rootUserId());
        return ResponseEntity.noContent().build();
    }
}
