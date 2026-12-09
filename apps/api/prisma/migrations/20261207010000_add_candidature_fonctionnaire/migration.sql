-- Le candidat indique s'il est fonctionnaire (colonne obligatoire de la déclaration Ministère).
ALTER TABLE "DossierCandidature"
  ADD COLUMN IF NOT EXISTS "est_fonctionnaire" BOOLEAN NOT NULL DEFAULT false;
