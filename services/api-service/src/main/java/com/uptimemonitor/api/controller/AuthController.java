package com.uptimemonitor.api.controller;

import com.uptimemonitor.api.auth.IamAuthService;
import com.uptimemonitor.api.auth.SecurityPrincipal;
import com.uptimemonitor.api.auth.SecurityUtils;
import com.uptimemonitor.api.dto.IamLoginRequest;
import com.uptimemonitor.api.dto.UserResponse;
import com.uptimemonitor.api.service.EmailService;
import com.uptimemonitor.api.service.UserService;
import com.uptimemonitor.common.entity.IamUser;
import com.uptimemonitor.common.entity.User;
import com.uptimemonitor.common.repository.IamUserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "Google OAuth 2.0 & AWS IAM-style authentication endpoints")
public class AuthController {

    private final UserService userService;
    private final EmailService emailService;
    private final IamAuthService iamAuthService;
    private final IamUserRepository iamUserRepository;
    private final SecurityUtils securityUtils;
    private final com.uptimemonitor.api.service.AuditLogService auditLogService;

    public AuthController(UserService userService,
                          EmailService emailService,
                          IamAuthService iamAuthService,
                          IamUserRepository iamUserRepository,
                          SecurityUtils securityUtils,
                          com.uptimemonitor.api.service.AuditLogService auditLogService) {
        this.userService = userService;
        this.emailService = emailService;
        this.iamAuthService = iamAuthService;
        this.iamUserRepository = iamUserRepository;
        this.securityUtils = securityUtils;
        this.auditLogService = auditLogService;
    }

    /**
     * Returns the currently authenticated user's profile.
     * Supports both Root Users (Google OAuth) and IAM Sub-users.
     */
    @GetMapping("/me")
    @Operation(summary = "Get current user", description = "Returns the authenticated user's profile from the session")
    public ResponseEntity<UserResponse> getCurrentUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).build();
        }

        SecurityPrincipal principal = securityUtils.resolvePrincipal(authentication);
        if (principal.isRoot()) {
            User rootUser = userService.findById(principal.rootUserId())
                    .orElseThrow(() -> new RuntimeException("Root user not found: " + principal.rootUserId()));
            return ResponseEntity.ok(UserResponse.fromRoot(rootUser));
        } else {
            User rootUser = userService.findById(principal.rootUserId())
                    .orElseThrow(() -> new RuntimeException("Root user not found: " + principal.rootUserId()));
            IamUser iamUser = iamUserRepository.findById(principal.actorId())
                    .orElseThrow(() -> new RuntimeException("IAM user not found: " + principal.actorId()));
            return ResponseEntity.ok(UserResponse.fromIam(iamUser, rootUser));
        }
    }

    /**
     * IAM Sub-user Login endpoint (AWS IAM Style).
     */
    @PostMapping("/iam/login")
    @Operation(summary = "IAM User login", description = "Authenticates an IAM sub-user using Account ID/Email, Username, and Password")
    public ResponseEntity<UserResponse> iamLogin(@Valid @RequestBody IamLoginRequest request,
                                                 HttpServletRequest httpRequest,
                                                 HttpServletResponse httpResponse) {
        UserResponse response = iamAuthService.authenticateIamUser(request, httpRequest, httpResponse);
        return ResponseEntity.ok(response);
    }

    /**
     * Sends a test verification email via Gmail SMTP to the authenticated user.
     */
    @PostMapping("/test-email")
    @Operation(summary = "Send test verification email", description = "Dispatches a test verification email to confirm Gmail SMTP connectivity")
    public ResponseEntity<Map<String, String>> sendTestEmail(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).build();
        }

        SecurityPrincipal principal = securityUtils.resolvePrincipal(authentication);
        User user = userService.findById(principal.rootUserId())
                .orElseThrow(() -> new RuntimeException("Root user not found: " + principal.rootUserId()));

        try {
            emailService.sendTestEmail(user);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Test email successfully sent to " + user.getEmail()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of(
                    "status", "error",
                    "message", "Failed to dispatch test email: " + e.getMessage()
            ));
        }
    }

    /**
     * Login endpoint — redirects to Google OAuth.
     * Spring Security handles the actual redirect via /oauth2/authorization/google.
     */
    @GetMapping("/login")
    @Operation(summary = "Initiate Google login", description = "Redirects to Google OAuth 2.0 authorization")
    public ResponseEntity<Void> login() {
        return ResponseEntity.status(302)
                .header("Location", "/oauth2/authorization/google")
                .build();
    }

    @PostMapping("/logout")
    @Operation(summary = "Logout user", description = "Records logout audit log and terminates user session")
    public ResponseEntity<Map<String, String>> logout(HttpServletRequest request, Authentication authentication) {
        if (authentication != null && authentication.isAuthenticated()) {
            try {
                SecurityPrincipal principal = securityUtils.resolvePrincipal(authentication);
                auditLogService.recordLog(
                        principal.rootUserId(),
                        principal.actorId(),
                        principal.isRoot() ? "ROOT" : "IAM",
                        "LOGOUT",
                        "Pune, IN",
                        request.getRemoteAddr(),
                        request.getHeader("User-Agent"),
                        "Session active"
                );
            } catch (Exception ignored) {}
        }
        if (request.getSession(false) != null) {
            request.getSession(false).invalidate();
        }
        return ResponseEntity.ok(Map.of("status", "SUCCESS", "message", "Logged out successfully"));
    }
}
