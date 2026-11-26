-- Ekzekutoje në Neon SQL Editor pas schema-java08.sql.
-- Njoftime brenda aplikacionit për kërkesat dhe përgjigjet e shoferit.
CREATE TABLE IF NOT EXISTS njoftimet (
  id BIGSERIAL PRIMARY KEY,
  marres_id TEXT NOT NULL REFERENCES profilet(github_id) ON DELETE CASCADE,
  kerkesa_id BIGINT NOT NULL REFERENCES kerkesat_udhetimit(id) ON DELETE CASCADE,
  udhetim_id TEXT NOT NULL REFERENCES udhetimet(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('kerkese', 'pranuar', 'refuzuar')),
  krijuar_me TIMESTAMPTZ NOT NULL DEFAULT now(),
  lexuar_me TIMESTAMPTZ,
  UNIQUE (kerkesa_id, status)
);

-- Mbështet edhe instalimet ku skema e javës 11 është aplikuar më herët.
ALTER TABLE njoftimet DROP CONSTRAINT IF EXISTS njoftimet_status_check;
ALTER TABLE njoftimet ADD CONSTRAINT njoftimet_status_check
  CHECK (status IN ('kerkese', 'pranuar', 'refuzuar'));

CREATE INDEX IF NOT EXISTS njoftimet_marres_idx
  ON njoftimet (marres_id, krijuar_me DESC);
