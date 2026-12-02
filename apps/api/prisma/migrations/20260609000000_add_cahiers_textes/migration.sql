CREATE TABLE IF NOT EXISTS "CahierTexte" (
  "id_cahier" SERIAL PRIMARY KEY,
  "prof_id" INTEGER NOT NULL,
  "annee_id" INTEGER NOT NULL,
  "filiere_id" INTEGER NOT NULL,
  "element_id" INTEGER NOT NULL,
  "affectation_id" INTEGER,
  "niveau_id" INTEGER,
  "section_id" INTEGER,
  "groupe_id" INTEGER,
  "semestre" "Semestre" NOT NULL,
  "cycle" TEXT,
  "date_seance" DATE NOT NULL,
  "heure_debut" TEXT NOT NULL,
  "heure_fin" TEXT NOT NULL,
  "activites" TEXT NOT NULL,
  "objectifs" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CahierTexte_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "CahierTexte_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "CahierTexte_filiere_id_fkey" FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "CahierTexte_element_id_fkey" FOREIGN KEY ("element_id") REFERENCES "Element"("id_element") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "CahierTexte_affectation_id_fkey" FOREIGN KEY ("affectation_id") REFERENCES "AffectationEnseignant"("id_affectation") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "CahierTexte_niveau_id_fkey" FOREIGN KEY ("niveau_id") REFERENCES "NiveauEtude"("id_niveau") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "CahierTexte_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "Section"("id_section") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "CahierTexte_groupe_id_fkey" FOREIGN KEY ("groupe_id") REFERENCES "Groupe"("id_groupe") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "CahierTexte_annee_id_filiere_id_semestre_idx" ON "CahierTexte"("annee_id", "filiere_id", "semestre");
CREATE INDEX IF NOT EXISTS "CahierTexte_prof_id_annee_id_idx" ON "CahierTexte"("prof_id", "annee_id");
CREATE INDEX IF NOT EXISTS "CahierTexte_date_seance_idx" ON "CahierTexte"("date_seance");
