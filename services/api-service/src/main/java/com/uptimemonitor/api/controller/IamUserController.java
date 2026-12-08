package com.uptimemonitor.api.controller;

import com.uptimemonitor.api.auth.SecurityPrincipal;
import com.uptimemonitor.api.auth.SecurityUtils;
import com.uptimemonitor.api.dto.CreateIamUserRequest;
import com.uptimemonitor.api.dto.IamUserResponse;
import com.uptimemonitor.api.dto.UpdateIamUserRequest;
import com.uptimemonitor.api.service.IamUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/iam/users")
@Tag(name = "IAM Users", description = "AWS IAM-style sub-user management (Root user only)")
public class IamUserController {

    private final IamUserService iamUserService;
    private final SecurityUtils securityUtils;

    public IamUserController(IamUserService iamUserService, SecurityUtils securityUtils) {
        this.iamUserService = iamUserService;
        this.securityUtils = securityUtils;
    }

    private SecurityPrincipal getRootPrincipal() {
        SecurityPrincipal principal = securityUtils.getCurrentPrincipal();
        if (!principal.isRoot()) {
            throw new AccessDeniedException("Only the root account owner can manage IAM sub-users");
        }
        return principal;
    }

    @GetMapping
    @Operation(summary = "List IAM users", description = "Returns all IAM sub-users created under the root account")
    public ResponseEntity<List<IamUserResponse>> listIamUsers() {
        SecurityPrincipal root = getRootPrincipal();
        return ResponseEntity.ok(iamUserService.getIamUsers(root.rootUserId()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get IAM user", description = "Returns details of a specific IAM sub-user")
    public ResponseEntity<IamUserResponse> getIamUser(@PathVariable UUID id) {
        SecurityPrincipal root = getRootPrincipal();
        return ResponseEntity.ok(iamUserService.getIamUser(id, root.rootUserId()));
    }

    @PostMapping
    @Operation(summary = "Create IAM user", description = "Creates a new IAM sub-user with defined permissions")
    public ResponseEntity<IamUserResponse> createIamUser(@Valid @RequestBody CreateIamUserRequest request) {
        SecurityPrincipal root = getRootPrincipal();
        IamUserResponse created = iamUserService.createIamUser(root.rootUserId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update IAM user", description = "Updates an IAM sub-user's permissions, role, or credentials")
    public ResponseEntity<IamUserResponse> updateIamUser(
            @PathVariable UUID id,
            @RequestBody UpdateIamUserRequest request) {
        SecurityPrincipal root = getRootPrincipal();
        IamUserResponse updated = iamUserService.updateIamUser(id, root.rootUserId(), request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete IAM user", description = "Permanently deletes an IAM sub-user")
    public ResponseEntity<Void> deleteIamUser(@PathVariable UUID id) {
        SecurityPrincipal root = getRootPrincipal();
        iamUserService.deleteIamUser(id, root.rootUserId());
        return ResponseEntity.noContent().build();
    }
}
