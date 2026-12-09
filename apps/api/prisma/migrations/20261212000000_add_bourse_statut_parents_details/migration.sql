ALTER TABLE "Personne"
  ADD COLUMN IF NOT EXISTS "parents_separes" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "profession_pere" TEXT,
  ADD COLUMN IF NOT EXISTS "revenu_brut_pere" DECIMAL(12, 2),
  ADD COLUMN IF NOT EXISTS "profession_mere" TEXT,
  ADD COLUMN IF NOT EXISTS "revenu_brut_mere" DECIMAL(12, 2);

ALTER TABLE "DossierCandidature"
  ADD COLUMN IF NOT EXISTS "bourse_statut" TEXT,
  ADD COLUMN IF NOT EXISTS "bourse_rsu" TEXT;
