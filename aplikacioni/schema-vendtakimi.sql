-- Ruaj vendtakimin që udhëtari propozon me kërkesën e vet.
-- Ekzekutoje në Neon para publikimit të versionit të ri të aplikacionit.

ALTER TABLE kerkesat_udhetimit
  ADD COLUMN IF NOT EXISTS vendtakimi TEXT;

ALTER TABLE kerkesat_udhetimit
  ADD COLUMN IF NOT EXISTS arsye_refuzimi TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'kerkesat_udhetimit_vendtakimi_length'
      AND conrelid = 'kerkesat_udhetimit'::regclass
  ) THEN
    ALTER TABLE kerkesat_udhetimit
      ADD CONSTRAINT kerkesat_udhetimit_vendtakimi_length
      CHECK (vendtakimi IS NULL OR char_length(btrim(vendtakimi)) BETWEEN 2 AND 160) NOT VALID;
  END IF;
END;
$$;
