-- Codes filière accrédités par le Ministère : une filière peut en avoir plusieurs,
-- un par campus (Mohammedia / Essaouira) et un par renouvellement d'accréditation.
-- Filiere.code_ministere reste le code principal (le plus récent).
CREATE TABLE IF NOT EXISTS "AccreditationFiliere" (
  "id_accreditation" SERIAL PRIMARY KEY,
  "filiere_id" INTEGER NOT NULL REFERENCES "Filiere"("id_filiere") ON DELETE CASCADE ON UPDATE CASCADE,
  "campus_id" INTEGER REFERENCES "Campus"("id_campus") ON DELETE SET NULL ON UPDATE CASCADE,
  "code_ministere" TEXT NOT NULL,
  "annee_accreditation" INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "AccreditationFiliere_code_ministere_key" ON "AccreditationFiliere"("code_ministere");
CREATE INDEX IF NOT EXISTS "AccreditationFiliere_filiere_id_campus_id_idx" ON "AccreditationFiliere"("filiere_id", "campus_id");
