-- Alignement non-destructif des tables Personne, DossierCandidature et Etudiant avec les exigences Ministère

ALTER TABLE "Personne"
  ADD COLUMN IF NOT EXISTS "nom_arabe" TEXT,
  ADD COLUMN IF NOT EXISTS "prenom_arabe" TEXT,
  ADD COLUMN IF NOT EXISTS "lieu_naissance" TEXT,
  ADD COLUMN IF NOT EXISTS "handicap" TEXT NOT NULL DEFAULT 'N',
  ADD COLUMN IF NOT EXISTS "fonctionnaire" TEXT NOT NULL DEFAULT 'N';

ALTER TABLE "DossierCandidature"
  ADD COLUMN IF NOT EXISTS "diplome_acces" TEXT,
  ADD COLUMN IF NOT EXISTS "bac_serie" TEXT,
  ADD COLUMN IF NOT EXISTS "bac_annee" TEXT,
  ADD COLUMN IF NOT EXISTS "mention_acces" TEXT,
  ADD COLUMN IF NOT EXISTS "lieu_obtention_diplome" TEXT,
  ADD COLUMN IF NOT EXISTS "annee_dernier_diplome" TEXT,
  ADD COLUMN IF NOT EXISTS "ecole_dernier_diplome" TEXT;

ALTER TABLE "Etudiant"
  ADD COLUMN IF NOT EXISTS "bac_annee_ministere" TEXT,
  ADD COLUMN IF NOT EXISTS "lieu_obtention_diplome" TEXT,
  ADD COLUMN IF NOT EXISTS "annee_dernier_diplome" TEXT,
  ADD COLUMN IF NOT EXISTS "ecole_dernier_diplome" TEXT,
  ADD COLUMN IF NOT EXISTS "handicap" TEXT NOT NULL DEFAULT 'N',
  ADD COLUMN IF NOT EXISTS "fonctionnaire" TEXT NOT NULL DEFAULT 'N',
  ADD COLUMN IF NOT EXISTS "resident" TEXT NOT NULL DEFAULT 'N',
  ADD COLUMN IF NOT EXISTS "est_en_mobilite" TEXT NOT NULL DEFAULT 'N',
  ADD COLUMN IF NOT EXISTS "situation_etudiant" TEXT NOT NULL DEFAULT 'N',
  ADD COLUMN IF NOT EXISTS "premiere_annee_etablissement" TEXT;

-- Unicité stricte du code Massar pour les étudiants marocains, tout en autorisant 'be' pour plusieurs étudiants étrangers
DROP INDEX IF EXISTS "Etudiant_code_massar_key";
CREATE UNIQUE INDEX IF NOT EXISTS "Etudiant_code_massar_maroc_unique"
  ON "Etudiant"("code_massar")
  WHERE "code_massar" IS NOT NULL AND "code_massar" <> 'be';

-- Permettre la même filière sur des campus différents dans VoeuCandidature
ALTER TABLE "VoeuCandidature"
  ADD COLUMN IF NOT EXISTS "campus_id" INTEGER REFERENCES "Campus"("id_campus") ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE "VoeuCandidature" v
SET "campus_id" = d."campus_id"
FROM "DossierCandidature" d
WHERE v."dossier_id" = d."id_dossier"
  AND v."campus_id" IS NULL;

DROP INDEX IF EXISTS "VoeuCandidature_dossier_id_filiere_id_key";
CREATE UNIQUE INDEX IF NOT EXISTS "VoeuCandidature_dossier_id_campus_id_filiere_id_key"
  ON "VoeuCandidature"("dossier_id", "campus_id", "filiere_id");
