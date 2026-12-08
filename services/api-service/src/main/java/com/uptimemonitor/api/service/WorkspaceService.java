package com.uptimemonitor.api.service;

import com.uptimemonitor.api.dto.UpdateWorkspaceRequest;
import com.uptimemonitor.api.dto.WorkspaceResponse;
import com.uptimemonitor.common.entity.User;
import com.uptimemonitor.common.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class WorkspaceService {

    private final UserRepository userRepository;
    private final String appBaseUrl;

    public WorkspaceService(
            UserRepository userRepository,
            @Value("${app.frontend.url:http://localhost:3000}") String appBaseUrl) {
        this.userRepository = userRepository;
        this.appBaseUrl = appBaseUrl;
    }

    @Transactional(readOnly = true)
    public WorkspaceResponse getWorkspace(UUID rootUserId) {
        User user = userRepository.findById(rootUserId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + rootUserId));

        String workspaceName = user.getWorkspaceName();
        if (workspaceName == null || workspaceName.isBlank()) {
            workspaceName = (user.getName() != null && !user.getName().isBlank())
                    ? user.getName() + "'s Workspace"
                    : "Default Workspace";
        }

        String signInUrl = appBaseUrl + "/login";

        return new WorkspaceResponse(
                user.getAccountId(),
                workspaceName,
                user.getEmail(),
                signInUrl
        );
    }

    @Transactional
    public WorkspaceResponse updateWorkspace(UUID rootUserId, UpdateWorkspaceRequest request) {
        User user = userRepository.findById(rootUserId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + rootUserId));

        user.setWorkspaceName(request.workspaceName().trim());
        User saved = userRepository.save(user);

        String signInUrl = appBaseUrl + "/login";

        return new WorkspaceResponse(
                saved.getAccountId(),
                saved.getWorkspaceName(),
                saved.getEmail(),
                signInUrl
        );
    }
}
