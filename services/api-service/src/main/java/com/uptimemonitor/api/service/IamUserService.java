package com.uptimemonitor.api.service;

import com.uptimemonitor.api.dto.CreateIamUserRequest;
import com.uptimemonitor.api.dto.IamUserResponse;
import com.uptimemonitor.api.dto.UpdateIamUserRequest;
import com.uptimemonitor.api.exception.BadRequestException;
import com.uptimemonitor.api.exception.ResourceNotFoundException;
import com.uptimemonitor.common.entity.IamUser;
import com.uptimemonitor.common.repository.IamUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class IamUserService {

    private static final Logger log = LoggerFactory.getLogger(IamUserService.class);

    private final IamUserRepository iamUserRepository;
    private final com.uptimemonitor.common.repository.ProjectRepository projectRepository;
    private final PasswordEncoder passwordEncoder;

    public IamUserService(IamUserRepository iamUserRepository,
                          com.uptimemonitor.common.repository.ProjectRepository projectRepository,
                          PasswordEncoder passwordEncoder) {
        this.iamUserRepository = iamUserRepository;
        this.projectRepository = projectRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<IamUserResponse> getIamUsers(UUID rootUserId) {
        return iamUserRepository.findByRootUserIdOrderByCreatedAtDesc(rootUserId).stream()
                .map(IamUserResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public IamUserResponse getIamUser(UUID id, UUID rootUserId) {
        IamUser iamUser = iamUserRepository.findByIdAndRootUserId(id, rootUserId)
                .orElseThrow(() -> new ResourceNotFoundException("IAM User", id));
        return IamUserResponse.from(iamUser);
    }

    @Transactional
    public IamUserResponse createIamUser(UUID rootUserId, CreateIamUserRequest request) {
        String username = request.username().trim().toLowerCase();
        if (iamUserRepository.existsByRootUserIdAndUsername(rootUserId, username)) {
            throw new BadRequestException("IAM user with username '" + username + "' already exists under your account");
        }

        String role = request.role() != null && !request.role().isBlank() ? request.role().trim().toUpperCase() : "CUSTOM";
        String permissions = request.permissions() != null && !request.permissions().isBlank()
                ? request.permissions().trim().toUpperCase()
                : "READ";

        List<UUID> validProjectIds = new java.util.ArrayList<>();
        if (request.assignedProjectIds() != null) {
            for (UUID pid : request.assignedProjectIds()) {
                projectRepository.findByIdAndUserId(pid, rootUserId).ifPresent(p -> {
                    if (!"Default Project".equalsIgnoreCase(p.getName())) {
                        validProjectIds.add(pid);
                    }
                });
            }
        }

        IamUser iamUser = IamUser.builder()
                .rootUserId(rootUserId)
                .username(username)
                .name(request.name() != null ? request.name().trim() : username)
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(role)
                .permissions(permissions)
                .status("ACTIVE")
                .build();
        iamUser.setAssignedProjectIdSet(validProjectIds);

        IamUser saved = iamUserRepository.save(iamUser);
        log.info("Created IAM user: id={}, username={}, rootUserId={}, assignedProjects={}",
                saved.getId(), saved.getUsername(), rootUserId, validProjectIds.size());
        return IamUserResponse.from(saved);
    }

    @Transactional
    public IamUserResponse updateIamUser(UUID id, UUID rootUserId, UpdateIamUserRequest request) {
        IamUser iamUser = iamUserRepository.findByIdAndRootUserId(id, rootUserId)
                .orElseThrow(() -> new ResourceNotFoundException("IAM User", id));

        if (request.name() != null && !request.name().isBlank()) {
            iamUser.setName(request.name().trim());
        }
        if (request.role() != null && !request.role().isBlank()) {
            iamUser.setRole(request.role().trim().toUpperCase());
        }
        if (request.permissions() != null && !request.permissions().isBlank()) {
            iamUser.setPermissions(request.permissions().trim().toUpperCase());
        }
        if (request.status() != null && !request.status().isBlank()) {
            iamUser.setStatus(request.status().trim().toUpperCase());
        }
        if (request.password() != null && !request.password().isBlank()) {
            iamUser.setPasswordHash(passwordEncoder.encode(request.password()));
        }
        if (request.assignedProjectIds() != null) {
            List<UUID> validProjectIds = new java.util.ArrayList<>();
            for (UUID pid : request.assignedProjectIds()) {
                projectRepository.findByIdAndUserId(pid, rootUserId).ifPresent(p -> {
                    if (!"Default Project".equalsIgnoreCase(p.getName())) {
                        validProjectIds.add(pid);
                    }
                });
            }
            iamUser.setAssignedProjectIdSet(validProjectIds);
        }

        IamUser saved = iamUserRepository.save(iamUser);
        log.info("Updated IAM user: id={}, username={}", saved.getId(), saved.getUsername());
        return IamUserResponse.from(saved);
    }

    @Transactional
    public void deleteIamUser(UUID id, UUID rootUserId) {
        IamUser iamUser = iamUserRepository.findByIdAndRootUserId(id, rootUserId)
                .orElseThrow(() -> new ResourceNotFoundException("IAM User", id));
        iamUserRepository.delete(iamUser);
        log.info("Deleted IAM user: id={}, rootUserId={}", id, rootUserId);
    }
}
