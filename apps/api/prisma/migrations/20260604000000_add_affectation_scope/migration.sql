ALTER TABLE "AffectationEnseignant"
  ADD COLUMN IF NOT EXISTS "filiere_id" INTEGER,
  ADD COLUMN IF NOT EXISTS "niveau_id" INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'AffectationEnseignant_filiere_id_fkey'
  ) THEN
    ALTER TABLE "AffectationEnseignant"
      ADD CONSTRAINT "AffectationEnseignant_filiere_id_fkey"
      FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'AffectationEnseignant_niveau_id_fkey'
  ) THEN
    ALTER TABLE "AffectationEnseignant"
      ADD CONSTRAINT "AffectationEnseignant_niveau_id_fkey"
      FOREIGN KEY ("niveau_id") REFERENCES "NiveauEtude"("id_niveau") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "AffectationEnseignant_annee_id_filiere_id_niveau_id_idx"
  ON "AffectationEnseignant"("annee_id", "filiere_id", "niveau_id");
