package com.uptimemonitor.common.repository;

import com.uptimemonitor.common.entity.NotificationEvent;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface NotificationEventRepository extends JpaRepository<NotificationEvent, UUID> {

    Page<NotificationEvent> findByMonitorIdIn(Collection<UUID> monitorIds, Pageable pageable);

    @Query("""
            SELECT e FROM NotificationEvent e
            WHERE e.monitorId IN :monitorIds
              AND (:type IS NULL OR :type = 'ALL' OR UPPER(e.type) = UPPER(:type))
              AND (:status IS NULL OR :status = 'ALL' OR UPPER(e.status) = UPPER(:status))
            ORDER BY e.createdAt DESC
            """)
    Page<NotificationEvent> findFilteredEvents(
            @Param("monitorIds") Collection<UUID> monitorIds,
            @Param("type") String type,
            @Param("status") String status,
            Pageable pageable);

    List<NotificationEvent> findTop10ByMonitorIdInOrderByCreatedAtDesc(Collection<UUID> monitorIds);
}
