-- Ajout du type DOCTORAT à l'énumération TypeFiliere
ALTER TYPE "TypeFiliere" ADD VALUE IF NOT EXISTS 'DOCTORAT';

-- Ajout des métadonnées d'accréditation Ministère sur Filiere (sans modifier code ni id_filiere existants)
ALTER TABLE "Filiere"
  ADD COLUMN IF NOT EXISTS "code_ministere" TEXT,
  ADD COLUMN IF NOT EXISTS "diplome_ministere" TEXT,
  ADD COLUMN IF NOT EXISTS "annee_accreditation" INTEGER;

CREATE INDEX IF NOT EXISTS "Filiere_code_ministere_idx" ON "Filiere"("code_ministere");

-- Table dédiée aux accréditations officielles Ministère (multi-campus & renouvellements par filière)
CREATE TABLE IF NOT EXISTS "AccreditationFiliere" (
  "id_accreditation" SERIAL PRIMARY KEY,
  "filiere_id" INTEGER NOT NULL REFERENCES "Filiere"("id_filiere") ON DELETE CASCADE ON UPDATE CASCADE,
  "campus_id" INTEGER REFERENCES "Campus"("id_campus") ON DELETE SET NULL ON UPDATE CASCADE,
  "code_ministere" TEXT NOT NULL UNIQUE,
  "etablissement_ministere" TEXT NOT NULL,
  "diplome_ministere" TEXT NOT NULL,
  "intitule_ministere" TEXT NOT NULL,
  "duree_annees" INTEGER NOT NULL DEFAULT 3,
  "annee_accreditation" INTEGER NOT NULL,
  "est_active" BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS "AccreditationFiliere_filiere_id_campus_id_idx"
  ON "AccreditationFiliere"("filiere_id", "campus_id");
