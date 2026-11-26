-- Ekzekutoje në Neon SQL Editor pas schema-java08.sql.
-- Njoftime brenda aplikacionit për përgjigjet e shoferit.
CREATE TABLE IF NOT EXISTS njoftimet (
  id BIGSERIAL PRIMARY KEY,
  marres_id TEXT NOT NULL REFERENCES profilet(github_id) ON DELETE CASCADE,
  kerkesa_id BIGINT NOT NULL REFERENCES kerkesat_udhetimit(id) ON DELETE CASCADE,
  udhetim_id TEXT NOT NULL REFERENCES udhetimet(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('pranuar', 'refuzuar')),
  krijuar_me TIMESTAMPTZ NOT NULL DEFAULT now(),
  lexuar_me TIMESTAMPTZ,
  UNIQUE (kerkesa_id, status)
);

CREATE INDEX IF NOT EXISTS njoftimet_marres_idx
  ON njoftimet (marres_id, krijuar_me DESC);
