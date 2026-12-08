package com.uptimemonitor.common.repository;

import com.uptimemonitor.common.entity.AuthAuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface AuthAuditLogRepository extends JpaRepository<AuthAuditLog, UUID> {

    Page<AuthAuditLog> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable pageable);

    Page<AuthAuditLog> findByUserIdAndEventTypeOrderByCreatedAtDesc(UUID userId, String eventType, Pageable pageable);
}
