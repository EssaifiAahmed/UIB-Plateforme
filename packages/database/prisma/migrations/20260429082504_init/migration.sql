-- CreateEnum
CREATE TYPE "StatutUniv" AS ENUM ('PUBLIC', 'PRIVE', 'SEMI_PUBLIC');

-- CreateEnum
CREATE TYPE "TypeEcole" AS ENUM ('FACULTE', 'ECOLE');

-- CreateEnum
CREATE TYPE "TypeFiliere" AS ENUM ('PREPA', 'LICENCE', 'MASTER', 'CYCLE_INGENIEUR');

-- CreateEnum
CREATE TYPE "TypePeriode" AS ENUM ('S1', 'S2', 'VACANCES', 'EXAMEN_NORMAL', 'EXAMEN_RATTRAPAGE');

-- CreateEnum
CREATE TYPE "StatutCompte" AS ENUM ('ACTIF', 'INACTIF', 'SUSPENDU');

-- CreateEnum
CREATE TYPE "StatutProf" AS ENUM ('PERMANENT', 'VACATAIRE');

-- CreateEnum
CREATE TYPE "TypeContrat" AS ENUM ('CDI', 'CDD_2_ANS', 'CDD_4_ANS');

-- CreateEnum
CREATE TYPE "TitreAcademique" AS ENUM ('DOCTORAT', 'HDR', 'AGREGATION');

-- CreateEnum
CREATE TYPE "TypeSelection" AS ENUM ('CONCOURS', 'ETUDE_DOSSIER');

-- CreateEnum
CREATE TYPE "DecisionBourse" AS ENUM ('EN_ATTENTE', 'ATTRIBUEE', 'REFUSEE');

-- CreateEnum
CREATE TYPE "Semestre" AS ENUM ('S1', 'S2');

-- CreateEnum
CREATE TYPE "TypeGroupe" AS ENUM ('CM', 'TD', 'TP', 'TD_TP');

-- CreateEnum
CREATE TYPE "StatutInscription" AS ENUM ('EN_ATTENTE', 'VALIDEE', 'ACTIVE', 'ABANDONNEE', 'SUSPENDUE', 'TARDIVE', 'REFUSEE');

-- CreateEnum
CREATE TYPE "TypeSalle" AS ENUM ('COURS', 'TP_INFO', 'TP_GEO', 'TP_MEDICAL', 'AMPHI', 'SPORT', 'TERRAIN_SPORT', 'JEUX', 'TD', 'LABORATOIRE', 'REUNION', 'BIBLIOTHEQUE');

-- CreateEnum
CREATE TYPE "JourSemaine" AS ENUM ('LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI');

-- CreateEnum
CREATE TYPE "TypeSession" AS ENUM ('NORMALE', 'RATTRAPAGE');

-- CreateEnum
CREATE TYPE "TypeControle" AS ENUM ('CONTROLE_CONTINU', 'TP_NOTE', 'EXAMEN_NORMAL', 'EXAMEN_RATTRAPAGE');

-- CreateEnum
CREATE TYPE "RoleJury" AS ENUM ('PRESIDENT', 'RAPPORTEUR', 'EXAMINATEUR', 'INVITE');

-- CreateEnum
CREATE TYPE "DecisionJury" AS ENUM ('VALIDE', 'NON_VALIDE');

-- CreateEnum
CREATE TYPE "Mention" AS ENUM ('PASSABLE', 'ASSEZ_BIEN', 'BIEN', 'TRES_BIEN', 'EXCELLENT');

-- CreateEnum
CREATE TYPE "StatutConge" AS ENUM ('SOUMISE', 'APPROUVE_DP', 'REFUSE_DP', 'VALIDE_RH', 'REFUSE_RH');

-- CreateEnum
CREATE TYPE "StatutFinancier" AS ENUM ('EN_ATTENTE', 'PARTIELLEMENT_PAYE', 'SOLDE', 'EN_RETARD');

-- CreateEnum
CREATE TYPE "ModePaiement" AS ENUM ('CASH', 'VIREMENT', 'CHEQUE');

-- CreateEnum
CREATE TYPE "TypeDocument" AS ENUM ('ATTESTATION_INSCRIPTION', 'RELEVE_NOTES', 'CERTIFICAT_SCOLARITE', 'ATTESTATION_REUSSITE', 'DIPLOME');

-- CreateEnum
CREATE TYPE "DureeConservation" AS ENUM ('VIE', 'DIX_ANS', 'UN_AN');

-- CreateEnum
CREATE TYPE "StatusDemandeDoc" AS ENUM ('EN_ATTENTE', 'ACCEPTEE', 'REFUSEE', 'DELIVREE');

-- CreateEnum
CREATE TYPE "CanalNotif" AS ENUM ('EMAIL', 'SMS', 'PLATEFORME');

-- CreateTable
CREATE TABLE "Universite" (
    "id_univ" SERIAL NOT NULL,
    "nom_complet" TEXT NOT NULL,
    "acronyme" TEXT NOT NULL,
    "statut" "StatutUniv" NOT NULL DEFAULT 'SEMI_PUBLIC',

    CONSTRAINT "Universite_pkey" PRIMARY KEY ("id_univ")
);

-- CreateTable
CREATE TABLE "Campus" (
    "id_campus" SERIAL NOT NULL,
    "universite_id" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "ville" TEXT NOT NULL,
    "adresse" TEXT,
    "est_principal" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Campus_pkey" PRIMARY KEY ("id_campus")
);

-- CreateTable
CREATE TABLE "Ecole" (
    "id_ecole" SERIAL NOT NULL,
    "universite_id" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "type" "TypeEcole" NOT NULL,
    "est_suspendue" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Ecole_pkey" PRIMARY KEY ("id_ecole")
);

-- CreateTable
CREATE TABLE "EcoleCampus" (
    "ecole_id" INTEGER NOT NULL,
    "campus_id" INTEGER NOT NULL,

    CONSTRAINT "EcoleCampus_pkey" PRIMARY KEY ("ecole_id","campus_id")
);

-- CreateTable
CREATE TABLE "Departement" (
    "id_departement" SERIAL NOT NULL,
    "ecole_id" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "code" TEXT NOT NULL,

    CONSTRAINT "Departement_pkey" PRIMARY KEY ("id_departement")
);

-- CreateTable
CREATE TABLE "DepartementCampus" (
    "departement_id" INTEGER NOT NULL,
    "campus_id" INTEGER NOT NULL,

    CONSTRAINT "DepartementCampus_pkey" PRIMARY KEY ("departement_id","campus_id")
);

-- CreateTable
CREATE TABLE "Filiere" (
    "id_filiere" SERIAL NOT NULL,
    "departement_id" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" "TypeFiliere" NOT NULL,
    "duree_annees" INTEGER NOT NULL DEFAULT 3,
    "capacite_max" INTEGER,
    "est_suspendue" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Filiere_pkey" PRIMARY KEY ("id_filiere")
);

