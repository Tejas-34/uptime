package com.uptimemonitor.api.dto;

import jakarta.validation.constraints.NotBlank;

public record IamLoginRequest(
        @NotBlank(message = "Account identifier (Account ID or Root Email) is required")
        String accountIdentifier,

        @NotBlank(message = "IAM username is required")
        String username,

        @NotBlank(message = "Password is required")
        String password
) {}
