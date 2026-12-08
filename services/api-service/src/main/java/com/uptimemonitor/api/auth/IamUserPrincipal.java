package com.uptimemonitor.api.auth;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.Collections;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

public class IamUserPrincipal implements UserDetails {

    private final UUID iamUserId;
    private final UUID rootUserId;
    private final String username;
    private final String passwordHash;
    private final String name;
    private final String role;
    private final Set<String> permissions;
    private final Set<UUID> assignedProjectIds;
    private final boolean active;

    public IamUserPrincipal(UUID iamUserId, UUID rootUserId, String username, String passwordHash,
                            String name, String role, Set<String> permissions, Set<UUID> assignedProjectIds, boolean active) {
        this.iamUserId = iamUserId;
        this.rootUserId = rootUserId;
        this.username = username;
        this.passwordHash = passwordHash;
        this.name = name;
        this.role = role;
        this.permissions = permissions;
        this.assignedProjectIds = assignedProjectIds != null ? assignedProjectIds : Collections.emptySet();
        this.active = active;
    }

    public UUID getIamUserId() {
        return iamUserId;
    }

    public UUID getRootUserId() {
        return rootUserId;
    }

    public String getName() {
        return name;
    }

    public String getRole() {
        return role;
    }

    public Set<String> getPermissions() {
        return permissions;
    }

    public Set<UUID> getAssignedProjectIds() {
        return assignedProjectIds;
    }

    public boolean hasPermission(String permission) {
        if (permission == null) return false;
        return permissions.contains(permission.toUpperCase());
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return permissions.stream()
                .map(p -> new SimpleGrantedAuthority("PERMISSION_" + p))
                .collect(Collectors.toSet());
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return username;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return active;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return active;
    }
}