-- CreateTable
CREATE TABLE "NiveauEtude" (
    "id_niveau" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "nb_semestres" INTEGER NOT NULL DEFAULT 2,

    CONSTRAINT "NiveauEtude_pkey" PRIMARY KEY ("id_niveau")
);

-- CreateTable
CREATE TABLE "Laboratoire" (
    "id_labo" SERIAL NOT NULL,
    "universite_id" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "domaine_recherche" TEXT,

    CONSTRAINT "Laboratoire_pkey" PRIMARY KEY ("id_labo")
);

-- CreateTable
CREATE TABLE "ServiceScolarite" (
    "id_service" SERIAL NOT NULL,
    "ecole_id" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,

    CONSTRAINT "ServiceScolarite_pkey" PRIMARY KEY ("id_service")
);

-- CreateTable
CREATE TABLE "AnneeUniversitaire" (
    "id_annee" SERIAL NOT NULL,
    "libelle" TEXT NOT NULL,
    "date_debut" DATE NOT NULL,
    "date_fin" DATE NOT NULL,
    "est_active" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "AnneeUniversitaire_pkey" PRIMARY KEY ("id_annee")
);

-- CreateTable
CREATE TABLE "Periode" (
    "id_periode" SERIAL NOT NULL,
    "annee_id" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "type" "TypePeriode" NOT NULL,
    "date_debut" DATE NOT NULL,
    "date_fin" DATE NOT NULL,

    CONSTRAINT "Periode_pkey" PRIMARY KEY ("id_periode")
);

-- CreateTable
CREATE TABLE "Personne" (
    "id_personne" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "cin" TEXT,
    "passeport" TEXT,
    "date_naissance" DATE,
    "nationalite" TEXT,
    "sexe" TEXT,
    "adresse" TEXT,
    "telephone" TEXT,
    "email" TEXT,
    "photo_url" TEXT,

    CONSTRAINT "Personne_pkey" PRIMARY KEY ("id_personne")
);

-- CreateTable
CREATE TABLE "CompteUtilisateur" (
    "id_compte" SERIAL NOT NULL,
    "personne_id" INTEGER NOT NULL,
    "email" TEXT NOT NULL,
    "mot_de_passe_hash" TEXT,
    "sso_id" TEXT,
    "status" "StatutCompte" NOT NULL DEFAULT 'ACTIF',
    "date_creation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "derniere_connexion" TIMESTAMP(3),

    CONSTRAINT "CompteUtilisateur_pkey" PRIMARY KEY ("id_compte")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id_audit" SERIAL NOT NULL,
    "compte_id" INTEGER,
    "action" TEXT NOT NULL,
    "entite" TEXT NOT NULL,
    "entite_id" INTEGER,
    "ancienne_valeur" TEXT,
    "nouvelle_valeur" TEXT,
    "date_action" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "adresse_ip" TEXT,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id_audit")
);

-- CreateTable
CREATE TABLE "SuperAdmin" (
    "id_superadmin" SERIAL NOT NULL,
    "personne_id" INTEGER NOT NULL,

    CONSTRAINT "SuperAdmin_pkey" PRIMARY KEY ("id_superadmin")
);

-- CreateTable
CREATE TABLE "President" (
    "id_president" SERIAL NOT NULL,
    "personne_id" INTEGER NOT NULL,
    "universite_id" INTEGER NOT NULL,

    CONSTRAINT "President_pkey" PRIMARY KEY ("id_president")
);

-- CreateTable
CREATE TABLE "Doyen" (
    "id_doyen" SERIAL NOT NULL,
    "personne_id" INTEGER NOT NULL,
    "ecole_id" INTEGER NOT NULL,

    CONSTRAINT "Doyen_pkey" PRIMARY KEY ("id_doyen")
);

-- CreateTable
CREATE TABLE "DirecteurPedagogique" (
    "id_dp" SERIAL NOT NULL,
    "personne_id" INTEGER NOT NULL,
    "ecole_id" INTEGER NOT NULL,

    CONSTRAINT "DirecteurPedagogique_pkey" PRIMARY KEY ("id_dp")
);

-- CreateTable
CREATE TABLE "AgentScolarite" (
    "id_agent" SERIAL NOT NULL,
    "personne_id" INTEGER NOT NULL,
    "service_id" INTEGER NOT NULL,

    CONSTRAINT "AgentScolarite_pkey" PRIMARY KEY ("id_agent")
);

-- CreateTable
CREATE TABLE "AgentRH" (
    "id_rh" SERIAL NOT NULL,
    "personne_id" INTEGER NOT NULL,
    "campus_id" INTEGER NOT NULL,

    CONSTRAINT "AgentRH_pkey" PRIMARY KEY ("id_rh")
);

-- CreateTable
CREATE TABLE "AgentFinance" (
    "id_agent_fin" SERIAL NOT NULL,
    "personne_id" INTEGER NOT NULL,
    "campus_id" INTEGER NOT NULL,

    CONSTRAINT "AgentFinance_pkey" PRIMARY KEY ("id_agent_fin")
);

-- CreateTable
CREATE TABLE "Professeur" (
    "id_prof" SERIAL NOT NULL,
    "personne_id" INTEGER NOT NULL,
    "statut" "StatutProf" NOT NULL,
    "type_contrat" "TypeContrat" NOT NULL DEFAULT 'CDI',
    "date_recrutement" DATE,
    "date_fin_contrat" DATE,
    "charge_horaire_min" INTEGER,
    "est_retraite" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Professeur_pkey" PRIMARY KEY ("id_prof")
);

-- CreateTable
CREATE TABLE "ProfDepartement" (
    "prof_id" INTEGER NOT NULL,
    "departement_id" INTEGER NOT NULL,

    CONSTRAINT "ProfDepartement_pkey" PRIMARY KEY ("prof_id","departement_id")
);

-- CreateTable
CREATE TABLE "DirectionDepartement" (
    "departement_id" INTEGER NOT NULL,
    "campus_id" INTEGER NOT NULL,
    "prof_id" INTEGER NOT NULL,
    "date_debut" DATE NOT NULL,
    "date_fin" DATE,
    "document_nomination" TEXT,

    CONSTRAINT "DirectionDepartement_pkey" PRIMARY KEY ("departement_id","campus_id","date_debut")
);

-- CreateTable
CREATE TABLE "ChefFiliere" (
    "filiere_id" INTEGER NOT NULL,
    "campus_id" INTEGER NOT NULL,
    "prof_id" INTEGER NOT NULL,
    "date_debut" DATE NOT NULL,
    "date_fin" DATE,

    CONSTRAINT "ChefFiliere_pkey" PRIMARY KEY ("filiere_id","campus_id","date_debut")
);

-- CreateTable
CREATE TABLE "CoordinateurFiliere" (
    "filiere_id" INTEGER NOT NULL,
    "campus_id" INTEGER NOT NULL,
    "prof_id" INTEGER NOT NULL,
    "date_debut" DATE NOT NULL,
    "date_fin" DATE,

    CONSTRAINT "CoordinateurFiliere_pkey" PRIMARY KEY ("filiere_id","campus_id","date_debut")
);

