-- Situation familiale et parents du candidat (saisis à l'inscription en ligne).
ALTER TABLE "Personne"
  ADD COLUMN IF NOT EXISTS "situation_familiale" TEXT,
  ADD COLUMN IF NOT EXISTS "pere_vivant" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "nom_pere" TEXT,
  ADD COLUMN IF NOT EXISTS "cin_pere" TEXT,
  ADD COLUMN IF NOT EXISTS "mere_vivante" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "nom_mere" TEXT,
  ADD COLUMN IF NOT EXISTS "cin_mere" TEXT;
