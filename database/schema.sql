-- ============================================================
-- Engineering Audit & CAPA Management System - Database Schema
-- PostgreSQL 15+
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'auditor', 'manager', 'employee');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE audit_status AS ENUM ('draft', 'in_progress', 'completed', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE finding_severity AS ENUM ('critical', 'major', 'minor', 'observation');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE finding_source AS ENUM ('ai_suggested', 'manual');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE finding_status AS ENUM ('open', 'capa_created', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE capa_severity AS ENUM ('critical', 'major', 'minor', 'observation');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE capa_status AS ENUM ('open', 'pending_review', 'resubmit_required', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE checklist_response AS ENUM ('yes', 'no', 'n/a', 'partial');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================
-- TABLE: departments
-- ============================================================
CREATE TABLE IF NOT EXISTS departments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  manager_id  UUID,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: users
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                   VARCHAR(100) NOT NULL,
  email                  VARCHAR(150) UNIQUE NOT NULL,
  password_hash          TEXT NOT NULL,
  role                   user_role NOT NULL,
  department_id          UUID REFERENCES departments(id),
  is_active              BOOLEAN DEFAULT TRUE,
  force_password_change  BOOLEAN DEFAULT FALSE,
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW()
);

-- Now add FK from departments to users (manager_id)
ALTER TABLE departments
  DROP CONSTRAINT IF EXISTS fk_dept_manager;
ALTER TABLE departments
  ADD CONSTRAINT fk_dept_manager FOREIGN KEY (manager_id) REFERENCES users(id);

-- ============================================================
-- TABLE: audit_templates
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_templates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(150) NOT NULL,
  audit_type      VARCHAR(100) NOT NULL,
  checklist_items JSONB NOT NULL DEFAULT '[]',
  created_by      UUID REFERENCES users(id),
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: audits
-- ============================================================
CREATE TABLE IF NOT EXISTS audits (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title         VARCHAR(200) NOT NULL,
  department_id UUID NOT NULL REFERENCES departments(id),
  template_id   UUID REFERENCES audit_templates(id),
  auditor_id    UUID NOT NULL REFERENCES users(id),
  audit_date    DATE NOT NULL,
  status        audit_status DEFAULT 'draft',
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: audit_documents
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_documents (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id         UUID NOT NULL REFERENCES audits(id) ON DELETE CASCADE,
  file_name        VARCHAR(255) NOT NULL,
  file_path        TEXT NOT NULL,
  file_type        VARCHAR(50) NOT NULL,
  file_size_bytes  BIGINT,
  text_content     TEXT,
  gemini_analyzed  BOOLEAN DEFAULT FALSE,
  uploaded_by      UUID REFERENCES users(id),
  uploaded_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: findings
-- ============================================================
CREATE TABLE IF NOT EXISTS findings (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id         UUID NOT NULL REFERENCES audits(id),
  title            VARCHAR(300) NOT NULL,
  description      TEXT NOT NULL,
  severity         finding_severity NOT NULL,
  source           finding_source NOT NULL,
  ai_raw_output    TEXT,
  status           finding_status DEFAULT 'open',
  is_recurring     BOOLEAN DEFAULT FALSE,
  confirmed_by     UUID REFERENCES users(id),
  confirmed_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: capas
-- ============================================================
CREATE TABLE IF NOT EXISTS capas (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finding_id         UUID REFERENCES findings(id),
  title              VARCHAR(300) NOT NULL,
  description        TEXT NOT NULL,
  required_action    TEXT NOT NULL,
  severity           capa_severity NOT NULL,
  status             capa_status DEFAULT 'open',
  created_by         UUID REFERENCES users(id),
  assigned_to        UUID REFERENCES users(id),
  due_date           DATE NOT NULL,
  is_overdue         BOOLEAN DEFAULT FALSE,
  completed_at       TIMESTAMPTZ,
  closed_at          TIMESTAMPTZ,
  rejection_comment  TEXT,
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: capa_evidence
-- ============================================================
CREATE TABLE IF NOT EXISTS capa_evidence (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  capa_id      UUID NOT NULL REFERENCES capas(id) ON DELETE CASCADE,
  file_name    VARCHAR(255) NOT NULL,
  file_path    TEXT NOT NULL,
  file_type    VARCHAR(50) NOT NULL,
  description  TEXT,
  uploaded_by  UUID REFERENCES users(id),
  uploaded_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id),
  type          VARCHAR(100) NOT NULL,
  title         VARCHAR(200) NOT NULL,
  message       TEXT NOT NULL,
  is_read       BOOLEAN DEFAULT FALSE,
  related_id    UUID,
  related_type  VARCHAR(50),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: audit_checklist_responses
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_checklist_responses (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id          UUID NOT NULL REFERENCES audits(id),
  checklist_item_id INTEGER NOT NULL,
  response          checklist_response NOT NULL,
  comment           TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TRIGGERS: auto-update updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_audits_updated_at ON audits;
CREATE TRIGGER trg_audits_updated_at
  BEFORE UPDATE ON audits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_capas_updated_at ON capas;
CREATE TRIGGER trg_capas_updated_at
  BEFORE UPDATE ON capas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_department ON users(department_id);
CREATE INDEX IF NOT EXISTS idx_audits_department ON audits(department_id);
CREATE INDEX IF NOT EXISTS idx_audits_auditor ON audits(auditor_id);
CREATE INDEX IF NOT EXISTS idx_audits_status ON audits(status);
CREATE INDEX IF NOT EXISTS idx_findings_audit ON findings(audit_id);
CREATE INDEX IF NOT EXISTS idx_findings_status ON findings(status);
CREATE INDEX IF NOT EXISTS idx_findings_severity ON findings(severity);
CREATE INDEX IF NOT EXISTS idx_capas_assigned ON capas(assigned_to);
CREATE INDEX IF NOT EXISTS idx_capas_status ON capas(status);
CREATE INDEX IF NOT EXISTS idx_capas_due_date ON capas(due_date);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