-- CreateTable
CREATE TABLE "TitreProf" (
    "id_titre" SERIAL NOT NULL,
    "prof_id" INTEGER NOT NULL,
    "type_titre" "TitreAcademique" NOT NULL,

    CONSTRAINT "TitreProf_pkey" PRIMARY KEY ("id_titre")
);

-- CreateTable
CREATE TABLE "Etudiant" (
    "id_etudiant" SERIAL NOT NULL,
    "personne_id" INTEGER NOT NULL,
    "campus_id" INTEGER NOT NULL,
    "code_massar" TEXT,
    "code_apogee" TEXT NOT NULL,
    "bac_serie" TEXT,
    "bac_annee" INTEGER,
    "bac_mention" TEXT,
    "bac_note" DECIMAL(4,2),
    "dernier_diplome" TEXT,
    "annee_reserve" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Etudiant_pkey" PRIMARY KEY ("id_etudiant")
);

-- CreateTable
CREATE TABLE "Bourse" (
    "id_bourse" SERIAL NOT NULL,
    "etudiant_id" INTEGER NOT NULL,
    "annee_id" INTEGER NOT NULL,
    "type_selection" "TypeSelection" NOT NULL,
    "taux" DECIMAL(5,2),
    "decision" "DecisionBourse" NOT NULL DEFAULT 'EN_ATTENTE',

    CONSTRAINT "Bourse_pkey" PRIMARY KEY ("id_bourse")
);

-- CreateTable
CREATE TABLE "TransfertCampus" (
    "id_transfert" SERIAL NOT NULL,
    "etudiant_id" INTEGER NOT NULL,
    "campus_origine_id" INTEGER NOT NULL,
    "campus_destination_id" INTEGER NOT NULL,
    "inscription_origine_id" INTEGER,
    "inscription_dest_id" INTEGER,
    "date_transfert" DATE NOT NULL,
    "historique_conserve" BOOLEAN NOT NULL DEFAULT true,
    "motif" TEXT,
    "approuve_par" INTEGER,

    CONSTRAINT "TransfertCampus_pkey" PRIMARY KEY ("id_transfert")
);

-- CreateTable
CREATE TABLE "Module" (
    "id_module" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "nom" TEXT NOT NULL,

    CONSTRAINT "Module_pkey" PRIMARY KEY ("id_module")
);

-- CreateTable
CREATE TABLE "Element" (
    "id_element" SERIAL NOT NULL,
    "module_id" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "heures_cm" INTEGER NOT NULL DEFAULT 0,
    "heures_td" INTEGER NOT NULL DEFAULT 0,
    "heures_tp" INTEGER NOT NULL DEFAULT 0,
    "taux_horaire" INTEGER,
    "note_eliminatoire" DECIMAL(4,2),
    "max_cc" INTEGER NOT NULL DEFAULT 3,
    "max_tp" INTEGER NOT NULL DEFAULT 5,

    CONSTRAINT "Element_pkey" PRIMARY KEY ("id_element")
);

-- CreateTable
CREATE TABLE "ElementFiliere" (
    "element_id" INTEGER NOT NULL,
    "filiere_id" INTEGER NOT NULL,
    "poids" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "ElementFiliere_pkey" PRIMARY KEY ("element_id","filiere_id")
);

-- CreateTable
CREATE TABLE "PlanEtude" (
    "filiere_id" INTEGER NOT NULL,
    "module_id" INTEGER NOT NULL,
    "semestre" "Semestre" NOT NULL,
    "annee_id" INTEGER NOT NULL,

    CONSTRAINT "PlanEtude_pkey" PRIMARY KEY ("filiere_id","module_id","annee_id")
);

-- CreateTable
CREATE TABLE "Section" (
    "id_section" SERIAL NOT NULL,
    "filiere_id" INTEGER NOT NULL,
    "annee_id" INTEGER NOT NULL,
    "niveau_id" INTEGER NOT NULL,
    "numero" INTEGER NOT NULL,
    "capacite_max" INTEGER,

    CONSTRAINT "Section_pkey" PRIMARY KEY ("id_section")
);

-- CreateTable
CREATE TABLE "Groupe" (
    "id_groupe" SERIAL NOT NULL,
    "section_id" INTEGER NOT NULL,
    "numero" INTEGER NOT NULL,
    "type" "TypeGroupe" NOT NULL DEFAULT 'TD',

    CONSTRAINT "Groupe_pkey" PRIMARY KEY ("id_groupe")
);

-- CreateTable
CREATE TABLE "InscriptionAnnuelle" (
    "id_inscription" SERIAL NOT NULL,
    "etudiant_id" INTEGER NOT NULL,
    "annee_id" INTEGER NOT NULL,
    "filiere_id" INTEGER NOT NULL,
    "niveau_id" INTEGER NOT NULL,
    "groupe_id" INTEGER,
    "status" "StatutInscription" NOT NULL DEFAULT 'EN_ATTENTE',
    "est_redoublant" BOOLEAN NOT NULL DEFAULT false,
    "est_tardive" BOOLEAN NOT NULL DEFAULT false,
    "date_inscription" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InscriptionAnnuelle_pkey" PRIMARY KEY ("id_inscription")
);

-- CreateTable
CREATE TABLE "AffectationEnseignant" (
    "id_affectation" SERIAL NOT NULL,
    "prof_id" INTEGER NOT NULL,
    "element_id" INTEGER NOT NULL,
    "annee_id" INTEGER NOT NULL,
    "section_id" INTEGER,
    "groupe_id" INTEGER,
    "volume_horaire" INTEGER NOT NULL DEFAULT 0,
    "est_validee" BOOLEAN NOT NULL DEFAULT false,
    "date_affectation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AffectationEnseignant_pkey" PRIMARY KEY ("id_affectation")
);

-- CreateTable
CREATE TABLE "Salle" (
    "id_salle" SERIAL NOT NULL,
    "campus_id" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "type" "TypeSalle" NOT NULL,
    "capacite" INTEGER,
    "batiment" TEXT,
    "etage" INTEGER,
    "est_hors_service" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Salle_pkey" PRIMARY KEY ("id_salle")
);

-- CreateTable
CREATE TABLE "CalendrierAcademique" (
    "id_edt" SERIAL NOT NULL,
    "annee_id" INTEGER NOT NULL,
    "filiere_id" INTEGER NOT NULL,
    "niveau_id" INTEGER NOT NULL,
    "est_actif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CalendrierAcademique_pkey" PRIMARY KEY ("id_edt")
);

-- CreateTable
CREATE TABLE "Seance" (
    "id_seance" SERIAL NOT NULL,
    "edt_id" INTEGER NOT NULL,
    "affectation_id" INTEGER NOT NULL,
    "salle_id" INTEGER,
    "jour" "JourSemaine" NOT NULL,
    "heure_debut" TIME NOT NULL,
    "heure_fin" TIME NOT NULL,
    "conflit_salle" BOOLEAN NOT NULL DEFAULT false,
    "conflit_prof" BOOLEAN NOT NULL DEFAULT false,
    "salle_temp" TEXT,

    CONSTRAINT "Seance_pkey" PRIMARY KEY ("id_seance")
);

