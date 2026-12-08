package com.uptimemonitor.common.repository;

import com.uptimemonitor.common.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProjectRepository extends JpaRepository<Project, UUID> {

    List<Project> findByUserIdOrderByCreatedAtAsc(UUID userId);

    Optional<Project> findByIdAndUserId(UUID id, UUID userId);

    Optional<Project> findFirstByUserIdOrderByCreatedAtAsc(UUID userId);

    boolean existsByUserIdAndName(UUID userId, String name);

    long countByUserId(UUID userId);
}
