-- ACCOUNT.AUTH.GOOGLE.001: link a provider subject to the local account.
ALTER TABLE users ADD COLUMN google_subject TEXT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_subject
    ON users (google_subject)
    WHERE google_subject IS NOT NULL;

-- ACCOUNT.AUTH.PASSWORD.001: one row per recovery request. No token or code is stored, so the
-- table cannot be used to recover an account until a delivery provider is defined.
CREATE TABLE IF NOT EXISTS password_reset_requests (
    password_reset_request_id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    requested_at_utc TEXT NOT NULL,
    consumed_at_utc TEXT NULL
);

CREATE INDEX IF NOT EXISTS idx_password_reset_requests_email
    ON password_reset_requests (email);
