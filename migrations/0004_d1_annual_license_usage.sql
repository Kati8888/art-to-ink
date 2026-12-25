-- D1-backed annual licence usage. Purchased entitlements are created by the Stripe webhook.
CREATE TABLE IF NOT EXISTS license_activations (
  id TEXT PRIMARY KEY,
  entitlement_id TEXT NOT NULL REFERENCES license_entitlements(id) ON DELETE CASCADE,
  design_slug TEXT NOT NULL,
  variant_key TEXT NOT NULL CHECK (variant_key IN ('mini','small','detailed','premium','collection')),
  artwork_format TEXT NOT NULL CHECK (artwork_format IN ('colour','blackAndWhite')),
  r2_object_key TEXT NOT NULL,
  file_name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(entitlement_id, design_slug)
);
CREATE INDEX IF NOT EXISTS license_activations_entitlement_idx ON license_activations(entitlement_id, created_at);
