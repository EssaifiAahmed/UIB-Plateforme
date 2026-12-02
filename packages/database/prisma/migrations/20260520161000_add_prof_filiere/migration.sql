CREATE TABLE IF NOT EXISTS "ProfFiliere" (
  prof_id integer NOT NULL,
  filiere_id integer NOT NULL,
  CONSTRAINT "ProfFiliere_pkey" PRIMARY KEY (prof_id, filiere_id),
  CONSTRAINT "ProfFiliere_prof_id_fkey"
    FOREIGN KEY (prof_id) REFERENCES "Professeur"(id_prof)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "ProfFiliere_filiere_id_fkey"
    FOREIGN KEY (filiere_id) REFERENCES "Filiere"(id_filiere)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS "ProfFiliere_filiere_id_idx"
  ON "ProfFiliere" (filiere_id);
