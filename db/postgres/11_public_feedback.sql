-- Public user feedback & issue reporting (from phan-hoi.html)
CREATE TABLE IF NOT EXISTS public_feedback (
  id BIGSERIAL PRIMARY KEY,
  tracking_code VARCHAR(32) NOT NULL UNIQUE,
  kind VARCHAR(32) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  email VARCHAR(200) NULL,
  related_code VARCHAR(100) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'received',
  admin_reply TEXT NULL,
  reviewed_by BIGINT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS IX_public_feedback_status_created
  ON public_feedback (status, created_at DESC);
