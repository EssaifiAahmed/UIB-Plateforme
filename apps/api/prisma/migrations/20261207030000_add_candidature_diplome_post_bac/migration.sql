-- Candidat Bac+2 / Bac+3 : année et établissement du diplôme d'accès, mention et province du bac.
ALTER TABLE "DossierCandidature"
  ADD COLUMN IF NOT EXISTS "annee_diplome_acces" INTEGER,
  ADD COLUMN IF NOT EXISTS "etablissement_diplome_acces" TEXT,
  ADD COLUMN IF NOT EXISTS "bac_mention" TEXT,
  ADD COLUMN IF NOT EXISTS "bac_province" TEXT;
