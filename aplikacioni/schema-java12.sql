-- Ekzekutoje në Neon SQL Editor pas schema-java08.sql, schema-java11.sql,
-- dhe schema-vendtakimi.sql.
-- Pranimi, ulja e vendeve dhe refuzimi automatik ruhen në të njëjtin transaksion.

CREATE OR REPLACE FUNCTION prano_kerkesen_udhetimi(
  p_udhetim_id TEXT,
  p_kerkesa_id BIGINT,
  p_shofer_id TEXT
) RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  vende_te_lira INTEGER;
  kerkesa_u_pranua BIGINT;
BEGIN
  -- Rreshti i udhëtimit serializon të gjitha pranimet për atë udhëtim.
  SELECT vende INTO vende_te_lira
  FROM udhetimet
  WHERE id = p_udhetim_id AND shofer_id = p_shofer_id
  FOR UPDATE;

  IF NOT FOUND OR vende_te_lira < 1 THEN
    RETURN FALSE;
  END IF;

  UPDATE kerkesat_udhetimit
  SET status = 'pranuar', arsye_refuzimi = NULL, ndryshuar_me = clock_timestamp()
  WHERE id = p_kerkesa_id
    AND udhetim_id = p_udhetim_id
    AND status = 'ne_pritje'
  RETURNING id INTO kerkesa_u_pranua;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  UPDATE udhetimet
  SET vende = vende - 1
  WHERE id = p_udhetim_id AND vende > 0;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vendi nuk është më i lirë';
  END IF;

  SELECT vende INTO vende_te_lira FROM udhetimet WHERE id = p_udhetim_id;

  IF vende_te_lira = 0 THEN
    WITH kerkesat_e_refuzuara AS (
      UPDATE kerkesat_udhetimit
      SET status = 'refuzuar', arsye_refuzimi = 'vend_i_zene', ndryshuar_me = clock_timestamp()
      WHERE udhetim_id = p_udhetim_id AND status = 'ne_pritje'
      RETURNING id, udhetar_id, udhetim_id
    )
    INSERT INTO njoftimet (marres_id, kerkesa_id, udhetim_id, status)
    SELECT udhetar_id, id, udhetim_id, 'refuzuar'
    FROM kerkesat_e_refuzuara
    ON CONFLICT (kerkesa_id, status) DO UPDATE
      SET marres_id = EXCLUDED.marres_id, krijuar_me = now(), lexuar_me = NULL;
  END IF;

  INSERT INTO njoftimet (marres_id, kerkesa_id, udhetim_id, status)
  SELECT udhetar_id, id, udhetim_id, 'pranuar'
  FROM kerkesat_udhetimit
  WHERE id = kerkesa_u_pranua
  ON CONFLICT (kerkesa_id, status) DO NOTHING;

  RETURN TRUE;
END;
$$;

-- Ky kufizim ndalon kapacitetin negativ edhe nga shkrime të tjera të ardhshme.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'udhetimet_vende_nonnegative'
  ) THEN
    ALTER TABLE udhetimet
      ADD CONSTRAINT udhetimet_vende_nonnegative CHECK (vende >= 0) NOT VALID;
  END IF;
END;
$$;
