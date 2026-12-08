package com.uptimemonitor.api.dto;

public record WorkspaceResponse(
        String accountId,
        String workspaceName,
        String rootEmail,
        String signInUrl
) {}
