-- ============================================================
-- V8: Add assigned_project_ids to iam_users
-- Stores comma-separated project UUIDs assigned to this IAM user
-- ============================================================
ALTER TABLE iam_users ADD COLUMN IF NOT EXISTS assigned_project_ids TEXT DEFAULT '';
