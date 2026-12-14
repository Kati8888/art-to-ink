-- Paid annual licence entitlements. Activation is idempotent per order and package.
CREATE TABLE IF NOT EXISTS license_entitlements (
 id TEXT PRIMARY KEY,
 order_id TEXT NOT NULL REFERENCES orders(id),
 customer_email TEXT NOT NULL,
 license_code TEXT NOT NULL REFERENCES license_packages(code),
 activated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 expires_at TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','expired','revoked')),
 UNIQUE(order_id, license_code)
);
CREATE INDEX IF NOT EXISTS idx_license_entitlements_email ON license_entitlements(customer_email, status, expires_at);
