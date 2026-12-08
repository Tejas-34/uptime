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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class IamAuthServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private IamUserRepository iamUserRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private SecurityContextRepository securityContextRepository;

    @Mock private HttpServletRequest request;
    @Mock private HttpServletResponse response;

    @InjectMocks private IamAuthService iamAuthService;

    @Test
    void shouldAuthenticateValidIamUser() {
        UUID rootId = UUID.randomUUID();
        User rootUser = User.builder()
                .id(rootId)
                .email("admin@company.com")
                .accountId("123456789012")
                .name("Root Admin")
                .build();

        IamUser iamUser = IamUser.builder()
                .id(UUID.randomUUID())
                .rootUserId(rootId)
                .username("devops")
                .passwordHash("hashed-pw")
                .name("DevOps Engineer")
                .role("OPERATOR")
                .permissions("READ,UPDATE")
                .status("ACTIVE")
                .build();

        when(userRepository.findByAccountId("123456789012")).thenReturn(Optional.of(rootUser));
        when(iamUserRepository.findByRootUserIdAndUsername(rootId, "devops")).thenReturn(Optional.of(iamUser));
        when(passwordEncoder.matches("secret123", "hashed-pw")).thenReturn(true);

        UserResponse authResult = iamAuthService.authenticateIamUser(
                new IamLoginRequest("123456789012", "devops", "secret123"), request, response);

        assertNotNull(authResult);
        assertFalse(authResult.isRoot());
        assertEquals("devops", authResult.iamUsername());
        assertEquals("123456789012", authResult.accountId());
        assertTrue(authResult.permissions().contains("READ"));
        assertTrue(authResult.permissions().contains("UPDATE"));
        assertFalse(authResult.permissions().contains("DELETE"));
    }

    @Test
    void shouldRejectWhenWrongPassword() {
        UUID rootId = UUID.randomUUID();
        User rootUser = User.builder().id(rootId).accountId("123456789012").build();
        IamUser iamUser = IamUser.builder().rootUserId(rootId).username("devops").passwordHash("hash").status("ACTIVE").build();

        when(userRepository.findByAccountId("123456789012")).thenReturn(Optional.of(rootUser));
        when(iamUserRepository.findByRootUserIdAndUsername(rootId, "devops")).thenReturn(Optional.of(iamUser));
        when(passwordEncoder.matches("wrong-pw", "hash")).thenReturn(false);

        assertThrows(BadCredentialsException.class, () ->
                iamAuthService.authenticateIamUser(new IamLoginRequest("123456789012", "devops", "wrong-pw"), request, response)
        );
    }

    @Test
    void shouldRejectWhenUserDisabled() {
        UUID rootId = UUID.randomUUID();
        User rootUser = User.builder().id(rootId).accountId("123456789012").build();
        IamUser iamUser = IamUser.builder().rootUserId(rootId).username("devops").passwordHash("hash").status("DISABLED").build();

        when(userRepository.findByAccountId("123456789012")).thenReturn(Optional.of(rootUser));
        when(iamUserRepository.findByRootUserIdAndUsername(rootId, "devops")).thenReturn(Optional.of(iamUser));

        assertThrows(BadRequestException.class, () ->
                iamAuthService.authenticateIamUser(new IamLoginRequest("123456789012", "devops", "pass"), request, response)
        );
    }
}
