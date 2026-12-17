-- Bang luu ma OTP xac minh email cho dang ky va quen mat khau (Supabase / PostgreSQL).
CREATE TABLE IF NOT EXISTS auth_email_otp (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email        VARCHAR(254) NOT NULL,
    purpose      VARCHAR(20) NOT NULL,
    code_hash    BYTEA NOT NULL,
    expires_at   TIMESTAMPTZ NOT NULL,
    attempts     INT NOT NULL DEFAULT 0,
    consumed_at  TIMESTAMPTZ NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT CK_auth_email_otp_purpose CHECK (purpose IN ('register', 'reset_password')),
    CONSTRAINT CK_auth_email_otp_attempts CHECK (attempts >= 0)
);

CREATE INDEX IF NOT EXISTS IX_auth_email_otp_lookup
    ON auth_email_otp (email, purpose, created_at DESC);

ALTER TABLE auth_email_otp ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON auth_email_otp FROM PUBLIC, anon, authenticated;
