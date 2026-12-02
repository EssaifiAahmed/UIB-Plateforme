ALTER TABLE "DossierCandidature"
  ADD COLUMN IF NOT EXISTS "cne" TEXT,
  ADD COLUMN IF NOT EXISTS "document_type" TEXT,
  ADD COLUMN IF NOT EXISTS "diplome_bac_url" TEXT,
  ADD COLUMN IF NOT EXISTS "releve_notes_bac_url" TEXT,
  ADD COLUMN IF NOT EXISTS "diplome_bac2_url" TEXT,
  ADD COLUMN IF NOT EXISTS "releve_notes_bac2_url" TEXT,
  ADD COLUMN IF NOT EXISTS "diplome_bac3_url" TEXT,
  ADD COLUMN IF NOT EXISTS "releve_notes_bac3_url" TEXT;

