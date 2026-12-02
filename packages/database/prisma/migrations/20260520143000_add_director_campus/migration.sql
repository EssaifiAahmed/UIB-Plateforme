ALTER TABLE "DirecteurPedagogique" ADD COLUMN IF NOT EXISTS campus_id integer;

UPDATE "DirecteurPedagogique" dp
SET campus_id = c.id_campus
FROM "Personne" p, "Campus" c
WHERE dp.personne_id = p.id_personne
  AND lower(p.prenom) = lower('Fatima')
  AND lower(p.nom) = lower('Cherkaoui')
  AND c.nom = 'Campus Mohammedia - Siège';

UPDATE "DirecteurPedagogique" dp
SET campus_id = fallback.campus_id
FROM (
  SELECT ec.ecole_id, min(ec.campus_id) AS campus_id
  FROM "EcoleCampus" ec
  GROUP BY ec.ecole_id
) fallback
WHERE dp.campus_id IS NULL
  AND dp.ecole_id = fallback.ecole_id;

ALTER TABLE "DirecteurPedagogique" ALTER COLUMN campus_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS "DirecteurPedagogique_campus_id_idx"
  ON "DirecteurPedagogique" (campus_id);

CREATE UNIQUE INDEX IF NOT EXISTS "DirecteurPedagogique_ecole_id_campus_id_key"
  ON "DirecteurPedagogique" (ecole_id, campus_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'DirecteurPedagogique_campus_id_fkey'
  ) THEN
    ALTER TABLE "DirecteurPedagogique"
      ADD CONSTRAINT "DirecteurPedagogique_campus_id_fkey"
      FOREIGN KEY (campus_id) REFERENCES "Campus"(id_campus)
      ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;
END $$;
