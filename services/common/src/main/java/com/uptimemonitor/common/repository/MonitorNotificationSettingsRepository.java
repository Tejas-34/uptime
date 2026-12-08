package com.uptimemonitor.common.repository;

import com.uptimemonitor.common.entity.MonitorNotificationSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface MonitorNotificationSettingsRepository extends JpaRepository<MonitorNotificationSettings, UUID> {

    Optional<MonitorNotificationSettings> findByMonitorId(UUID monitorId);

    void deleteByMonitorId(UUID monitorId);
}
