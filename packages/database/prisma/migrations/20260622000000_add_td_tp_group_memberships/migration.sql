DROP INDEX IF EXISTS "Groupe_section_id_numero_key";
CREATE UNIQUE INDEX IF NOT EXISTS "Groupe_section_id_numero_type_key"
  ON "Groupe"("section_id", "numero", "type");

CREATE TABLE IF NOT EXISTS "InscriptionGroupe" (
  "inscription_id" INTEGER NOT NULL,
  "groupe_id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InscriptionGroupe_pkey" PRIMARY KEY ("inscription_id", "groupe_id"),
  CONSTRAINT "InscriptionGroupe_inscription_id_fkey"
    FOREIGN KEY ("inscription_id") REFERENCES "InscriptionAnnuelle"("id_inscription") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "InscriptionGroupe_groupe_id_fkey"
    FOREIGN KEY ("groupe_id") REFERENCES "Groupe"("id_groupe") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "InscriptionGroupe_groupe_id_idx"
  ON "InscriptionGroupe"("groupe_id");

ALTER TABLE "Absence" ADD COLUMN IF NOT EXISTS "groupe_id" INTEGER;
CREATE INDEX IF NOT EXISTS "Absence_groupe_id_idx" ON "Absence"("groupe_id");