-- CreateTable
CREATE TABLE "SessionExamen" (
    "id_session" SERIAL NOT NULL,
    "annee_id" INTEGER NOT NULL,
    "type" "TypeSession" NOT NULL,
    "libelle" TEXT NOT NULL,
    "date_debut" DATE,
    "date_fin" DATE,

    CONSTRAINT "SessionExamen_pkey" PRIMARY KEY ("id_session")
);

-- CreateTable
CREATE TABLE "Controle" (
    "id_controle" SERIAL NOT NULL,
    "element_id" INTEGER NOT NULL,
    "session_id" INTEGER NOT NULL,
    "affectation_id" INTEGER,
    "type" "TypeControle" NOT NULL,
    "libelle" TEXT NOT NULL,
    "date_passage" DATE,
    "coefficient" DECIMAL(4,2) NOT NULL DEFAULT 1.0,
    "est_eliminatoire" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Controle_pkey" PRIMARY KEY ("id_controle")
);

-- CreateTable
CREATE TABLE "Note" (
    "id_note" SERIAL NOT NULL,
    "controle_id" INTEGER NOT NULL,
    "etudiant_id" INTEGER NOT NULL,
    "prof_id" INTEGER NOT NULL,
    "valeur" DECIMAL(4,2),
    "est_absent" BOOLEAN NOT NULL DEFAULT false,
    "est_justifie" BOOLEAN NOT NULL DEFAULT false,
    "date_saisie" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "est_validee" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id_note")
);

-- CreateTable
CREATE TABLE "Deliberation" (
    "id_deliberation" SERIAL NOT NULL,
    "campus_id" INTEGER NOT NULL,
    "annee_id" INTEGER NOT NULL,
    "filiere_id" INTEGER NOT NULL,
    "niveau_id" INTEGER NOT NULL,
    "semestre" "Semestre" NOT NULL,
    "date_deliberation" TIMESTAMP(3),
    "pv_contenu" TEXT,
    "est_validee" BOOLEAN NOT NULL DEFAULT false,
    "validee_par" INTEGER,

    CONSTRAINT "Deliberation_pkey" PRIMARY KEY ("id_deliberation")
);

-- CreateTable
CREATE TABLE "MembreJury" (
    "id_membre" SERIAL NOT NULL,
    "deliberation_id" INTEGER NOT NULL,
    "prof_id" INTEGER,
    "dp_id" INTEGER,
    "role" "RoleJury" NOT NULL,

    CONSTRAINT "MembreJury_pkey" PRIMARY KEY ("id_membre")
);

-- CreateTable
CREATE TABLE "Resultat" (
    "id_resultat" SERIAL NOT NULL,
    "etudiant_id" INTEGER NOT NULL,
    "deliberation_id" INTEGER NOT NULL,
    "moyenne_s1" DECIMAL(4,2),
    "moyenne_s2" DECIMAL(4,2),
    "moyenne_annuelle" DECIMAL(4,2),
    "decision" "DecisionJury" NOT NULL,
    "mention" "Mention",
    "est_compense" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Resultat_pkey" PRIMARY KEY ("id_resultat")
);

-- CreateTable
CREATE TABLE "Absence" (
    "id_absence" SERIAL NOT NULL,
    "etudiant_id" INTEGER NOT NULL,
    "element_id" INTEGER,
    "seance_id" INTEGER,
    "date_absence" DATE NOT NULL,
    "est_justifiee" BOOLEAN NOT NULL DEFAULT false,
    "motif" TEXT,
    "justificatif_url" TEXT,

    CONSTRAINT "Absence_pkey" PRIMARY KEY ("id_absence")
);

-- CreateTable
CREATE TABLE "DemandeConge" (
    "id_conge" SERIAL NOT NULL,
    "prof_id" INTEGER NOT NULL,
    "date_debut" DATE NOT NULL,
    "date_fin" DATE NOT NULL,
    "nb_jours" INTEGER NOT NULL,
    "motif" TEXT,
    "statut" "StatutConge" NOT NULL DEFAULT 'SOUMISE',
    "signature_prof" TEXT,
    "signature_directeur" TEXT,
    "signature_rh" TEXT,
    "date_soumission" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approuve_par_dp" INTEGER,
    "valide_par_rh" INTEGER,

    CONSTRAINT "DemandeConge_pkey" PRIMARY KEY ("id_conge")
);

-- CreateTable
CREATE TABLE "AbsenceProf" (
    "id_absence_prof" SERIAL NOT NULL,
    "prof_id" INTEGER NOT NULL,
    "seance_id" INTEGER,
    "date_absence" DATE NOT NULL,
    "est_justifiee" BOOLEAN NOT NULL DEFAULT false,
    "penalite_appliquee" BOOLEAN NOT NULL DEFAULT false,
    "motif" TEXT,

    CONSTRAINT "AbsenceProf_pkey" PRIMARY KEY ("id_absence_prof")
);

-- CreateTable
CREATE TABLE "HeuresEnseignement" (
    "id_heure" SERIAL NOT NULL,
    "prof_id" INTEGER NOT NULL,
    "annee_id" INTEGER NOT NULL,
    "total_cm" INTEGER NOT NULL DEFAULT 0,
    "total_td" INTEGER NOT NULL DEFAULT 0,
    "total_tp" INTEGER NOT NULL DEFAULT 0,
    "total_heures" INTEGER NOT NULL DEFAULT 0,
    "charge_min_atteinte" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "HeuresEnseignement_pkey" PRIMARY KEY ("id_heure")
);

-- CreateTable
CREATE TABLE "DossierFinancier" (
    "id_dossier" SERIAL NOT NULL,
    "etudiant_id" INTEGER NOT NULL,
    "annee_id" INTEGER NOT NULL,
    "bourse_id" INTEGER,
    "montant_total" DECIMAL(10,2) NOT NULL,
    "montant_bourse" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "montant_net" DECIMAL(10,2) NOT NULL,
    "statut" "StatutFinancier" NOT NULL DEFAULT 'EN_ATTENTE',
    "date_creation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DossierFinancier_pkey" PRIMARY KEY ("id_dossier")
);

-- CreateTable
CREATE TABLE "Paiement" (
    "id_paiement" SERIAL NOT NULL,
    "dossier_id" INTEGER NOT NULL,
    "agent_finance_id" INTEGER NOT NULL,
    "montant" DECIMAL(10,2) NOT NULL,
    "date_paiement" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mode_paiement" "ModePaiement" NOT NULL DEFAULT 'CASH',
    "reference" TEXT,
    "recu_url" TEXT,
    "annule" BOOLEAN NOT NULL DEFAULT false,
    "motif_annulation" TEXT,

    CONSTRAINT "Paiement_pkey" PRIMARY KEY ("id_paiement")
);

