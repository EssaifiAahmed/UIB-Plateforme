-- Déclaration Ministère : champs requis par les gabarits "Liste des étudiants" et "Liste des diplômés"
ALTER TABLE "Filiere"
  ADD COLUMN IF NOT EXISTS "code_ministere" TEXT,
  ADD COLUMN IF NOT EXISTS "annee_accreditation" INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS "Filiere_code_ministere_key" ON "Filiere"("code_ministere");

ALTER TABLE "Personne"
  ADD COLUMN IF NOT EXISTS "nom_ar" TEXT,
  ADD COLUMN IF NOT EXISTS "prenom_ar" TEXT;

ALTER TABLE "Etudiant"
  ADD COLUMN IF NOT EXISTS "pays_origine" TEXT,
  ADD COLUMN IF NOT EXISTS "diplome_acces" TEXT,
  ADD COLUMN IF NOT EXISTS "specialite_diplome_acces" TEXT,
  ADD COLUMN IF NOT EXISTS "mention_diplome_acces" TEXT,
  ADD COLUMN IF NOT EXISTS "lieu_obtention_diplome" TEXT,
  ADD COLUMN IF NOT EXISTS "premiere_annee_inscription" TEXT,
  ADD COLUMN IF NOT EXISTS "handicap" TEXT NOT NULL DEFAULT 'N',
  ADD COLUMN IF NOT EXISTS "est_resident" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "est_fonctionnaire" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "est_en_mobilite" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "annexe_affectation" TEXT,
  ADD COLUMN IF NOT EXISTS "documents_fournis" TEXT;
