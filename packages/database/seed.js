"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const adapter_pg_1 = require("@prisma/adapter-pg");
const bcrypt = __importStar(require("bcryptjs"));
const path = __importStar(require("path"));
const dotenv_1 = require("dotenv");
(0, dotenv_1.config)({ path: path.join(__dirname, '../../apps/api/.env.development') });
const adapter = new adapter_pg_1.PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new client_1.PrismaClient({ adapter });
async function main() {
    console.log('🌱 Seeding UIB - Université Internationale Bleu...\n');
    const hash = await bcrypt.hash('password123', 10);
    // ==== UNIVERSITÉ ====
    console.log('🏛️  Université...');
    const univ = await prisma.universite.create({
        data: { nom_complet: 'Université Internationale Bleu', acronyme: 'UIB', statut: 'SEMI_PUBLIC' },
    });
    // ==== CAMPUS ====
    console.log('🏫 Campus...');
    const campusMohammedia = await prisma.campus.create({
        data: { universite_id: univ.id_univ, nom: 'Campus Mohammedia - Siège', ville: 'Mohammedia', adresse: 'MH6V+RGJ, Mohammédia', est_principal: true },
    });
    const campusEssaouira = await prisma.campus.create({
        data: { universite_id: univ.id_univ, nom: 'Campus Essaouira - Annexe', ville: 'Essaouira', adresse: 'R9F6+9F3, Essaouira', est_principal: false },
    });
    // ==== ÉCOLES ====
    console.log('🏛️  Écoles...');
    const ecoleSante = await prisma.ecole.create({
        data: { universite_id: univ.id_univ, nom: 'Ecole Suptech Santé', type: 'ECOLE' },
    });
    const ecoleEnv = await prisma.ecole.create({
        data: { universite_id: univ.id_univ, nom: 'Ecole Suptech Environnement', type: 'ECOLE' },
    });
    const ecoleInfo = await prisma.ecole.create({
        data: { universite_id: univ.id_univ, nom: 'Ecole Suptech Informatique', type: 'ECOLE' },
    });
    await prisma.ecoleCampus.createMany({
        data: [
            { ecole_id: ecoleSante.id_ecole, campus_id: campusMohammedia.id_campus },
            { ecole_id: ecoleSante.id_ecole, campus_id: campusEssaouira.id_campus },
            { ecole_id: ecoleEnv.id_ecole, campus_id: campusMohammedia.id_campus },
            { ecole_id: ecoleEnv.id_ecole, campus_id: campusEssaouira.id_campus },
            { ecole_id: ecoleInfo.id_ecole, campus_id: campusMohammedia.id_campus },
        ],
    });
    // ==== SERVICE SCOLARITÉ ====
    const serviceSante = await prisma.serviceScolarite.create({
        data: { ecole_id: ecoleSante.id_ecole, nom: 'Service Scolarité - Suptech Santé' },
    });
    // ==== DÉPARTEMENTS ====
    console.log('🏢 Départements...');
    const deptBiomedical = await prisma.departement.create({
        data: { ecole_id: ecoleSante.id_ecole, nom: 'Département Génie Biomédical', code: 'GBM' },
    });
    const deptInfirmerie = await prisma.departement.create({
        data: { ecole_id: ecoleSante.id_ecole, nom: 'Département Sciences Infirmières', code: 'INF' },
    });
    const deptBiotech = await prisma.departement.create({
        data: { ecole_id: ecoleSante.id_ecole, nom: 'Département Biotechnologie', code: 'BIO' },
    });
    const deptIndustriel = await prisma.departement.create({
        data: { ecole_id: ecoleEnv.id_ecole, nom: 'Département Sciences Industrielles', code: 'IND' },
    });
    const deptMgt = await prisma.departement.create({
        data: { ecole_id: ecoleEnv.id_ecole, nom: 'Département Management et Gestion', code: 'MGT' },
    });
    const deptIA = await prisma.departement.create({
        data: { ecole_id: ecoleInfo.id_ecole, nom: 'Département Informatique et IA', code: 'INFO-IA' },
    });
    await prisma.departementCampus.createMany({
        data: [
            { departement_id: deptBiomedical.id_departement, campus_id: campusMohammedia.id_campus },
            { departement_id: deptInfirmerie.id_departement, campus_id: campusMohammedia.id_campus },
            { departement_id: deptBiotech.id_departement, campus_id: campusMohammedia.id_campus },
            { departement_id: deptIndustriel.id_departement, campus_id: campusEssaouira.id_campus },
            { departement_id: deptMgt.id_departement, campus_id: campusMohammedia.id_campus },
            { departement_id: deptIA.id_departement, campus_id: campusMohammedia.id_campus },
        ],
    });
    // ==== FILIÈRES ====
    console.log('📖 Filières...');
    const filieres = await Promise.all([
        prisma.filiere.create({ data: { departement_id: deptBiomedical.id_departement, nom: 'Licence Maintenance Médicale', code: 'LIC-MM', type: 'LICENCE', duree_annees: 3, capacite_max: 60 } }),
        prisma.filiere.create({ data: { departement_id: deptInfirmerie.id_departement, nom: 'Licence Infirmier Polyvalent', code: 'LIC-IP', type: 'LICENCE', duree_annees: 3, capacite_max: 80 } }),
        prisma.filiere.create({ data: { departement_id: deptIndustriel.id_departement, nom: 'Licence en Génie Industriel', code: 'LIC-GI', type: 'LICENCE', duree_annees: 3, capacite_max: 60 } }),
        prisma.filiere.create({ data: { departement_id: deptIA.id_departement, nom: 'Licence en Informatique Décisionnelle', code: 'LIC-IDES', type: 'LICENCE', duree_annees: 3, capacite_max: 60 } }),
    ]);
    const [fLicMM, fLicIP, fLicGI] = filieres;
    console.log(`   ✅ ${filieres.length} filières créées`);
    // ==== NIVEAUX ====
    console.log('📊 Niveaux...');
    const niv1 = await prisma.niveauEtude.create({ data: { code: 'AN1', nom: 'Première Année', nb_semestres: 2 } });
    const niv2 = await prisma.niveauEtude.create({ data: { code: 'AN2', nom: 'Deuxième Année', nb_semestres: 2 } });
    // ==== ANNÉE UNIVERSITAIRE ====
    console.log('📅 Année Universitaire...');
    const annee = await prisma.anneeUniversitaire.create({
        data: {
            libelle: '2025-2026',
            date_debut: new Date('2025-09-15'),
            date_fin: new Date('2026-06-30'),
            est_active: true,
            periodes: {
                create: [
                    { nom: 'Semestre 1', type: 'S1', date_debut: new Date('2025-09-15'), date_fin: new Date('2026-01-31') },
                    { nom: 'Semestre 2', type: 'S2', date_debut: new Date('2026-02-15'), date_fin: new Date('2026-06-30') },
                ],
            },
        },
    });
    // ==== HELPER: create personne + compte ====
    const createUser = async (data) => {
        const p = await prisma.personne.create({
            data: {
                nom: data.nom,
                prenom: data.prenom,
                cin: data.cin,
                email_academique: data.email,
                telephone: data.tel,
                sexe: data.sexe,
                nationalite: 'Marocaine',
                date_naissance: new Date(data.dob),
            },
        });
        await prisma.compteUtilisateur.create({
            data: {
                personne_id: p.id_personne,
                email_connexion: data.email,
                mot_de_passe_hash: hash,
                role_principal: data.role ?? 'PERSONNEL',
            },
        });
        return p;
    };
    // ==== UTILISATEURS & RÔLES ====
    console.log('\n👤 Utilisateurs & Rôles...');
    const pSA = await createUser({ nom: 'Alaoui', prenom: 'Youssef', cin: 'BE100001', email: 'superadmin@uib.ma', tel: '+212600000001', sexe: 'M', dob: '1980-01-15' });
    await prisma.superAdmin.create({ data: { personne_id: pSA.id_personne } });
    console.log(`   ✅ SuperAdmin: ${pSA.prenom} ${pSA.nom}`);
    const pPR = await createUser({ nom: 'Benali', prenom: 'Mohammed', cin: 'AB100002', email: 'president@uib.ma', tel: '+212600000002', sexe: 'M', dob: '1965-03-20' });
    await prisma.president.create({ data: { personne_id: pPR.id_personne, universite_id: univ.id_univ } });
    console.log(`   ✅ Président: ${pPR.prenom} ${pPR.nom}`);
    const pDPSante = await createUser({ nom: 'Cherkaoui', prenom: 'Fatima', cin: 'CD100003', email: 'dp.sante@uib.ma', tel: '+212600000003', sexe: 'F', dob: '1975-07-10' });
    await prisma.directeurPedagogique.create({ data: { personne_id: pDPSante.id_personne, ecole_id: ecoleSante.id_ecole, campus_id: campusMohammedia.id_campus } });
    console.log(`   ✅ Directeur Pédagogique Santé: ${pDPSante.prenom} ${pDPSante.nom}`);
    const pDPSanteEssaouira = await createUser({ nom: 'Ait', prenom: 'Driss', cin: 'CD100014', email: 'dp.sante.essaouira@uib.ma', tel: '+212600000014', sexe: 'M', dob: '1979-06-18' });
    await prisma.directeurPedagogique.create({ data: { personne_id: pDPSanteEssaouira.id_personne, ecole_id: ecoleSante.id_ecole, campus_id: campusEssaouira.id_campus } });
    console.log(`   ✅ Directeur Pédagogique Santé Essaouira: ${pDPSanteEssaouira.prenom} ${pDPSanteEssaouira.nom}`);
    const pDPEnv = await createUser({ nom: 'Alami', prenom: 'Ahmed', cin: 'CD100012', email: 'dp.envi@uib.ma', tel: '+212600000012', sexe: 'M', dob: '1980-05-12' });
    await prisma.directeurPedagogique.create({ data: { personne_id: pDPEnv.id_personne, ecole_id: ecoleEnv.id_ecole, campus_id: campusMohammedia.id_campus } });
    console.log(`   ✅ Directeur Pédagogique Environnement: ${pDPEnv.prenom} ${pDPEnv.nom}`);
    const pDPEnvEssaouira = await createUser({ nom: 'El-Hassan', prenom: 'Youssef', cin: 'CD100015', email: 'dp.envi.essaouira@uib.ma', tel: '+212600000015', sexe: 'M', dob: '1981-02-08' });
    await prisma.directeurPedagogique.create({ data: { personne_id: pDPEnvEssaouira.id_personne, ecole_id: ecoleEnv.id_ecole, campus_id: campusEssaouira.id_campus } });
    console.log(`   ✅ Directeur Pédagogique Environnement Essaouira: ${pDPEnvEssaouira.prenom} ${pDPEnvEssaouira.nom}`);
    const pDPInfo = await createUser({ nom: 'Kamal', prenom: 'Yassine', cin: 'CD100013', email: 'dp.info@uib.ma', tel: '+212600000013', sexe: 'M', dob: '1982-09-25' });
    await prisma.directeurPedagogique.create({ data: { personne_id: pDPInfo.id_personne, ecole_id: ecoleInfo.id_ecole, campus_id: campusMohammedia.id_campus } });
    console.log(`   ✅ Directeur Pédagogique Informatique: ${pDPInfo.prenom} ${pDPInfo.nom}`);
    const pAS = await createUser({ nom: 'Idrissi', prenom: 'Salma', cin: 'EF100004', email: 'scolarite@uib.ma', tel: '+212600000004', sexe: 'F', dob: '1990-05-22' });
    await prisma.agentScolarite.create({ data: { personne_id: pAS.id_personne, service_id: serviceSante.id_service } });
    console.log(`   ✅ Agent Scolarité: ${pAS.prenom} ${pAS.nom}`);
    const pRH = await createUser({ nom: 'Tazi', prenom: 'Omar', cin: 'GH100005', email: 'rh@uib.ma', tel: '+212600000005', sexe: 'M', dob: '1985-11-30' });
    await prisma.agentRH.create({ data: { personne_id: pRH.id_personne, campus_id: campusMohammedia.id_campus } });
    console.log(`   ✅ Agent RH: ${pRH.prenom} ${pRH.nom}`);
    const pFIN = await createUser({ nom: 'Moussaoui', prenom: 'Khadija', cin: 'IJ100006', email: 'finance@uib.ma', tel: '+212600000006', sexe: 'F', dob: '1988-02-14' });
    const agentFin = await prisma.agentFinance.create({ data: { personne_id: pFIN.id_personne, campus_id: campusMohammedia.id_campus } });
    console.log(`   ✅ Agent Finance: ${pFIN.prenom} ${pFIN.nom}`);
    const pP1 = await createUser({ nom: 'El Mansouri', prenom: 'Hassan', cin: 'KL100007', email: 'prof1@uib.ma', tel: '+212600000007', sexe: 'M', dob: '1978-09-05', role: 'PROFESSEUR' });
    const prof1 = await prisma.professeur.create({ data: { personne_id: pP1.id_personne, statut: 'PERMANENT', type_contrat: 'CDI', date_recrutement: new Date('2010-09-01'), charge_horaire_min: 180, ecole_id: ecoleSante.id_ecole, campus_id: campusMohammedia.id_campus } });
    await prisma.profDepartement.create({ data: { prof_id: prof1.id_prof, departement_id: deptBiomedical.id_departement } });
    await prisma.titreProf.create({ data: { prof_id: prof1.id_prof, type_titre: 'DOCTORAT' } });
    console.log(`   ✅ Prof PERMANENT: ${pP1.prenom} ${pP1.nom}`);
    const pP2 = await createUser({ nom: 'Benhaddou', prenom: 'Aicha', cin: 'MN100008', email: 'prof2@uib.ma', tel: '+212600000008', sexe: 'F', dob: '1990-04-18', role: 'PROFESSEUR' });
    const prof2 = await prisma.professeur.create({ data: { personne_id: pP2.id_personne, statut: 'VACATAIRE', type_contrat: 'CDD_2_ANS', date_recrutement: new Date('2023-09-01'), date_fin_contrat: new Date('2025-08-31'), ecole_id: ecoleSante.id_ecole, campus_id: campusMohammedia.id_campus } });
    await prisma.profDepartement.create({ data: { prof_id: prof2.id_prof, departement_id: deptInfirmerie.id_departement } });
    console.log(`   ✅ Prof VACATAIRE: ${pP2.prenom} ${pP2.nom}`);
    // ==== ÉTUDIANTS ====
    console.log('\n🎒 Étudiants...');
    const pE1 = await createUser({ nom: 'Rochdi', prenom: 'Amine', cin: 'OP100009', email: 'etudiant1@uib.ma', tel: '+212600000009', sexe: 'M', dob: '2003-06-12', role: 'ETUDIANT' });
    const etud1 = await prisma.etudiant.create({ data: { personne_id: pE1.id_personne, campus_id: campusMohammedia.id_campus, code_apogee: 'UIB-2025-001', code_massar: 'UIB001', bac_serie: 'SVT', bac_annee: 2023, bac_mention: 'Très Bien', bac_note: 18.50 } });
    await prisma.inscriptionAnnuelle.create({ data: { etudiant_id: etud1.id_etudiant, annee_id: annee.id_annee, filiere_id: fLicMM.id_filiere, niveau_id: niv1.id_niveau, status: 'ACTIVE' } });
    console.log(`   ✅ ${pE1.prenom} ${pE1.nom} → ${fLicMM.code}`);
    const pE2 = await createUser({ nom: 'Berrada', prenom: 'Nadia', cin: 'QR100010', email: 'etudiant2@uib.ma', tel: '+212600000010', sexe: 'F', dob: '2002-11-28', role: 'ETUDIANT' });
    const etud2 = await prisma.etudiant.create({ data: { personne_id: pE2.id_personne, campus_id: campusMohammedia.id_campus, code_apogee: 'UIB-2025-002', code_massar: 'UIB002', bac_serie: 'Sciences Physiques', bac_annee: 2022, bac_mention: 'Bien', bac_note: 15.75 } });
    await prisma.inscriptionAnnuelle.create({ data: { etudiant_id: etud2.id_etudiant, annee_id: annee.id_annee, filiere_id: fLicIP.id_filiere, niveau_id: niv1.id_niveau, status: 'ACTIVE' } });
    console.log(`   ✅ ${pE2.prenom} ${pE2.nom} → ${fLicIP.code}`);
    const pE3 = await createUser({ nom: 'Saidi', prenom: 'Karim', cin: 'ST100011', email: 'etudiant3@uib.ma', tel: '+212600000011', sexe: 'M', dob: '2001-03-07', role: 'ETUDIANT' });
    const etud3 = await prisma.etudiant.create({ data: { personne_id: pE3.id_personne, campus_id: campusEssaouira.id_campus, code_apogee: 'UIB-2025-003', code_massar: 'UIB003', bac_serie: 'SVT', bac_annee: 2021, bac_mention: 'Assez Bien', bac_note: 13.20 } });
    await prisma.inscriptionAnnuelle.create({ data: { etudiant_id: etud3.id_etudiant, annee_id: annee.id_annee, filiere_id: fLicGI.id_filiere, niveau_id: niv2.id_niveau, status: 'ACTIVE' } });
    console.log(`   ✅ ${pE3.prenom} ${pE3.nom} → ${fLicGI.code}`);
    // ==== CANDIDAT CASCADE MULTI-ÉCOLES ====
    const pCascade = await createUser({ nom: 'El-Azhari', prenom: 'Youssef', cin: 'CS100001', email: 'candidat.cascade.essaouira@uib.ma', tel: '+212600000101', sexe: 'M', dob: '2004-01-20', role: 'CANDIDAT' });
    const candidatCascade = await prisma.candidat.create({ data: { personne_id: pCascade.id_personne } });
    const dossierCascade = await prisma.dossierCandidature.create({
        data: {
            candidat_id: candidatCascade.id_candidat,
            campus_id: campusEssaouira.id_campus,
            ecole_id: ecoleSante.id_ecole,
            statut: 'SOUMIS',
            demande_bourse: false,
            date_soumission: new Date(),
        },
    });
    await prisma.voeuCandidature.createMany({
        data: [
            { dossier_id: dossierCascade.id_dossier, filiere_id: fLicMM.id_filiere, ordre: 1, statut: 'EN_ATTENTE' },
            { dossier_id: dossierCascade.id_dossier, filiere_id: fLicGI.id_filiere, ordre: 2, statut: 'EN_ATTENTE' },
        ],
    });
    console.log(`   ✅ Candidat cascade Essaouira: ${pCascade.prenom} ${pCascade.nom}`);
    // ==== DOSSIERS FINANCIERS ====
    console.log('\n💰 Dossiers Financiers...');
    const dos1 = await prisma.dossierFinancier.create({ data: { etudiant_id: etud1.id_etudiant, annee_id: annee.id_annee, montant_total: 35000, montant_bourse: 0, montant_net: 35000, statut: 'PARTIELLEMENT_PAYE' } });
    await prisma.paiement.create({ data: { dossier_id: dos1.id_dossier, agent_finance_id: agentFin.id_agent_fin, montant: 17500, mode_paiement: 'VIREMENT', reference: 'VIR-UIB-001' } });
    console.log('   ✅ Dossiers financiers créés');
    // ==== MODULES & ÉLÉMENTS ====
    console.log('\n📚 Modules & Éléments...');
    const modBio = await prisma.module.create({ data: { code: 'MOD-BIO', nom: 'Biologie Médicale' } });
    const elemBio1 = await prisma.element.create({ data: { module_id: modBio.id_module, code: 'ELEM-BIO1', nom: 'Biologie Cellulaire', heures_cm: 25, heures_tp: 15 } });
    // ==== AFFECTATIONS ====
    const aff1 = await prisma.affectationEnseignant.create({ data: { prof_id: prof1.id_prof, element_id: elemBio1.id_element, annee_id: annee.id_annee, volume_horaire: 40 } });
    // ==== CALENDRIER & SÉANCES ====
    console.log('📅 Séances...');
    const edt = await prisma.calendrierAcademique.create({ data: { annee_id: annee.id_annee, filiere_id: fLicMM.id_filiere, niveau_id: niv1.id_niveau } });
    const salle1 = await prisma.salle.create({ data: { campus_id: campusMohammedia.id_campus, nom: 'Amphi A', type: 'AMPHI', capacite: 100 } });
    const now = new Date();
    const h8 = new Date(new Date(now).setHours(8, 0, 0, 0));
    const h10 = new Date(new Date(now).setHours(10, 0, 0, 0));
    await prisma.seance.create({
        data: {
            edt_id: edt.id_edt,
            affectation_id: aff1.id_affectation,
            salle_id: salle1.id_salle,
            jour: 'LUNDI',
            heure_debut: h8,
            heure_fin: h10,
        },
    });
    // ==== ÉVALUATIONS & NOTES ====
    console.log('📝 Notes & Résultats...');
    const session = await prisma.sessionExamen.create({ data: { annee_id: annee.id_annee, type: 'NORMALE', libelle: 'Session Normale Janvier' } });
    const ctrlCC = await prisma.controle.create({ data: { element_id: elemBio1.id_element, session_id: session.id_session, type: 'CONTROLE_CONTINU', libelle: 'CC1', coefficient: 1.0 } });
    const ctrlTP = await prisma.controle.create({ data: { element_id: elemBio1.id_element, session_id: session.id_session, type: 'TP_NOTE', libelle: 'TP1', coefficient: 1.0 } });
    const ctrlExam = await prisma.controle.create({ data: { element_id: elemBio1.id_element, session_id: session.id_session, type: 'EXAMEN_NORMAL', libelle: 'Examen Final', coefficient: 1.0 } });
    await prisma.note.create({ data: { etudiant_id: etud1.id_etudiant, controle_id: ctrlCC.id_controle, prof_id: prof1.id_prof, valeur: 14 } });
    await prisma.note.create({ data: { etudiant_id: etud1.id_etudiant, controle_id: ctrlTP.id_controle, prof_id: prof1.id_prof, valeur: 16 } });
    await prisma.note.create({ data: { etudiant_id: etud1.id_etudiant, controle_id: ctrlExam.id_controle, prof_id: prof1.id_prof, valeur: 12 } });
    console.log('   ✅ Notes créées');
    // ==== RÉSUMÉ ====
    console.log('\n✨ ============================================');
    console.log('   SEEDING UIB TERMINÉ AVEC SUCCÈS !');
    console.log('   ============================================');
    console.log('   • 1 Université, 2 Campus, 3 Écoles');
    console.log('   • 6 Départements, 4 Filières');
    console.log('   • 1 Année Universitaire 2025-2026');
    console.log('   • Utilisateurs de test créés avec DPs par école et campus');
    console.log('\n🔑 Mot de passe par défaut: password123');
    console.log('   dp.sante@uib.ma | dp.sante.essaouira@uib.ma | dp.envi@uib.ma | dp.envi.essaouira@uib.ma | dp.info@uib.ma');
    console.log('   candidat.cascade.essaouira@uib.ma');
    console.log('   superadmin@uib.ma | president@uib.ma');
    console.log('   scolarite@uib.ma | rh@uib.ma | finance@uib.ma');
    console.log('   prof1@uib.ma | prof2@uib.ma');
    console.log('   etudiant1@uib.ma | etudiant2@uib.ma | etudiant3@uib.ma');
}
main()
    .catch(async (e) => {
    console.error('\n❌ Erreur de seeding:', e);
    await prisma.$disconnect();
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