-- CreateTable
CREATE TABLE "DocumentOfficiel" (
    "id_document" SERIAL NOT NULL,
    "etudiant_id" INTEGER,
    "annee_id" INTEGER,
    "type" "TypeDocument" NOT NULL,
    "numero_document" TEXT NOT NULL,
    "langue" TEXT NOT NULL DEFAULT 'fr',
    "date_generation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "signature_numerique" TEXT,
    "qr_code" TEXT,
    "approuve_par" INTEGER,
    "duree_conservation" "DureeConservation" NOT NULL DEFAULT 'VIE',
    "fichier_url" TEXT,

    CONSTRAINT "DocumentOfficiel_pkey" PRIMARY KEY ("id_document")
);

-- CreateTable
CREATE TABLE "DemandeDocument" (
    "id_demande" SERIAL NOT NULL,
    "etudiant_id" INTEGER NOT NULL,
    "type_document" "TypeDocument" NOT NULL,
    "date_demande" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "statut" "StatusDemandeDoc" NOT NULL DEFAULT 'EN_ATTENTE',
    "traitee_par" INTEGER,

    CONSTRAINT "DemandeDocument_pkey" PRIMARY KEY ("id_demande")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id_notification" SERIAL NOT NULL,
    "destinataire_id" INTEGER NOT NULL,
    "canal" "CanalNotif" NOT NULL,
    "sujet" TEXT NOT NULL,
    "contenu" TEXT NOT NULL,
    "date_envoi" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "est_lue" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id_notification")
);

-- CreateTable
CREATE TABLE "Message" (
    "id_message" SERIAL NOT NULL,
    "expediteur_id" INTEGER NOT NULL,
    "destinataire_id" INTEGER NOT NULL,
    "sujet" TEXT,
    "contenu" TEXT NOT NULL,
    "date_envoi" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "est_lu" BOOLEAN NOT NULL DEFAULT false,
    "piece_jointe_url" TEXT,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id_message")
);

-- CreateIndex
CREATE UNIQUE INDEX "Universite_acronyme_key" ON "Universite"("acronyme");

-- CreateIndex
CREATE INDEX "Campus_universite_id_idx" ON "Campus"("universite_id");

-- CreateIndex
CREATE INDEX "Ecole_universite_id_idx" ON "Ecole"("universite_id");

-- CreateIndex
CREATE UNIQUE INDEX "Departement_code_key" ON "Departement"("code");

-- CreateIndex
CREATE INDEX "Departement_ecole_id_idx" ON "Departement"("ecole_id");

-- CreateIndex
CREATE UNIQUE INDEX "Filiere_code_key" ON "Filiere"("code");

-- CreateIndex
CREATE INDEX "Filiere_departement_id_idx" ON "Filiere"("departement_id");

-- CreateIndex
CREATE UNIQUE INDEX "NiveauEtude_code_key" ON "NiveauEtude"("code");

-- CreateIndex
CREATE UNIQUE INDEX "AnneeUniversitaire_libelle_key" ON "AnneeUniversitaire"("libelle");

-- CreateIndex
CREATE INDEX "Periode_annee_id_idx" ON "Periode"("annee_id");

-- CreateIndex
CREATE UNIQUE INDEX "Personne_cin_key" ON "Personne"("cin");

-- CreateIndex
CREATE UNIQUE INDEX "Personne_passeport_key" ON "Personne"("passeport");

-- CreateIndex
CREATE UNIQUE INDEX "Personne_email_key" ON "Personne"("email");

-- CreateIndex
CREATE UNIQUE INDEX "CompteUtilisateur_personne_id_key" ON "CompteUtilisateur"("personne_id");

-- CreateIndex
CREATE UNIQUE INDEX "CompteUtilisateur_email_key" ON "CompteUtilisateur"("email");

-- CreateIndex
CREATE INDEX "AuditLog_compte_id_idx" ON "AuditLog"("compte_id");

-- CreateIndex
CREATE INDEX "AuditLog_date_action_idx" ON "AuditLog"("date_action");

-- CreateIndex
CREATE INDEX "AuditLog_entite_entite_id_idx" ON "AuditLog"("entite", "entite_id");

-- CreateIndex
CREATE UNIQUE INDEX "SuperAdmin_personne_id_key" ON "SuperAdmin"("personne_id");

-- CreateIndex
CREATE UNIQUE INDEX "President_personne_id_key" ON "President"("personne_id");

-- CreateIndex
CREATE UNIQUE INDEX "Doyen_personne_id_key" ON "Doyen"("personne_id");

-- CreateIndex
CREATE UNIQUE INDEX "DirecteurPedagogique_personne_id_key" ON "DirecteurPedagogique"("personne_id");

-- CreateIndex
CREATE UNIQUE INDEX "AgentScolarite_personne_id_key" ON "AgentScolarite"("personne_id");

-- CreateIndex
CREATE UNIQUE INDEX "AgentRH_personne_id_key" ON "AgentRH"("personne_id");

-- CreateIndex
CREATE UNIQUE INDEX "AgentFinance_personne_id_key" ON "AgentFinance"("personne_id");

-- CreateIndex
CREATE UNIQUE INDEX "Professeur_personne_id_key" ON "Professeur"("personne_id");

-- CreateIndex
CREATE INDEX "DirectionDepartement_prof_id_idx" ON "DirectionDepartement"("prof_id");

-- CreateIndex
CREATE INDEX "ChefFiliere_prof_id_idx" ON "ChefFiliere"("prof_id");

-- CreateIndex
CREATE INDEX "CoordinateurFiliere_prof_id_idx" ON "CoordinateurFiliere"("prof_id");

-- CreateIndex
CREATE INDEX "TitreProf_prof_id_idx" ON "TitreProf"("prof_id");

-- CreateIndex
CREATE UNIQUE INDEX "Etudiant_personne_id_key" ON "Etudiant"("personne_id");

-- CreateIndex
CREATE UNIQUE INDEX "Etudiant_code_massar_key" ON "Etudiant"("code_massar");

-- CreateIndex
CREATE UNIQUE INDEX "Etudiant_code_apogee_key" ON "Etudiant"("code_apogee");

-- CreateIndex
CREATE INDEX "Bourse_etudiant_id_annee_id_idx" ON "Bourse"("etudiant_id", "annee_id");

-- CreateIndex
CREATE INDEX "TransfertCampus_etudiant_id_idx" ON "TransfertCampus"("etudiant_id");

-- CreateIndex
CREATE UNIQUE INDEX "Module_code_key" ON "Module"("code");

-- CreateIndex
CREATE INDEX "Element_module_id_idx" ON "Element"("module_id");

-- CreateIndex
CREATE INDEX "PlanEtude_filiere_id_annee_id_idx" ON "PlanEtude"("filiere_id", "annee_id");

-- CreateIndex
CREATE INDEX "Section_annee_id_filiere_id_niveau_id_idx" ON "Section"("annee_id", "filiere_id", "niveau_id");

