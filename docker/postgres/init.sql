-- =============================================================================
-- DeployOS PostgreSQL 16 Schema Initialization
-- Mirrors src/server/store.ts and firebase-blueprint.json invariants
-- =============================================================================

CREATE TABLE IF NOT EXISTS whitelist_requests (
  id              VARCHAR(128) PRIMARY KEY,
  full_name       VARCHAR(120) NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 120),
  email           VARCHAR(180) NOT NULL CHECK (char_length(email) BETWEEN 5 AND 180),
  company         VARCHAR(140) NOT NULL CHECK (char_length(company) BETWEEN 2 AND 140),
  role            VARCHAR(60)  NOT NULL CHECK (role IN (
                    'Solo Builder',
                    'Indie Founder',
                    'Engineering Lead',
                    'Agency / Studio',
                    'Platform Engineer'
                  )),
  use_case        VARCHAR(80)  NOT NULL CHECK (use_case IN (
                    'Single VPS Production Apps',
                    'AI Agent Assisted Deployments',
                    'Client Apps & Managed Databases',
                    'Monitoring & Zero Downtime Rollouts'
                  )),
  server_setup    VARCHAR(80)  NOT NULL CHECK (server_setup IN (
                    'Linux VPS ($10 to $20/mo)',
                    'Dedicated Bare Metal Server',
                    'Multiple Client Servers',
                    'Evaluating Setup First'
                  )),
  ai_agents       JSONB        NOT NULL DEFAULT '[]'::jsonb,
  notes           TEXT         NOT NULL CHECK (char_length(notes) BETWEEN 10 AND 2000),
  status          VARCHAR(24)  NOT NULL DEFAULT 'pending' CHECK (status IN (
                    'pending',
                    'approved',
                    'waitlisted',
                    'archived'
                  )),
  admin_notes     TEXT         NOT NULL DEFAULT '' CHECK (char_length(admin_notes) <= 2000),
  source          VARCHAR(32)  NOT NULL DEFAULT 'landing_inline' CHECK (source IN (
                    'landing_inline',
                    'modal_dialog',
                    'admin_manual'
                  )),
  submitted_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_whitelist_requests_status
  ON whitelist_requests (status);

CREATE INDEX IF NOT EXISTS idx_whitelist_requests_submitted_at
  ON whitelist_requests (submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_whitelist_requests_email
  ON whitelist_requests (LOWER(email));

-- -----------------------------------------------------------------------------
-- Direct Client Email Delivery History (per whitelist request)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS client_email_logs (
  id               VARCHAR(128) PRIMARY KEY,
  client_id        VARCHAR(128) NOT NULL REFERENCES whitelist_requests(id) ON DELETE CASCADE,
  recipient_email  VARCHAR(180) NOT NULL,
  subject          VARCHAR(160) NOT NULL,
  message_preview  VARCHAR(200) NOT NULL,
  template         VARCHAR(60)  NOT NULL DEFAULT 'custom',
  status           VARCHAR(16)  NOT NULL CHECK (status IN ('sent', 'failed')),
  http_status      INTEGER,
  error_message    TEXT         NOT NULL DEFAULT '',
  sent_by          VARCHAR(180) NOT NULL,
  sent_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_email_logs_client_id
  ON client_email_logs (client_id, sent_at DESC);

-- -----------------------------------------------------------------------------
-- Administrator Credentials (scrypt salted hashes & password version counter)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
  id                VARCHAR(128) PRIMARY KEY,
  email             VARCHAR(180) NOT NULL UNIQUE,
  display_name      VARCHAR(120) NOT NULL DEFAULT 'Administrator',
  role              VARCHAR(32)  NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin')),
  password_salt     VARCHAR(64)  NOT NULL,
  password_hash     VARCHAR(128) NOT NULL,
  password_version  INTEGER      NOT NULL DEFAULT 1,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Email Contact Webhook Configuration (single active row id = 1)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS email_webhook_settings (
  id                    SMALLINT     PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  url                   VARCHAR(500) NOT NULL DEFAULT '',
  signing_secret        VARCHAR(256) NOT NULL DEFAULT '',
  from_name             VARCHAR(80)  NOT NULL DEFAULT 'DeployOS Team',
  reply_to              VARCHAR(180) NOT NULL DEFAULT 'yassine@yassinechouraichi.com',
  notify_on_new_request BOOLEAN      NOT NULL DEFAULT FALSE,
  updated_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

INSERT INTO email_webhook_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- Append-Only Admin Audit Log
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_audit (
  id           VARCHAR(128) PRIMARY KEY,
  actor_email  VARCHAR(180) NOT NULL,
  action       VARCHAR(48)  NOT NULL CHECK (action IN (
                 'client_status_updated',
                 'client_notes_updated',
                 'client_deleted',
                 'client_email_sent',
                 'webhook_updated',
                 'password_changed',
                 'admin_login',
                 'client_exported'
               )),
  target_id    VARCHAR(128) NOT NULL,
  summary      VARCHAR(400) NOT NULL,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_created_at
  ON admin_audit (created_at DESC);
