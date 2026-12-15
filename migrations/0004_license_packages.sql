-- D1 annual studio licence catalogue. Amounts are EUR cents.
CREATE TABLE IF NOT EXISTS license_packages (
  code TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  price_minor INTEGER NOT NULL CHECK (price_minor > 0),
  currency TEXT NOT NULL DEFAULT 'eur' CHECK (currency = 'eur'),
  validity_months INTEGER NOT NULL DEFAULT 12 CHECK (validity_months = 12),
  allowance TEXT NOT NULL,
  audience TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO license_packages (code, title, price_minor, currency, validity_months, allowance, audience, active)
VALUES
 ('artist', 'Independent Artist License', 24900, 'eur', 12, '5 designs per year', 'One tattoo artist', 1),
 ('studio', 'Tattoo Studio License', 49900, 'eur', 12, '20 designs per year', 'Up to 5 artists at one location', 1),
 ('full-catalogue', 'Full Catalogue Studio License', 150000, 'eur', 12, 'All published designs', 'All artists at one location', 1)
ON CONFLICT(code) DO UPDATE SET
 title=excluded.title, price_minor=excluded.price_minor, currency=excluded.currency,
 validity_months=excluded.validity_months, allowance=excluded.allowance,
 audience=excluded.audience, active=excluded.active, updated_at=CURRENT_TIMESTAMP;
