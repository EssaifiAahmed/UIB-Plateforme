-- Premier téléchargement du dossier (ZIP) par l'école : la candidature n'est plus modifiable.
ALTER TABLE "DossierCandidature" ADD COLUMN IF NOT EXISTS "telecharge_le" TIMESTAMP(3);
