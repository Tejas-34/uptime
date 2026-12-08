package com.uptimemonitor.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateWorkspaceRequest(
        @NotBlank(message = "Workspace name cannot be blank")
        @Size(max = 255, message = "Workspace name cannot exceed 255 characters")
        String workspaceName
) {}