-- CreateIndex
CREATE UNIQUE INDEX "Section_filiere_id_annee_id_niveau_id_numero_key" ON "Section"("filiere_id", "annee_id", "niveau_id", "numero");

-- CreateIndex
CREATE INDEX "Groupe_section_id_idx" ON "Groupe"("section_id");

-- CreateIndex
CREATE UNIQUE INDEX "Groupe_section_id_numero_key" ON "Groupe"("section_id", "numero");

-- CreateIndex
CREATE INDEX "InscriptionAnnuelle_annee_id_filiere_id_niveau_id_idx" ON "InscriptionAnnuelle"("annee_id", "filiere_id", "niveau_id");

-- CreateIndex
CREATE INDEX "InscriptionAnnuelle_etudiant_id_status_idx" ON "InscriptionAnnuelle"("etudiant_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "InscriptionAnnuelle_etudiant_id_annee_id_key" ON "InscriptionAnnuelle"("etudiant_id", "annee_id");

-- CreateIndex
CREATE INDEX "AffectationEnseignant_prof_id_annee_id_idx" ON "AffectationEnseignant"("prof_id", "annee_id");

-- CreateIndex
CREATE INDEX "AffectationEnseignant_element_id_annee_id_idx" ON "AffectationEnseignant"("element_id", "annee_id");

-- CreateIndex
CREATE INDEX "Salle_campus_id_type_idx" ON "Salle"("campus_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "CalendrierAcademique_annee_id_filiere_id_niveau_id_key" ON "CalendrierAcademique"("annee_id", "filiere_id", "niveau_id");

-- CreateIndex
CREATE INDEX "Seance_salle_id_jour_heure_debut_idx" ON "Seance"("salle_id", "jour", "heure_debut");

-- CreateIndex
CREATE INDEX "Seance_edt_id_jour_idx" ON "Seance"("edt_id", "jour");

-- CreateIndex
CREATE INDEX "Seance_affectation_id_idx" ON "Seance"("affectation_id");

-- CreateIndex
CREATE UNIQUE INDEX "SessionExamen_annee_id_type_key" ON "SessionExamen"("annee_id", "type");

-- CreateIndex
CREATE INDEX "Controle_element_id_session_id_idx" ON "Controle"("element_id", "session_id");

-- CreateIndex
CREATE INDEX "Controle_session_id_type_idx" ON "Controle"("session_id", "type");

-- CreateIndex
CREATE INDEX "Note_etudiant_id_controle_id_idx" ON "Note"("etudiant_id", "controle_id");

-- CreateIndex
CREATE INDEX "Note_controle_id_est_validee_idx" ON "Note"("controle_id", "est_validee");

-- CreateIndex
CREATE INDEX "Note_prof_id_idx" ON "Note"("prof_id");

-- CreateIndex
CREATE UNIQUE INDEX "Note_controle_id_etudiant_id_key" ON "Note"("controle_id", "etudiant_id");

-- CreateIndex
CREATE INDEX "Deliberation_annee_id_filiere_id_idx" ON "Deliberation"("annee_id", "filiere_id");

-- CreateIndex
CREATE UNIQUE INDEX "Deliberation_annee_id_filiere_id_niveau_id_semestre_key" ON "Deliberation"("annee_id", "filiere_id", "niveau_id", "semestre");

-- CreateIndex
CREATE UNIQUE INDEX "MembreJury_deliberation_id_prof_id_key" ON "MembreJury"("deliberation_id", "prof_id");

-- CreateIndex
CREATE UNIQUE INDEX "MembreJury_deliberation_id_dp_id_key" ON "MembreJury"("deliberation_id", "dp_id");

-- CreateIndex
CREATE INDEX "Resultat_deliberation_id_decision_idx" ON "Resultat"("deliberation_id", "decision");

-- CreateIndex
CREATE UNIQUE INDEX "Resultat_etudiant_id_deliberation_id_key" ON "Resultat"("etudiant_id", "deliberation_id");

-- CreateIndex
CREATE INDEX "Absence_etudiant_id_date_absence_idx" ON "Absence"("etudiant_id", "date_absence");

-- CreateIndex
CREATE INDEX "Absence_seance_id_idx" ON "Absence"("seance_id");

-- CreateIndex
CREATE INDEX "DemandeConge_prof_id_statut_idx" ON "DemandeConge"("prof_id", "statut");

-- CreateIndex
CREATE INDEX "DemandeConge_approuve_par_dp_idx" ON "DemandeConge"("approuve_par_dp");

-- CreateIndex
CREATE INDEX "AbsenceProf_prof_id_date_absence_idx" ON "AbsenceProf"("prof_id", "date_absence");

-- CreateIndex
CREATE UNIQUE INDEX "HeuresEnseignement_prof_id_annee_id_key" ON "HeuresEnseignement"("prof_id", "annee_id");

-- CreateIndex
CREATE UNIQUE INDEX "DossierFinancier_bourse_id_key" ON "DossierFinancier"("bourse_id");

-- CreateIndex
CREATE INDEX "DossierFinancier_annee_id_statut_idx" ON "DossierFinancier"("annee_id", "statut");

-- CreateIndex
CREATE UNIQUE INDEX "DossierFinancier_etudiant_id_annee_id_key" ON "DossierFinancier"("etudiant_id", "annee_id");

-- CreateIndex
CREATE UNIQUE INDEX "Paiement_reference_key" ON "Paiement"("reference");

-- CreateIndex
CREATE INDEX "Paiement_dossier_id_idx" ON "Paiement"("dossier_id");

-- CreateIndex
CREATE INDEX "Paiement_date_paiement_idx" ON "Paiement"("date_paiement");

-- CreateIndex
CREATE INDEX "Paiement_agent_finance_id_idx" ON "Paiement"("agent_finance_id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentOfficiel_numero_document_key" ON "DocumentOfficiel"("numero_document");

-- CreateIndex
CREATE INDEX "DocumentOfficiel_etudiant_id_type_idx" ON "DocumentOfficiel"("etudiant_id", "type");

-- CreateIndex
CREATE INDEX "DemandeDocument_etudiant_id_statut_idx" ON "DemandeDocument"("etudiant_id", "statut");

-- CreateIndex
CREATE INDEX "Notification_destinataire_id_est_lue_idx" ON "Notification"("destinataire_id", "est_lue");

-- CreateIndex
CREATE INDEX "Message_destinataire_id_est_lu_idx" ON "Message"("destinataire_id", "est_lu");

-- CreateIndex
CREATE INDEX "Message_expediteur_id_idx" ON "Message"("expediteur_id");

-- AddForeignKey
ALTER TABLE "Campus" ADD CONSTRAINT "Campus_universite_id_fkey" FOREIGN KEY ("universite_id") REFERENCES "Universite"("id_univ") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ecole" ADD CONSTRAINT "Ecole_universite_id_fkey" FOREIGN KEY ("universite_id") REFERENCES "Universite"("id_univ") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EcoleCampus" ADD CONSTRAINT "EcoleCampus_ecole_id_fkey" FOREIGN KEY ("ecole_id") REFERENCES "Ecole"("id_ecole") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EcoleCampus" ADD CONSTRAINT "EcoleCampus_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("id_campus") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Departement" ADD CONSTRAINT "Departement_ecole_id_fkey" FOREIGN KEY ("ecole_id") REFERENCES "Ecole"("id_ecole") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartementCampus" ADD CONSTRAINT "DepartementCampus_departement_id_fkey" FOREIGN KEY ("departement_id") REFERENCES "Departement"("id_departement") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartementCampus" ADD CONSTRAINT "DepartementCampus_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("id_campus") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Filiere" ADD CONSTRAINT "Filiere_departement_id_fkey" FOREIGN KEY ("departement_id") REFERENCES "Departement"("id_departement") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Laboratoire" ADD CONSTRAINT "Laboratoire_universite_id_fkey" FOREIGN KEY ("universite_id") REFERENCES "Universite"("id_univ") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceScolarite" ADD CONSTRAINT "ServiceScolarite_ecole_id_fkey" FOREIGN KEY ("ecole_id") REFERENCES "Ecole"("id_ecole") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Periode" ADD CONSTRAINT "Periode_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompteUtilisateur" ADD CONSTRAINT "CompteUtilisateur_personne_id_fkey" FOREIGN KEY ("personne_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_compte_id_fkey" FOREIGN KEY ("compte_id") REFERENCES "CompteUtilisateur"("id_compte") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SuperAdmin" ADD CONSTRAINT "SuperAdmin_personne_id_fkey" FOREIGN KEY ("personne_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "President" ADD CONSTRAINT "President_personne_id_fkey" FOREIGN KEY ("personne_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "President" ADD CONSTRAINT "President_universite_id_fkey" FOREIGN KEY ("universite_id") REFERENCES "Universite"("id_univ") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Doyen" ADD CONSTRAINT "Doyen_personne_id_fkey" FOREIGN KEY ("personne_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Doyen" ADD CONSTRAINT "Doyen_ecole_id_fkey" FOREIGN KEY ("ecole_id") REFERENCES "Ecole"("id_ecole") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirecteurPedagogique" ADD CONSTRAINT "DirecteurPedagogique_personne_id_fkey" FOREIGN KEY ("personne_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirecteurPedagogique" ADD CONSTRAINT "DirecteurPedagogique_ecole_id_fkey" FOREIGN KEY ("ecole_id") REFERENCES "Ecole"("id_ecole") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentScolarite" ADD CONSTRAINT "AgentScolarite_personne_id_fkey" FOREIGN KEY ("personne_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentScolarite" ADD CONSTRAINT "AgentScolarite_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "ServiceScolarite"("id_service") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentRH" ADD CONSTRAINT "AgentRH_personne_id_fkey" FOREIGN KEY ("personne_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentRH" ADD CONSTRAINT "AgentRH_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("id_campus") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentFinance" ADD CONSTRAINT "AgentFinance_personne_id_fkey" FOREIGN KEY ("personne_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentFinance" ADD CONSTRAINT "AgentFinance_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("id_campus") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Professeur" ADD CONSTRAINT "Professeur_personne_id_fkey" FOREIGN KEY ("personne_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfDepartement" ADD CONSTRAINT "ProfDepartement_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfDepartement" ADD CONSTRAINT "ProfDepartement_departement_id_fkey" FOREIGN KEY ("departement_id") REFERENCES "Departement"("id_departement") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectionDepartement" ADD CONSTRAINT "DirectionDepartement_departement_id_fkey" FOREIGN KEY ("departement_id") REFERENCES "Departement"("id_departement") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectionDepartement" ADD CONSTRAINT "DirectionDepartement_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("id_campus") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectionDepartement" ADD CONSTRAINT "DirectionDepartement_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChefFiliere" ADD CONSTRAINT "ChefFiliere_filiere_id_fkey" FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChefFiliere" ADD CONSTRAINT "ChefFiliere_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("id_campus") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChefFiliere" ADD CONSTRAINT "ChefFiliere_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoordinateurFiliere" ADD CONSTRAINT "CoordinateurFiliere_filiere_id_fkey" FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoordinateurFiliere" ADD CONSTRAINT "CoordinateurFiliere_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("id_campus") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoordinateurFiliere" ADD CONSTRAINT "CoordinateurFiliere_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TitreProf" ADD CONSTRAINT "TitreProf_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Etudiant" ADD CONSTRAINT "Etudiant_personne_id_fkey" FOREIGN KEY ("personne_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Etudiant" ADD CONSTRAINT "Etudiant_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("id_campus") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bourse" ADD CONSTRAINT "Bourse_etudiant_id_fkey" FOREIGN KEY ("etudiant_id") REFERENCES "Etudiant"("id_etudiant") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bourse" ADD CONSTRAINT "Bourse_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransfertCampus" ADD CONSTRAINT "TransfertCampus_etudiant_id_fkey" FOREIGN KEY ("etudiant_id") REFERENCES "Etudiant"("id_etudiant") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Element" ADD CONSTRAINT "Element_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "Module"("id_module") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ElementFiliere" ADD CONSTRAINT "ElementFiliere_element_id_fkey" FOREIGN KEY ("element_id") REFERENCES "Element"("id_element") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ElementFiliere" ADD CONSTRAINT "ElementFiliere_filiere_id_fkey" FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanEtude" ADD CONSTRAINT "PlanEtude_filiere_id_fkey" FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanEtude" ADD CONSTRAINT "PlanEtude_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "Module"("id_module") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanEtude" ADD CONSTRAINT "PlanEtude_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Section" ADD CONSTRAINT "Section_filiere_id_fkey" FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Section" ADD CONSTRAINT "Section_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Section" ADD CONSTRAINT "Section_niveau_id_fkey" FOREIGN KEY ("niveau_id") REFERENCES "NiveauEtude"("id_niveau") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Groupe" ADD CONSTRAINT "Groupe_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "Section"("id_section") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InscriptionAnnuelle" ADD CONSTRAINT "InscriptionAnnuelle_etudiant_id_fkey" FOREIGN KEY ("etudiant_id") REFERENCES "Etudiant"("id_etudiant") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InscriptionAnnuelle" ADD CONSTRAINT "InscriptionAnnuelle_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InscriptionAnnuelle" ADD CONSTRAINT "InscriptionAnnuelle_filiere_id_fkey" FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InscriptionAnnuelle" ADD CONSTRAINT "InscriptionAnnuelle_niveau_id_fkey" FOREIGN KEY ("niveau_id") REFERENCES "NiveauEtude"("id_niveau") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InscriptionAnnuelle" ADD CONSTRAINT "InscriptionAnnuelle_groupe_id_fkey" FOREIGN KEY ("groupe_id") REFERENCES "Groupe"("id_groupe") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AffectationEnseignant" ADD CONSTRAINT "AffectationEnseignant_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AffectationEnseignant" ADD CONSTRAINT "AffectationEnseignant_element_id_fkey" FOREIGN KEY ("element_id") REFERENCES "Element"("id_element") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AffectationEnseignant" ADD CONSTRAINT "AffectationEnseignant_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AffectationEnseignant" ADD CONSTRAINT "AffectationEnseignant_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "Section"("id_section") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AffectationEnseignant" ADD CONSTRAINT "AffectationEnseignant_groupe_id_fkey" FOREIGN KEY ("groupe_id") REFERENCES "Groupe"("id_groupe") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Salle" ADD CONSTRAINT "Salle_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("id_campus") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendrierAcademique" ADD CONSTRAINT "CalendrierAcademique_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendrierAcademique" ADD CONSTRAINT "CalendrierAcademique_filiere_id_fkey" FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendrierAcademique" ADD CONSTRAINT "CalendrierAcademique_niveau_id_fkey" FOREIGN KEY ("niveau_id") REFERENCES "NiveauEtude"("id_niveau") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seance" ADD CONSTRAINT "Seance_edt_id_fkey" FOREIGN KEY ("edt_id") REFERENCES "CalendrierAcademique"("id_edt") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seance" ADD CONSTRAINT "Seance_affectation_id_fkey" FOREIGN KEY ("affectation_id") REFERENCES "AffectationEnseignant"("id_affectation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seance" ADD CONSTRAINT "Seance_salle_id_fkey" FOREIGN KEY ("salle_id") REFERENCES "Salle"("id_salle") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionExamen" ADD CONSTRAINT "SessionExamen_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Controle" ADD CONSTRAINT "Controle_element_id_fkey" FOREIGN KEY ("element_id") REFERENCES "Element"("id_element") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Controle" ADD CONSTRAINT "Controle_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "SessionExamen"("id_session") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Controle" ADD CONSTRAINT "Controle_affectation_id_fkey" FOREIGN KEY ("affectation_id") REFERENCES "AffectationEnseignant"("id_affectation") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_controle_id_fkey" FOREIGN KEY ("controle_id") REFERENCES "Controle"("id_controle") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_etudiant_id_fkey" FOREIGN KEY ("etudiant_id") REFERENCES "Etudiant"("id_etudiant") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deliberation" ADD CONSTRAINT "Deliberation_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deliberation" ADD CONSTRAINT "Deliberation_filiere_id_fkey" FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deliberation" ADD CONSTRAINT "Deliberation_niveau_id_fkey" FOREIGN KEY ("niveau_id") REFERENCES "NiveauEtude"("id_niveau") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deliberation" ADD CONSTRAINT "Deliberation_validee_par_fkey" FOREIGN KEY ("validee_par") REFERENCES "DirecteurPedagogique"("id_dp") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deliberation" ADD CONSTRAINT "Deliberation_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "Campus"("id_campus") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MembreJury" ADD CONSTRAINT "MembreJury_deliberation_id_fkey" FOREIGN KEY ("deliberation_id") REFERENCES "Deliberation"("id_deliberation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MembreJury" ADD CONSTRAINT "MembreJury_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MembreJury" ADD CONSTRAINT "MembreJury_dp_id_fkey" FOREIGN KEY ("dp_id") REFERENCES "DirecteurPedagogique"("id_dp") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resultat" ADD CONSTRAINT "Resultat_etudiant_id_fkey" FOREIGN KEY ("etudiant_id") REFERENCES "Etudiant"("id_etudiant") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resultat" ADD CONSTRAINT "Resultat_deliberation_id_fkey" FOREIGN KEY ("deliberation_id") REFERENCES "Deliberation"("id_deliberation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Absence" ADD CONSTRAINT "Absence_etudiant_id_fkey" FOREIGN KEY ("etudiant_id") REFERENCES "Etudiant"("id_etudiant") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Absence" ADD CONSTRAINT "Absence_element_id_fkey" FOREIGN KEY ("element_id") REFERENCES "Element"("id_element") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Absence" ADD CONSTRAINT "Absence_seance_id_fkey" FOREIGN KEY ("seance_id") REFERENCES "Seance"("id_seance") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemandeConge" ADD CONSTRAINT "DemandeConge_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemandeConge" ADD CONSTRAINT "DemandeConge_approuve_par_dp_fkey" FOREIGN KEY ("approuve_par_dp") REFERENCES "DirecteurPedagogique"("id_dp") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemandeConge" ADD CONSTRAINT "DemandeConge_valide_par_rh_fkey" FOREIGN KEY ("valide_par_rh") REFERENCES "AgentRH"("id_rh") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AbsenceProf" ADD CONSTRAINT "AbsenceProf_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AbsenceProf" ADD CONSTRAINT "AbsenceProf_seance_id_fkey" FOREIGN KEY ("seance_id") REFERENCES "Seance"("id_seance") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HeuresEnseignement" ADD CONSTRAINT "HeuresEnseignement_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HeuresEnseignement" ADD CONSTRAINT "HeuresEnseignement_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierFinancier" ADD CONSTRAINT "DossierFinancier_etudiant_id_fkey" FOREIGN KEY ("etudiant_id") REFERENCES "Etudiant"("id_etudiant") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierFinancier" ADD CONSTRAINT "DossierFinancier_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierFinancier" ADD CONSTRAINT "DossierFinancier_bourse_id_fkey" FOREIGN KEY ("bourse_id") REFERENCES "Bourse"("id_bourse") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paiement" ADD CONSTRAINT "Paiement_dossier_id_fkey" FOREIGN KEY ("dossier_id") REFERENCES "DossierFinancier"("id_dossier") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paiement" ADD CONSTRAINT "Paiement_agent_finance_id_fkey" FOREIGN KEY ("agent_finance_id") REFERENCES "AgentFinance"("id_agent_fin") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentOfficiel" ADD CONSTRAINT "DocumentOfficiel_etudiant_id_fkey" FOREIGN KEY ("etudiant_id") REFERENCES "Etudiant"("id_etudiant") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentOfficiel" ADD CONSTRAINT "DocumentOfficiel_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentOfficiel" ADD CONSTRAINT "DocumentOfficiel_approuve_par_fkey" FOREIGN KEY ("approuve_par") REFERENCES "DirecteurPedagogique"("id_dp") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemandeDocument" ADD CONSTRAINT "DemandeDocument_etudiant_id_fkey" FOREIGN KEY ("etudiant_id") REFERENCES "Etudiant"("id_etudiant") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemandeDocument" ADD CONSTRAINT "DemandeDocument_traitee_par_fkey" FOREIGN KEY ("traitee_par") REFERENCES "AgentScolarite"("id_agent") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_destinataire_id_fkey" FOREIGN KEY ("destinataire_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_expediteur_id_fkey" FOREIGN KEY ("expediteur_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_destinataire_id_fkey" FOREIGN KEY ("destinataire_id") REFERENCES "Personne"("id_personne") ON DELETE RESTRICT ON UPDATE CASCADE;
