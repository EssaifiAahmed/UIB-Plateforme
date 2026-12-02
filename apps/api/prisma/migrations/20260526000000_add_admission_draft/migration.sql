CREATE TABLE IF NOT EXISTS "AdmissionDraft" (
  "id_draft" SERIAL PRIMARY KEY,
  "personne_id" INTEGER NOT NULL UNIQUE,
  "current_step" INTEGER NOT NULL DEFAULT 3,
  "pending_submission" BOOLEAN NOT NULL DEFAULT false,
  "form_data" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdmissionDraft_personne_id_fkey"
    FOREIGN KEY ("personne_id") REFERENCES "Personne"("id_personne")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "AdmissionDraft_personne_id_idx"
  ON "AdmissionDraft"("personne_id");
