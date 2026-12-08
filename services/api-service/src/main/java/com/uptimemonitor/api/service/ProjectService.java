package com.uptimemonitor.api.service;

import com.uptimemonitor.api.dto.ProjectRequest;
import com.uptimemonitor.api.dto.ProjectResponse;
import com.uptimemonitor.api.exception.BadRequestException;
import com.uptimemonitor.api.exception.ResourceNotFoundException;
import com.uptimemonitor.common.entity.Project;
import com.uptimemonitor.common.repository.MonitorRepository;
import com.uptimemonitor.common.repository.ProjectRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class ProjectService {

    private static final Logger log = LoggerFactory.getLogger(ProjectService.class);

    private final ProjectRepository projectRepository;
    private final MonitorRepository monitorRepository;

    public ProjectService(ProjectRepository projectRepository, MonitorRepository monitorRepository) {
        this.projectRepository = projectRepository;
        this.monitorRepository = monitorRepository;
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getProjectsForPrincipal(com.uptimemonitor.api.auth.SecurityPrincipal principal) {
        if (principal.isRoot()) {
            List<Project> projects = projectRepository.findByUserIdOrderByCreatedAtAsc(principal.rootUserId());
            return projects.stream()
                    .map(p -> ProjectResponse.from(p, monitorRepository.countByProjectId(p.getId())))
                    .toList();
        } else {
            // IAM user: only return projects explicitly assigned to him, excluding any default project
            java.util.Set<UUID> assigned = principal.assignedProjectIds();
            if (assigned == null || assigned.isEmpty()) {
                return java.util.Collections.emptyList();
            }
            List<Project> projects = projectRepository.findByUserIdOrderByCreatedAtAsc(principal.rootUserId());
            return projects.stream()
                    .filter(p -> assigned.contains(p.getId()))
                    .filter(p -> !"Default Project".equalsIgnoreCase(p.getName()))
                    .map(p -> ProjectResponse.from(p, monitorRepository.countByProjectId(p.getId())))
                    .toList();
        }
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getProjectsByUser(UUID rootUserId) {
        List<Project> projects = projectRepository.findByUserIdOrderByCreatedAtAsc(rootUserId);
        return projects.stream()
                .map(p -> ProjectResponse.from(p, monitorRepository.countByProjectId(p.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public Project getProjectEntity(UUID projectId, UUID rootUserId) {
        return projectRepository.findByIdAndUserId(projectId, rootUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Project", projectId));
    }

    @Transactional(readOnly = true)
    public ProjectResponse getProject(UUID projectId, com.uptimemonitor.api.auth.SecurityPrincipal principal) {
        if (!principal.canAccessProject(projectId)) {
            throw new org.springframework.security.access.AccessDeniedException("You do not have access to this project.");
        }
        Project project = getProjectEntity(projectId, principal.rootUserId());
        int monitorCount = monitorRepository.countByProjectId(project.getId());
        return ProjectResponse.from(project, monitorCount);
    }

    @Transactional
    public ProjectResponse createProject(com.uptimemonitor.api.auth.SecurityPrincipal principal, ProjectRequest request) {
        UUID rootUserId = principal.rootUserId();
        String trimmedName = request.name().trim();
        if (projectRepository.existsByUserIdAndName(rootUserId, trimmedName)) {
            throw new BadRequestException("A project with name '" + trimmedName + "' already exists");
        }

        Project project = Project.builder()
                .userId(rootUserId)
                .name(trimmedName)
                .description(request.description())
                .build();

        Project saved = projectRepository.save(project);
        log.info("Created project: id={}, name={}, userId={}", saved.getId(), saved.getName(), rootUserId);

        // When root user creates a new project:
        // Automatically delete the "Default Project" and migrate any of its monitors to this new project
        projectRepository.findByUserIdOrderByCreatedAtAsc(rootUserId).stream()
                .filter(p -> "Default Project".equalsIgnoreCase(p.getName()) && !p.getId().equals(saved.getId()))
                .findFirst()
                .ifPresent(defaultProject -> {
                    List<com.uptimemonitor.common.entity.Monitor> defaultMonitors = monitorRepository.findByProjectId(defaultProject.getId());
                    for (com.uptimemonitor.common.entity.Monitor m : defaultMonitors) {
                        m.setProjectId(saved.getId());
                        monitorRepository.save(m);
                    }
                    projectRepository.delete(defaultProject);
                    log.info("Automatically migrated {} monitors from Default Project to new project '{}' and deleted Default Project",
                            defaultMonitors.size(), saved.getName());
                });

        int monitorCount = monitorRepository.countByProjectId(saved.getId());
        return ProjectResponse.from(saved, monitorCount);
    }

    @Transactional
    public ProjectResponse updateProject(UUID projectId, com.uptimemonitor.api.auth.SecurityPrincipal principal, ProjectRequest request) {
        if (!principal.canAccessProject(projectId)) {
            throw new org.springframework.security.access.AccessDeniedException("You do not have access to this project.");
        }
        UUID rootUserId = principal.rootUserId();
        Project project = getProjectEntity(projectId, rootUserId);
        String trimmedName = request.name().trim();

        if (!project.getName().equalsIgnoreCase(trimmedName) &&
                projectRepository.existsByUserIdAndName(rootUserId, trimmedName)) {
            throw new BadRequestException("A project with name '" + trimmedName + "' already exists");
        }

        project.setName(trimmedName);
        if (request.description() != null) {
            project.setDescription(request.description());
        }

        Project saved = projectRepository.save(project);
        int monitorCount = monitorRepository.countByProjectId(saved.getId());
        log.info("Updated project: id={}, name={}", saved.getId(), saved.getName());
        return ProjectResponse.from(saved, monitorCount);
    }

    @Transactional
    public void deleteProject(UUID projectId, UUID rootUserId) {
        Project project = getProjectEntity(projectId, rootUserId);
        long count = projectRepository.countByUserId(rootUserId);
        if (count <= 1) {
            throw new BadRequestException("Cannot delete the last project. Every account must have at least one project.");
        }

        projectRepository.delete(project);
        log.info("Deleted project: id={}, userId={}", projectId, rootUserId);
    }

    @Transactional
    public Project getOrCreateDefaultProject(UUID rootUserId) {
        return projectRepository.findFirstByUserIdOrderByCreatedAtAsc(rootUserId)
                .orElseGet(() -> {
                    Project p = Project.builder()
                            .userId(rootUserId)
                            .name("Default Project")
                            .description("Default project workspace")
                            .build();
                    return projectRepository.save(p);
                });
    }
}
