package com.uptimemonitor.api.auth;

import com.uptimemonitor.api.dto.IamLoginRequest;
import com.uptimemonitor.api.dto.UserResponse;
import com.uptimemonitor.api.exception.BadRequestException;
import com.uptimemonitor.common.entity.IamUser;
import com.uptimemonitor.common.entity.User;
import com.uptimemonitor.common.repository.IamUserRepository;
import com.uptimemonitor.common.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class IamAuthService {

    private static final Logger log = LoggerFactory.getLogger(IamAuthService.class);

    private final UserRepository userRepository;
    private final IamUserRepository iamUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecurityContextRepository securityContextRepository;
    private final com.uptimemonitor.api.service.AuditLogService auditLogService;

    public IamAuthService(UserRepository userRepository,
                          IamUserRepository iamUserRepository,
                          PasswordEncoder passwordEncoder,
                          SecurityContextRepository securityContextRepository,
                          com.uptimemonitor.api.service.AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.iamUserRepository = iamUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.securityContextRepository = securityContextRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public UserResponse authenticateIamUser(IamLoginRequest request,
                                           HttpServletRequest httpRequest,
                                           HttpServletResponse httpResponse) {
        String identifier = request.accountIdentifier().trim();
        String username = request.username().trim();

        // 1. Locate root user either by 12-digit Account ID or by root Email
        Optional<User> rootUserOpt = userRepository.findByAccountId(identifier);
        if (rootUserOpt.isEmpty()) {
            rootUserOpt = userRepository.findByEmail(identifier);
        }

        if (rootUserOpt.isEmpty()) {
            log.warn("IAM login failed: Root account not found for identifier: {}", identifier);
            throw new BadCredentialsException("Invalid Account Identifier or Credentials");
        }

        User rootUser = rootUserOpt.get();

        // 2. Locate IAM user under this root account
        IamUser iamUser = iamUserRepository.findByRootUserIdAndUsername(rootUser.getId(), username)
                .orElseThrow(() -> {
                    log.warn("IAM login failed: User '{}' not found in account {}", username, rootUser.getAccountId());
                    return new BadCredentialsException("Invalid Account Identifier or Credentials");
                });

        // 3. Verify user status
        if (!"ACTIVE".equalsIgnoreCase(iamUser.getStatus())) {
            throw new BadRequestException("IAM user account is disabled. Contact your root administrator.");
        }

        // 4. Verify password
        if (!passwordEncoder.matches(request.password(), iamUser.getPasswordHash())) {
            log.warn("IAM login failed: Bad password for user '{}' in account {}", username, rootUser.getAccountId());
            throw new BadCredentialsException("Invalid Account Identifier or Credentials");
        }

        // 5. Build security principal
        IamUserPrincipal principal = new IamUserPrincipal(
                iamUser.getId(),
                rootUser.getId(),
                iamUser.getUsername(),
                iamUser.getPasswordHash(),
                iamUser.getName(),
                iamUser.getRole(),
                iamUser.getPermissionSet(),
                iamUser.getAssignedProjectIdSet(),
                true
        );

        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                principal,
                null,
                principal.getAuthorities()
        );

        // 6. Establish Spring Security Session
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        log.info("IAM User '{}' successfully authenticated for account {}", username, rootUser.getAccountId());

        try {
            auditLogService.recordLog(
                    rootUser.getId(),
                    iamUser.getId(),
                    "IAM",
                    "LOGIN",
                    "Pune, IN",
                    httpRequest.getRemoteAddr(),
                    httpRequest.getHeader("User-Agent"),
                    null
            );
        } catch (Exception e) {
            log.warn("Failed to record IAM login audit log: {}", e.getMessage());
        }

        return UserResponse.fromIam(iamUser, rootUser);
    }
}
