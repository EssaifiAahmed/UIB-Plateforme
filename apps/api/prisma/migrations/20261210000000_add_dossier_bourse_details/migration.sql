-- Demande de bourse : informations du boursier et pièces déposées séparément.
ALTER TABLE "DossierCandidature"
  ADD COLUMN IF NOT EXISTS "bourse_type" TEXT,
  ADD COLUMN IF NOT EXISTS "bourse_etablissement" TEXT,
  ADD COLUMN IF NOT EXISTS "bourse_province" TEXT,
  ADD COLUMN IF NOT EXISTS "bourse_region" TEXT,
  ADD COLUMN IF NOT EXISTS "bourse_attestation_travail_url" TEXT,
  ADD COLUMN IF NOT EXISTS "bourse_releve_bancaire_url" TEXT,
  ADD COLUMN IF NOT EXISTS "bourse_attestation_revenu_url" TEXT;
