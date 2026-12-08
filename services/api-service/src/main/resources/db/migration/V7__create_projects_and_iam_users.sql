-- ============================================================
-- V7: Projects & AWS IAM-style Sub-users
-- 1. Add account_id to users (12-digit AWS-style account number)
-- 2. Create projects table
-- 3. Associate existing monitors with Default Project
-- 4. Create iam_users table with permissions
-- ============================================================

-- 1. Add account_id to users
ALTER TABLE users ADD COLUMN account_id VARCHAR(12);

-- Populate 12-digit account_id for existing users
UPDATE users
SET account_id = LPAD(FLOOR(RANDOM() * 900000000000 + 100000000000)::TEXT, 12, '0')
WHERE account_id IS NULL;

ALTER TABLE users ALTER COLUMN account_id SET NOT NULL;
ALTER TABLE users ADD CONSTRAINT uq_users_account_id UNIQUE (account_id);
CREATE INDEX idx_users_account_id ON users (account_id);

-- 2. Create projects table
CREATE TABLE projects (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name        VARCHAR(255) NOT NULL,
    description TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_project_user_name UNIQUE (user_id, name)
);

CREATE INDEX idx_projects_user_id ON projects (user_id);

-- 3. Create default project for every existing user and link existing monitors
INSERT INTO projects (id, user_id, name, description)
SELECT gen_random_uuid(), id, 'Default Project', 'Default workspace for monitored endpoints'
FROM users
ON CONFLICT DO NOTHING;

-- Add project_id column to monitors
ALTER TABLE monitors ADD COLUMN project_id UUID REFERENCES projects(id) ON DELETE CASCADE;

-- Populate project_id from owner's default project
UPDATE monitors m
SET project_id = p.id
FROM projects p
WHERE m.user_id = p.user_id
  AND p.name = 'Default Project'
  AND m.project_id IS NULL;

-- If any monitor exists without project_id, ensure it points to a project for that user
UPDATE monitors m
SET project_id = (SELECT p.id FROM projects p WHERE p.user_id = m.user_id LIMIT 1)
WHERE m.project_id IS NULL;

ALTER TABLE monitors ALTER COLUMN project_id SET NOT NULL;
CREATE INDEX idx_monitors_project_id ON monitors (project_id);

-- 4. Create iam_users table
CREATE TABLE iam_users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    root_user_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    username      VARCHAR(64) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name          VARCHAR(255),
    role          VARCHAR(50) NOT NULL DEFAULT 'CUSTOM',
    permissions   VARCHAR(255) NOT NULL DEFAULT 'READ',
    status        VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_iam_user_root_username UNIQUE (root_user_id, username)
);

CREATE INDEX idx_iam_users_root_user ON iam_users (root_user_id);
CREATE INDEX idx_iam_users_lookup ON iam_users (root_user_id, username);
