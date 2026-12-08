-- ============================================================
-- V9: Workspace name, Auth audit logs, User notification preferences
-- ============================================================

-- 1. Add workspace_name to users
ALTER TABLE users ADD COLUMN IF NOT EXISTS workspace_name VARCHAR(255);
UPDATE users 
SET workspace_name = COALESCE(name, 'My') || '''s Workspace' 
WHERE workspace_name IS NULL;

-- 2. Create auth_audit_logs table
CREATE TABLE IF NOT EXISTS auth_audit_logs (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    actor_id         UUID,
    actor_type       VARCHAR(20) NOT NULL DEFAULT 'ROOT',
    event_type       VARCHAR(20) NOT NULL,
    location         VARCHAR(100),
    ip_address       VARCHAR(45),
    user_agent       VARCHAR(500),
    session_duration VARCHAR(50),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auth_audit_logs_user_id ON auth_audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_auth_audit_logs_created_at ON auth_audit_logs (created_at);

-- 3. Create user_notification_preferences table
CREATE TABLE IF NOT EXISTS user_notification_preferences (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id            UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    email_enabled      BOOLEAN NOT NULL DEFAULT TRUE,
    notify_on_down     BOOLEAN NOT NULL DEFAULT TRUE,
    notify_on_recovery BOOLEAN NOT NULL DEFAULT TRUE,
    notify_on_slow     BOOLEAN NOT NULL DEFAULT TRUE,
    slow_threshold_ms  INTEGER NOT NULL DEFAULT 2000,
    repeat_reminder    VARCHAR(20) NOT NULL DEFAULT '1h',
    muted_project_ids  TEXT DEFAULT '',
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_notif_prefs_user_id ON user_notification_preferences (user_id);
