-- Ekzekutoje në Neon pas migrimeve Java 8–12.
-- Udhëtimet ekzistuese marrin datën e migrimit; publikimet e reja ruajnë datën e tyre.
ALTER TABLE udhetimet
  ADD COLUMN IF NOT EXISTS data DATE;

UPDATE udhetimet
SET data = (now() AT TIME ZONE 'Europe/Belgrade')::date
WHERE data IS NULL;

ALTER TABLE udhetimet
  ALTER COLUMN data SET DEFAULT ((now() AT TIME ZONE 'Europe/Belgrade')::date),
  ALTER COLUMN data SET NOT NULL;

CREATE INDEX IF NOT EXISTS udhetimet_data_ora_idx ON udhetimet (data, ora);
