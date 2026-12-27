BEGIN;

ALTER TABLE pelanggan
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_pelanggan_is_active ON pelanggan(is_active);

COMMIT;
