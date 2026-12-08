package com.uptimemonitor.common.repository;

import com.uptimemonitor.common.entity.IamUser;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IamUserRepository extends JpaRepository<IamUser, UUID> {

    List<IamUser> findByRootUserIdOrderByCreatedAtDesc(UUID rootUserId);

    Optional<IamUser> findByRootUserIdAndUsername(UUID rootUserId, String username);

    Optional<IamUser> findByIdAndRootUserId(UUID id, UUID rootUserId);

    boolean existsByRootUserIdAndUsername(UUID rootUserId, String username);

    long countByRootUserId(UUID rootUserId);
}
