BEGIN;

-- Keep existing rows; extend the role check for customer accounts.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users
  ADD CONSTRAINT users_role_check CHECK (role IN ('admin', 'mekanik', 'pelanggan'));

-- Link new customer accounts while leaving walk-in profiles unlinked.
ALTER TABLE pelanggan ADD COLUMN IF NOT EXISTS user_id UUID;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'pelanggan_user_id_fkey' AND conrelid = 'pelanggan'::regclass
  ) THEN
    ALTER TABLE pelanggan
      ADD CONSTRAINT pelanggan_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS ux_pelanggan_user_id ON pelanggan(user_id);

-- Add fields required by the mobile SRS without replacing existing records.
ALTER TABLE kendaraan ADD COLUMN IF NOT EXISTS km_terakhir INTEGER NOT NULL DEFAULT 0;
ALTER TABLE kendaraan ADD COLUMN IF NOT EXISTS foto TEXT;
ALTER TABLE kendaraan ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE servis ADD COLUMN IF NOT EXISTS km_saat_servis INTEGER NOT NULL DEFAULT 0;
ALTER TABLE servis ADD COLUMN IF NOT EXISTS biaya_jasa NUMERIC(12,2) NOT NULL DEFAULT 0;

COMMIT;