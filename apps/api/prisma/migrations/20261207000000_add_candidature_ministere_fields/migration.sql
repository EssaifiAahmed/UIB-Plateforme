-- Inscription en ligne : le candidat saisit lui-même les informations exigées par le Ministère.
-- Recopiées dans la fiche Etudiant quand le dossier passe ADMIS.
ALTER TABLE "DossierCandidature"
  ADD COLUMN IF NOT EXISTS "pays_origine" TEXT,
  ADD COLUMN IF NOT EXISTS "diplome_acces" TEXT,
  ADD COLUMN IF NOT EXISTS "mention_diplome_acces" TEXT,
  ADD COLUMN IF NOT EXISTS "lieu_obtention_diplome" TEXT,
  ADD COLUMN IF NOT EXISTS "bac_serie" TEXT,
  ADD COLUMN IF NOT EXISTS "bac_annee" INTEGER,
  ADD COLUMN IF NOT EXISTS "handicap" TEXT;
