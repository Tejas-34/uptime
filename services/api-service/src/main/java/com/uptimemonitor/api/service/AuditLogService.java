package com.uptimemonitor.api.service;

import com.uptimemonitor.api.dto.AuthAuditLogResponse;
import com.uptimemonitor.common.entity.AuthAuditLog;
import com.uptimemonitor.common.entity.IamUser;
import com.uptimemonitor.common.entity.User;
import com.uptimemonitor.common.repository.AuthAuditLogRepository;
import com.uptimemonitor.common.repository.IamUserRepository;
import com.uptimemonitor.common.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuditLogService {

    private final AuthAuditLogRepository authAuditLogRepository;
    private final UserRepository userRepository;
    private final IamUserRepository iamUserRepository;

    public AuditLogService(
            AuthAuditLogRepository authAuditLogRepository,
            UserRepository userRepository,
            IamUserRepository iamUserRepository) {
        this.authAuditLogRepository = authAuditLogRepository;
        this.userRepository = userRepository;
        this.iamUserRepository = iamUserRepository;
    }

    @Transactional(readOnly = true)
    public Page<AuthAuditLogResponse> listAuditLogs(UUID rootUserId, String eventType, Pageable pageable) {
        Page<AuthAuditLog> logPage;
        if (eventType == null || eventType.isBlank() || eventType.equalsIgnoreCase("ALL")) {
            logPage = authAuditLogRepository.findByUserIdOrderByCreatedAtDesc(rootUserId, pageable);
        } else {
            logPage = authAuditLogRepository.findByUserIdAndEventTypeOrderByCreatedAtDesc(
                    rootUserId, eventType.toUpperCase(), pageable);
        }

        Optional<User> rootUserOpt = userRepository.findById(rootUserId);
        String rootName = rootUserOpt.map(u -> (u.getName() != null && !u.getName().isBlank()) ? u.getName() : u.getEmail()).orElse("Root Owner");

        List<AuthAuditLogResponse> dtoList = logPage.getContent().stream().map(log -> {
            String actorName = rootName;
            if ("IAM".equalsIgnoreCase(log.getActorType()) && log.getActorId() != null) {
                Optional<IamUser> iamUserOpt = iamUserRepository.findById(log.getActorId());
                actorName = iamUserOpt.map(u -> (u.getName() != null && !u.getName().isBlank()) ? u.getName() : u.getUsername()).orElse("IAM User");
            }

            return new AuthAuditLogResponse(
                    log.getId(),
                    log.getActorType(),
                    actorName,
                    log.getEventType(),
                    log.getLocation() != null ? log.getLocation() : "Pune, IN",
                    log.getIpAddress() != null ? log.getIpAddress() : "127.0.0.1",
                    log.getSessionDuration(),
                    log.getCreatedAt()
            );
        }).toList();

        return new PageImpl<>(dtoList, pageable, logPage.getTotalElements());
    }

    @Transactional
    public void recordLog(
            UUID rootUserId,
            UUID actorId,
            String actorType,
            String eventType,
            String location,
            String ipAddress,
            String userAgent,
            String sessionDuration) {

        AuthAuditLog log = AuthAuditLog.builder()
                .userId(rootUserId)
                .actorId(actorId)
                .actorType(actorType != null ? actorType : "ROOT")
                .eventType(eventType)
                .location(location != null ? location : "Pune, IN")
                .ipAddress(ipAddress != null ? ipAddress : "127.0.0.1")
                .userAgent(userAgent)
                .sessionDuration(sessionDuration)
                .createdAt(Instant.now())
                .build();

        authAuditLogRepository.save(log);
    }
}
