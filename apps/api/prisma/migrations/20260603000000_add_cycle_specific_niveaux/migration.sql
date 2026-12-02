INSERT INTO "NiveauEtude" (code, nom, nb_semestres)
VALUES
  ('P1', '1ere annee classe preparatoire', 2),
  ('P2', '2eme annee classe preparatoire', 2),
  ('L1', '1ere annee licence', 2),
  ('L2', '2eme annee licence', 2),
  ('L3', '3eme annee licence', 2),
  ('CI1', '1ere annee cycle ingenieur', 2),
  ('CI2', '2eme annee cycle ingenieur', 2),
  ('CI3', '3eme annee cycle ingenieur', 2),
  ('M1', '1ere annee master', 2),
  ('M2', '2eme annee master', 2)
ON CONFLICT (code)
DO UPDATE SET
  nom = EXCLUDED.nom,
  nb_semestres = EXCLUDED.nb_semestres;
