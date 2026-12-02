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
    console.log('🚀 Démarrage du script d\'ajout de données de test et de configuration...\n');
    const hash = await bcrypt.hash('password123', 10);
    // ==== 1. CAMPUS ET ÉCOLES ====
    const campusMohammedia = await prisma.campus.findFirst({ where: { nom: { contains: 'Mohammedia' } } });
    const campusEssaouira = await prisma.campus.findFirst({ where: { nom: { contains: 'Essaouira' } } });
    if (!campusMohammedia || !campusEssaouira) {
        throw new Error('Campus Mohammedia ou Essaouira introuvable !');
    }
    const ecoleSante = await prisma.ecole.findFirst({ where: { nom: { contains: 'Santé' } } });
    const ecoleEnv = await prisma.ecole.findFirst({ where: { nom: { contains: 'Environnement' } } });
    const ecoleInfo = await prisma.ecole.findFirst({ where: { nom: { contains: 'Informatique' } } });
    if (!ecoleSante || !ecoleEnv || !ecoleInfo) {
        throw new Error('Une ou plusieurs écoles sont introuvables !');
    }
    // ==== 2. NOUVEAU DP POUR ECOLE SANTE SUR CAMPUS ESSAOUIRA ====
    console.log('👤 Configuration du Directeur Pédagogique pour Suptech Santé - Campus Essaouira...');
    const dpEmailEssaouira = 'dp.sante.essaouira@uib.ma';
    const existingDpEssaouira = await prisma.directeurPedagogique.findUnique({
        where: {
            ecole_id_campus_id: {
                ecole_id: ecoleSante.id_ecole,
                campus_id: campusEssaouira.id_campus,
            },
        },
    });
    if (!existingDpEssaouira) {
        const pDPEssaouira = await prisma.personne.create({
            data: {
                nom: 'Ait',
                prenom: 'Driss',
                cin: 'CD100014',
                email_academique: dpEmailEssaouira,
                telephone: '+212600000014',
                sexe: 'M',
                nationalite: 'Marocaine',
                date_naissance: new Date('1978-12-04'),
            },
        });
        await prisma.compteUtilisateur.create({
            data: {
                personne_id: pDPEssaouira.id_personne,
                email_connexion: dpEmailEssaouira,
                mot_de_passe_hash: hash,
                role_principal: 'PERSONNEL',
            },
        });
        await prisma.directeurPedagogique.create({
            data: {
                personne_id: pDPEssaouira.id_personne,
                ecole_id: ecoleSante.id_ecole,
                campus_id: campusEssaouira.id_campus,
            },
        });
        console.log(`   ✅ DP Essaouira créé avec succès : Driss Ait (${dpEmailEssaouira})`);
    }
    else {
        console.log(`   ℹ️ Le DP Santé pour Campus Essaouira existe déjà.`);
    }
    // ==== 2.4. NOUVEAU DP POUR ECOLE ENVIRONNEMENT SUR CAMPUS ESSAOUIRA ====
    console.log('👤 Configuration du Directeur Pédagogique pour Suptech Environnement - Campus Essaouira...');
    const dpEmailEnvEssaouira = 'dp.envi.essaouira@uib.ma';
    const existingDpEnvEssaouira = await prisma.directeurPedagogique.findUnique({
        where: {
            ecole_id_campus_id: {
                ecole_id: ecoleEnv.id_ecole,
                campus_id: campusEssaouira.id_campus,
            },
        },
    });
    if (!existingDpEnvEssaouira) {
        const pDPEnvEssaouira = await prisma.personne.create({
            data: {
                nom: 'El-Hassan',
                prenom: 'Youssef',
                cin: 'CD100015',
                email_academique: dpEmailEnvEssaouira,
                telephone: '+212600000015',
                sexe: 'M',
                nationalite: 'Marocaine',
                date_naissance: new Date('1980-04-12'),
            },
        });
        await prisma.compteUtilisateur.create({
            data: {
                personne_id: pDPEnvEssaouira.id_personne,
                email_connexion: dpEmailEnvEssaouira,
                mot_de_passe_hash: hash,
                role_principal: 'PERSONNEL',
            },
        });
        await prisma.directeurPedagogique.create({
            data: {
                personne_id: pDPEnvEssaouira.id_personne,
                ecole_id: ecoleEnv.id_ecole,
                campus_id: campusEssaouira.id_campus,
            },
        });
        console.log(`   ✅ DP Environnement Essaouira créé avec succès : Youssef El-Hassan (${dpEmailEnvEssaouira})`);
    }
    else {
        console.log(`   ℹ️ Le DP Environnement pour Campus Essaouira existe déjà.`);
    }
    // ==== 2.5. MISE À JOUR ET CRÉATION DES PROFESSEURS PAR CAMPUS ====
    console.log('\n👤 Configuration et création des professeurs par campus...');
    // S'assurer que prof1 et prof2 ont le campus Mohammedia, ou les créer s'ils n'existent pas
    const p1 = await prisma.personne.findUnique({ where: { email_academique: 'prof1@uib.ma' } });
    if (p1) {
        await prisma.professeur.updateMany({
            where: { personne_id: p1.id_personne, campus_id: null },
            data: { campus_id: campusMohammedia.id_campus }
        });
        console.log('   ✅ Professeur 1 rattaché au Campus Mohammedia.');
    }
    else {
        const pP1 = await prisma.personne.create({
            data: {
                nom: 'El Mansouri',
                prenom: 'Hassan',
                cin: 'KL100007',
                email_academique: 'prof1@uib.ma',
                telephone: '+212600000007',
                sexe: 'M',
                nationalite: 'Marocaine',
                date_naissance: new Date('1978-09-05'),
            }
        });
        await prisma.compteUtilisateur.create({
            data: {
                personne_id: pP1.id_personne,
                email_connexion: 'prof1@uib.ma',
                mot_de_passe_hash: hash,
                role_principal: 'PROFESSEUR',
            }
        });
        const prof1 = await prisma.professeur.create({
            data: {
                personne_id: pP1.id_personne,
                statut: 'PERMANENT',
                type_contrat: 'CDI',
                date_recrutement: new Date('2010-09-01'),
                charge_horaire_min: 180,
                ecole_id: ecoleSante.id_ecole,
                campus_id: campusMohammedia.id_campus
            }
        });
        const deptBiomedical = await prisma.departement.findFirst({ where: { code: 'GBM' } });
        if (deptBiomedical) {
            await prisma.profDepartement.create({ data: { prof_id: prof1.id_prof, departement_id: deptBiomedical.id_departement } });
        }
        await prisma.titreProf.create({ data: { prof_id: prof1.id_prof, type_titre: 'DOCTORAT' } });
        console.log('   ✅ Professeur 1 créé pour Campus Mohammedia.');
    }
    const p2 = await prisma.personne.findUnique({ where: { email_academique: 'prof2@uib.ma' } });
    if (p2) {
        await prisma.professeur.updateMany({
            where: { personne_id: p2.id_personne, campus_id: null },
            data: { campus_id: campusMohammedia.id_campus }
        });
        console.log('   ✅ Professeur 2 rattaché au Campus Mohammedia.');
    }
    else {
        const pP2 = await prisma.personne.create({
            data: {
                nom: 'Benhaddou',
                prenom: 'Aicha',
                cin: 'MN100008',
                email_academique: 'prof2@uib.ma',
                telephone: '+212600000008',
                sexe: 'F',
                nationalite: 'Marocaine',
                date_naissance: new Date('1990-04-18'),
            }
        });
        await prisma.compteUtilisateur.create({
            data: {
                personne_id: pP2.id_personne,
                email_connexion: 'prof2@uib.ma',
                mot_de_passe_hash: hash,
                role_principal: 'PROFESSEUR',
            }
        });
        const prof2 = await prisma.professeur.create({
            data: {
                personne_id: pP2.id_personne,
                statut: 'VACATAIRE',
                type_contrat: 'CDD_2_ANS',
                date_recrutement: new Date('2023-09-01'),
                date_fin_contrat: new Date('2025-08-31'),
                ecole_id: ecoleSante.id_ecole,
                campus_id: campusMohammedia.id_campus
            }
        });
        const deptInfirmerie = await prisma.departement.findFirst({ where: { code: 'INF' } });
        if (deptInfirmerie) {
            await prisma.profDepartement.create({ data: { prof_id: prof2.id_prof, departement_id: deptInfirmerie.id_departement } });
        }
        console.log('   ✅ Professeur 2 créé pour Campus Mohammedia.');
    }
    // Créer prof3 pour Essaouira
    const prof3Email = 'prof3@uib.ma';
    const existingProf3 = await prisma.personne.findUnique({ where: { email_academique: prof3Email } });
    if (!existingProf3) {
        const pP3 = await prisma.personne.create({
            data: {
                nom: 'El Moutawakil',
                prenom: 'Fatima-Zahra',
                cin: 'KL100015',
                email_academique: prof3Email,
                telephone: '+212600000015',
                sexe: 'F',
                nationalite: 'Marocaine',
                date_naissance: new Date('1985-02-14'),
            }
        });
        await prisma.compteUtilisateur.create({
            data: {
                personne_id: pP3.id_personne,
                email_connexion: prof3Email,
                mot_de_passe_hash: hash,
                role_principal: 'PROFESSEUR',
            }
        });
        const prof3 = await prisma.professeur.create({
            data: {
                personne_id: pP3.id_personne,
                statut: 'PERMANENT',
                type_contrat: 'CDI',
                date_recrutement: new Date('2020-09-01'),
                charge_horaire_min: 180,
                ecole_id: ecoleSante.id_ecole,
                campus_id: campusEssaouira.id_campus
            }
        });
        const deptBiomedical = await prisma.departement.findFirst({ where: { code: 'GBM' } });
        if (deptBiomedical) {
            await prisma.profDepartement.create({ data: { prof_id: prof3.id_prof, departement_id: deptBiomedical.id_departement } });
        }
        await prisma.titreProf.create({ data: { prof_id: prof3.id_prof, type_titre: 'DOCTORAT' } });
        console.log(`   ✅ Professeur 3 créé pour Campus Essaouira : Fatima-Zahra El Moutawakil (${prof3Email})`);
    }
    else {
        console.log(`   ℹ️ Le professeur 3 existe déjà.`);
    }
    // Créer prof4 pour Essaouira
    const prof4Email = 'prof4@uib.ma';
    const existingProf4 = await prisma.personne.findUnique({ where: { email_academique: prof4Email } });
    if (!existingProf4) {
        const pP4 = await prisma.personne.create({
            data: {
                nom: 'Boutaleb',
                prenom: 'Karim',
                cin: 'KL100016',
                email_academique: prof4Email,
                telephone: '+212600000016',
                sexe: 'M',
                nationalite: 'Marocaine',
                date_naissance: new Date('1988-11-20'),
            }
        });
        await prisma.compteUtilisateur.create({
            data: {
                personne_id: pP4.id_personne,
                email_connexion: prof4Email,
                mot_de_passe_hash: hash,
                role_principal: 'PROFESSEUR',
            }
        });
        const prof4 = await prisma.professeur.create({
            data: {
                personne_id: pP4.id_personne,
                statut: 'VACATAIRE',
                type_contrat: 'CDD_2_ANS',
                date_recrutement: new Date('2024-09-01'),
                date_fin_contrat: new Date('2026-08-31'),
                ecole_id: ecoleSante.id_ecole,
                campus_id: campusEssaouira.id_campus
            }
        });
        const deptInfirmerie = await prisma.departement.findFirst({ where: { code: 'INF' } });
        if (deptInfirmerie) {
            await prisma.profDepartement.create({ data: { prof_id: prof4.id_prof, departement_id: deptInfirmerie.id_departement } });
        }
        console.log(`   ✅ Professeur 4 créé pour Campus Essaouira : Karim Boutaleb (${prof4Email})`);
    }
    else {
        console.log(`   ℹ️ Le professeur 4 existe déjà.`);
    }
    // S'assurer que l'école Suptech Santé est bien associée au Campus Essaouira dans EcoleCampus
    const existingEcoleCampus = await prisma.ecoleCampus.findUnique({
        where: {
            ecole_id_campus_id: {
                ecole_id: ecoleSante.id_ecole,
                campus_id: campusEssaouira.id_campus,
            },
        },
    });
    if (!existingEcoleCampus) {
        await prisma.ecoleCampus.create({
            data: {
                ecole_id: ecoleSante.id_ecole,
                campus_id: campusEssaouira.id_campus,
            },
        });
        console.log(`   ✅ Ecole Suptech Santé associée au Campus Essaouira dans EcoleCampus.`);
    }
    // ==== 3. RÉCUPÉRATION DU CONTEXTE (ANNÉE, NIVEAU, FILIÈRES) ====
    let annee = await prisma.anneeUniversitaire.findFirst({ where: { est_active: true } });
    if (!annee) {
        annee = await prisma.anneeUniversitaire.findFirst();
    }
    let niveau = await prisma.niveauEtude.findFirst({ where: { code: 'AN1' } });
    if (!niveau) {
        niveau = await prisma.niveauEtude.findFirst({ where: { code: 'N1' } });
    }
    if (!niveau) {
        niveau = await prisma.niveauEtude.findFirst();
    }
    if (!annee || !niveau) {
        throw new Error('Année académique active ou Niveau d\'étude introuvable !');
    }
    let fLicMM = await prisma.filiere.findFirst({ where: { code: 'LIC-MM' } });
    if (!fLicMM) {
        fLicMM = await prisma.filiere.findFirst({ where: { code: 'STS-L-MM' } });
    }
    let fLicIP = await prisma.filiere.findFirst({ where: { code: 'LIC-IP' } });
    if (!fLicIP) {
        fLicIP = await prisma.filiere.findFirst({ where: { code: 'STS-L-LIP' } });
    }
    let fLicGI = await prisma.filiere.findFirst({ where: { code: 'LIC-GI' } });
    if (!fLicGI) {
        fLicGI = await prisma.filiere.findFirst({ where: { code: 'STS-L-LGIH' } });
    }
    let fLicIDES = await prisma.filiere.findFirst({ where: { code: 'LIC-IDES' } });
    if (!fLicIDES) {
        fLicIDES = await prisma.filiere.findFirst({ where: { code: 'STS-L-LIDSED' } });
    }
    if (!fLicMM || !fLicIP || !fLicGI || !fLicIDES) {
        throw new Error('Une ou plusieurs filières (LIC-MM/STS-L-MM, LIC-IP/STS-L-LIP, LIC-GI/STS-L-LGIH, LIC-IDES/STS-L-LIDSED) sont introuvables !');
    }
    // ==== Helper pour créer un étudiant complet ====
    const createTestStudent = async (data) => {
        const existing = await prisma.etudiant.findFirst({
            where: {
                OR: [
                    { code_apogee: data.apogee },
                    { code_massar: data.massar },
                ],
            },
        });
        if (existing) {
            console.log(`   ℹ️ Étudiant ${data.prenom} ${data.nom} déjà existant.`);
            return;
        }
        const p = await prisma.personne.create({
            data: {
                nom: data.nom,
                prenom: data.prenom,
                cin: data.cin,
                email_academique: data.email,
                telephone: '+212611111111',
                sexe: 'M',
                nationalite: 'Marocaine',
                date_naissance: new Date('2004-01-01'),
            },
        });
        await prisma.compteUtilisateur.create({
            data: {
                personne_id: p.id_personne,
                email_connexion: data.email,
                mot_de_passe_hash: hash,
                role_principal: 'ETUDIANT',
            },
        });
        const etud = await prisma.etudiant.create({
            data: {
                personne_id: p.id_personne,
                campus_id: data.campus_id,
                code_apogee: data.apogee,
                code_massar: data.massar,
                bac_serie: 'SVT',
                bac_annee: 2023,
                bac_mention: 'Bien',
                bac_note: data.note,
            },
        });
        await prisma.inscriptionAnnuelle.create({
            data: {
                etudiant_id: etud.id_etudiant,
                annee_id: annee.id_annee,
                filiere_id: data.filiere_id,
                niveau_id: niveau.id_niveau,
                status: 'ACTIVE',
            },
        });
        console.log(`   ✅ Étudiant créé : ${data.prenom} ${data.nom} (${data.email})`);
    };
    // ==== 4. CRÉATION DES 9 ÉTUDIANTS (3 PAR ÉCOLE) ====
    console.log('\n🎒 Création des étudiants par école...');
    // 4.1. École Santé
    console.log('   🔹 École Santé :');
    await createTestStudent({ nom: 'Amraoui', prenom: 'Leila', cin: 'EE100001', email: 'student.sante1@uib.ma', apogee: 'UIB-2025-101', massar: 'UIB101', note: 17.50, filiere_id: fLicMM.id_filiere, campus_id: campusMohammedia.id_campus });
    await createTestStudent({ nom: 'Jabri', prenom: 'Omar', cin: 'EE100002', email: 'student.sante2@uib.ma', apogee: 'UIB-2025-102', massar: 'UIB102', note: 16.20, filiere_id: fLicIP.id_filiere, campus_id: campusMohammedia.id_campus });
    await createTestStudent({ nom: 'Sabiri', prenom: 'Ghita', cin: 'EE100003', email: 'student.sante3@uib.ma', apogee: 'UIB-2025-103', massar: 'UIB103', note: 15.80, filiere_id: fLicMM.id_filiere, campus_id: campusEssaouira.id_campus });
    // 4.2. École Environnement
    console.log('   🔹 École Environnement :');
    await createTestStudent({ nom: 'Naciri', prenom: 'Youssef', cin: 'EE100004', email: 'student.envi1@uib.ma', apogee: 'UIB-2025-104', massar: 'UIB104', note: 14.80, filiere_id: fLicGI.id_filiere, campus_id: campusMohammedia.id_campus });
    await createTestStudent({ nom: 'Bennis', prenom: 'Kenza', cin: 'EE100005', email: 'student.envi2@uib.ma', apogee: 'UIB-2025-105', massar: 'UIB105', note: 15.30, filiere_id: fLicGI.id_filiere, campus_id: campusMohammedia.id_campus });
    await createTestStudent({ nom: 'El Alami', prenom: 'Salma', cin: 'EE100006', email: 'student.envi3@uib.ma', apogee: 'UIB-2025-106', massar: 'UIB106', note: 16.10, filiere_id: fLicGI.id_filiere, campus_id: campusMohammedia.id_campus });
    // 4.3. École Informatique
    console.log('   🔹 École Informatique :');
    await createTestStudent({ nom: 'Radi', prenom: 'Ali', cin: 'EE100007', email: 'student.info1@uib.ma', apogee: 'UIB-2025-107', massar: 'UIB107', note: 18.20, filiere_id: fLicIDES.id_filiere, campus_id: campusMohammedia.id_campus });
    await createTestStudent({ nom: 'Filali', prenom: 'Hamza', cin: 'EE100008', email: 'student.info2@uib.ma', apogee: 'UIB-2025-108', massar: 'UIB108', note: 15.90, filiere_id: fLicIDES.id_filiere, campus_id: campusMohammedia.id_campus });
    await createTestStudent({ nom: 'Mansouri', prenom: 'Merieme', cin: 'EE100009', email: 'student.info3@uib.ma', apogee: 'UIB-2025-109', massar: 'UIB109', note: 17.10, filiere_id: fLicIDES.id_filiere, campus_id: campusMohammedia.id_campus });
    // ==== 5. CRÉATION DE 3 DOSSIERS DE CANDIDATURES À ADMETTRE (POUR LES TESTS) ====
    console.log('\n📂 Création des dossiers de candidatures pour tests d\'admission...');
    const createTestCandidateAndDossier = async (data) => {
        // Vérifier si le candidat existe déjà
        let compte = await prisma.compteUtilisateur.findUnique({
            where: { email_connexion: data.email },
            include: { personne: { include: { candidat: true } } },
        });
        if (compte && compte.personne.candidat) {
            console.log(`   ℹ️ Candidat ${data.prenom} ${data.nom} déjà existant.`);
            return;
        }
        const p = await prisma.personne.create({
            data: {
                nom: data.nom,
                prenom: data.prenom,
                cin: data.cin,
                email_personnel: data.email,
                telephone: '+212622222222',
                sexe: 'M',
                nationalite: 'Marocaine',
                date_naissance: new Date('2005-06-15'),
            },
        });
        await prisma.compteUtilisateur.create({
            data: {
                personne_id: p.id_personne,
                email_connexion: data.email,
                mot_de_passe_hash: hash,
                role_principal: 'CANDIDAT',
            },
        });
        const candidat = await prisma.candidat.create({
            data: {
                personne_id: p.id_personne,
            },
        });
        const dossier = await prisma.dossierCandidature.create({
            data: {
                candidat_id: candidat.id_candidat,
                campus_id: data.campus_id,
                ecole_id: data.ecole_id,
                statut: 'SOUMIS',
                date_soumission: new Date(),
            },
        });
        for (const voeu of data.voeux) {
            await prisma.voeuCandidature.create({
                data: {
                    dossier_id: dossier.id_dossier,
                    filiere_id: voeu.filiere_id,
                    ordre: voeu.ordre,
                    statut: 'EN_ATTENTE',
                },
            });
        }
        console.log(`   ✅ Dossier Candidat créé : ${data.prenom} ${data.nom} (${data.email}) avec ${data.voeux.length} vœux.`);
    };
    // Dossier Case A : Candidat appliquant pour Ecole Suptech Santé sur Campus Essaouira (Pour tester le nouveau DP d'Essaouira)
    console.log('   🔹 Dossier A (Campus Essaouira - Suptech Santé) :');
    await createTestCandidateAndDossier({
        email: 'candidat.essaouira@uib.ma',
        nom: 'Ben',
        prenom: 'Sara',
        cin: 'EF200001',
        campus_id: campusEssaouira.id_campus,
        ecole_id: ecoleSante.id_ecole,
        voeux: [
            { filiere_id: fLicMM.id_filiere, ordre: 1 },
        ],
    });
    // Dossier Case B : Candidat appliquant avec choix multiples pour tester la cascade séquentielle de refus
    // Choix 1 : Suptech Santé (fLicMM)
    // Choix 2 : Suptech Informatique (fLicIDES)
    console.log('   🔹 Dossier B (Choix multiples - Cascade séquentielle) :');
    await createTestCandidateAndDossier({
        email: 'candidat.cascade@uib.ma',
        nom: 'Tahiri',
        prenom: 'Anas',
        cin: 'EF200002',
        campus_id: campusMohammedia.id_campus,
        ecole_id: ecoleSante.id_ecole,
        voeux: [
            { filiere_id: fLicMM.id_filiere, ordre: 1 },
            { filiere_id: fLicIDES.id_filiere, ordre: 2 },
        ],
    });
    // Dossier Case C : Candidat appliquant pour Ecole Environnement (LIC-GI)
    console.log('   🔹 Dossier C (Suptech Environnement) :');
    await createTestCandidateAndDossier({
        email: 'candidat.envi@uib.ma',
        nom: 'Filali',
        prenom: 'Zineb',
        cin: 'EF200003',
        campus_id: campusMohammedia.id_campus,
        ecole_id: ecoleEnv.id_ecole,
        voeux: [
            { filiere_id: fLicGI.id_filiere, ordre: 1 },
        ],
    });
    // Dossier Case D : Candidat appliquant avec choix multiples sur Campus Essaouira
    // Choix 1 : Suptech Santé Essaouira (fLicMM)
    // Choix 2 : Suptech Environnement Essaouira (fLicGI)
    console.log('   🔹 Dossier D (Choix multiples - Campus Essaouira) :');
    await createTestCandidateAndDossier({
        email: 'candidat.cascade.essaouira@uib.ma',
        nom: 'El-Azhari',
        prenom: 'Youssef',
        cin: 'EF200004',
        campus_id: campusEssaouira.id_campus,
        ecole_id: ecoleSante.id_ecole,
        voeux: [
            { filiere_id: fLicMM.id_filiere, ordre: 1 },
            { filiere_id: fLicGI.id_filiere, ordre: 2 },
        ],
    });
    console.log('\n✨ Insertion de l\'ensemble des données de test terminée avec succès !');
}
main()
    .catch(async (e) => {
    console.error('\n❌ Erreur pendant l\'ajout des données de test:', e);
    await prisma.$disconnect();
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
