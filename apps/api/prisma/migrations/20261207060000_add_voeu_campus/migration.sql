-- Un vœu retient son campus : une même filière peut être demandée sur deux campus.
ALTER TABLE "VoeuCandidature" ADD COLUMN IF NOT EXISTS "campus_id" INTEGER REFERENCES "Campus"("id_campus") ON DELETE SET NULL ON UPDATE CASCADE;
UPDATE "VoeuCandidature" v SET campus_id = d.campus_id FROM "DossierCandidature" d WHERE d.id_dossier = v.dossier_id AND v.campus_id IS NULL;
DROP INDEX IF EXISTS "VoeuCandidature_dossier_id_filiere_id_key";
CREATE UNIQUE INDEX IF NOT EXISTS "VoeuCandidature_dossier_id_campus_id_filiere_id_key" ON "VoeuCandidature"("dossier_id", "campus_id", "filiere_id");
