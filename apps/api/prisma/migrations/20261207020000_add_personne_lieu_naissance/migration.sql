-- Lieu de naissance saisi par le candidat à l'inscription en ligne (repris sur le reçu).
ALTER TABLE "Personne" ADD COLUMN IF NOT EXISTS "lieu_naissance" TEXT;
