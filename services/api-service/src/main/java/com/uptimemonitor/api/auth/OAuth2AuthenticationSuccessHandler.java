package com.uptimemonitor.api.auth;

import com.uptimemonitor.api.service.AuditLogService;
import com.uptimemonitor.common.repository.UserRepository;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * After successful Google OAuth authentication, record audit log and redirect the user
 * back to the frontend dashboard.
 */
@Component
public class OAuth2AuthenticationSuccessHandler implements AuthenticationSuccessHandler {

    @Value("${app.frontend-url}")
    private String frontendUrl;

    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public OAuth2AuthenticationSuccessHandler(UserRepository userRepository, AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request,
                                        HttpServletResponse response,
                                        Authentication authentication)
            throws IOException, ServletException {

        if (authentication != null && authentication.getPrincipal() instanceof OidcUser oidcUser) {
            String subject = oidcUser.getSubject();
            userRepository.findByGoogleSubject(subject).ifPresent(user -> {
                try {
                    auditLogService.recordLog(
                            user.getId(),
                            user.getId(),
                            "ROOT",
                            "LOGIN",
                            "Pune, IN",
                            request.getRemoteAddr(),
                            request.getHeader("User-Agent"),
                            null
                    );
                } catch (Exception ignored) {}
            });
        }

        response.sendRedirect(frontendUrl + "/dashboard");
    }
}
