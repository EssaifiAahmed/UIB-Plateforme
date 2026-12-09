-- Titre de séjour : pièce d'identité exigée des candidats algériens (à la place de la CNIE), en plus du passeport.
ALTER TABLE "Personne" ADD COLUMN IF NOT EXISTS "titre_sejour" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Personne_titre_sejour_key" ON "Personne"("titre_sejour");
