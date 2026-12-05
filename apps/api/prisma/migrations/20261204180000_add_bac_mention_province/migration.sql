ALTER TABLE "DossierCandidature"
  ADD COLUMN IF NOT EXISTS "bac_mention" TEXT,
  ADD COLUMN IF NOT EXISTS "bac_province" TEXT;
