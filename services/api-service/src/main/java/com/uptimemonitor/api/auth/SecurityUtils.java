package com.uptimemonitor.api.auth;

import com.uptimemonitor.api.exception.ResourceNotFoundException;
import com.uptimemonitor.common.entity.User;
import com.uptimemonitor.common.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Component;

import java.util.Set;

@Component
public class SecurityUtils {

    private final UserRepository userRepository;

    public SecurityUtils(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public SecurityPrincipal getCurrentPrincipal() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return resolvePrincipal(auth);
    }

    public SecurityPrincipal resolvePrincipal(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new AccessDeniedException("Unauthenticated request");
        }

        Object principal = authentication.getPrincipal();

        if (principal instanceof IamUserPrincipal iamUser) {
            return new SecurityPrincipal(
                    iamUser.getRootUserId(),
                    iamUser.getIamUserId(),
                    iamUser.getName(),
                    iamUser.getUsername(),
                    false,
                    iamUser.getRole(),
                    iamUser.getPermissions(),
                    iamUser.getAssignedProjectIds()
            );
        }

        if (principal instanceof OidcUser oidcUser) {
            String googleSubject = oidcUser.getSubject();
            User rootUser = userRepository.findByGoogleSubject(googleSubject)
                    .orElseThrow(() -> new ResourceNotFoundException("Root user not found for subject: " + googleSubject));

            return new SecurityPrincipal(
                    rootUser.getId(),
                    rootUser.getId(),
                    rootUser.getName(),
                    rootUser.getEmail(),
                    true,
                    "ROOT",
                    Set.of("READ", "CREATE", "UPDATE", "DELETE", "ADMIN"),
                    java.util.Collections.emptySet()
            );
        }

        throw new AccessDeniedException("Unsupported authentication principal type: " + principal.getClass().getName());
    }
}
