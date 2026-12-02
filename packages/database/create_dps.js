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
    console.log('🚀 Démarrage de la création et de la migration des comptes de directeurs pédagogiques...\n');
    const hash = await bcrypt.hash('password123', 10);
    // 1. Recherche du Campus Principal
    const campus = await prisma.campus.findFirst({
        where: { nom: { contains: 'Mohammedia' } },
    });
    if (!campus) {
        throw new Error("Campus principal 'Mohammedia' introuvable !");
    }
    console.log(`🏫 Campus trouvé : ${campus.nom} (ID: ${campus.id_campus})`);
    // 2. Recherche des Écoles
    const ecoleSante = await prisma.ecole.findFirst({ where: { nom: { contains: 'Santé' } } });
    const ecoleEnv = await prisma.ecole.findFirst({ where: { nom: { contains: 'Environnement' } } });
    const ecoleInfo = await prisma.ecole.findFirst({ where: { nom: { contains: 'Informatique' } } });
    if (!ecoleSante || !ecoleEnv || !ecoleInfo) {
        throw new Error("Une ou plusieurs écoles sont introuvables !");
    }
    console.log(`🏛️  Écoles trouvées :`);
    console.log(`   - Santé (ID: ${ecoleSante.id_ecole})`);
    console.log(`   - Environnement (ID: ${ecoleEnv.id_ecole})`);
    console.log(`   - Informatique (ID: ${ecoleInfo.id_ecole})`);
    // Helper pour créer un compte utilisateur s'il n'existe pas
    const getOrCreateDP = async (data) => {
        // Vérifier s'il y a déjà un DP pour cette école et ce campus (Contrainte unique)
        const existingDP = await prisma.directeurPedagogique.findUnique({
            where: {
                ecole_id_campus_id: {
                    ecole_id: data.ecole_id,
                    campus_id: data.campus_id,
                },
            },
            include: {
                personne: {
                    include: {
                        compte: true,
                    },
                },
            },
        });
        if (existingDP) {
            console.log(`   ℹ️ DP existant pour l'école #${data.ecole_id} : ${existingDP.personne.prenom} ${existingDP.personne.nom}`);
            // Si l'adresse email est différente (ex: l'ancien dp@uib.ma), on met à jour vers le nouvel email propre
            const currentEmail = existingDP.personne.compte?.email_connexion;
            if (currentEmail !== data.email) {
                console.log(`      🔄 Mise à jour de l'email de ${currentEmail} vers ${data.email}...`);
                await prisma.compteUtilisateur.update({
                    where: { personne_id: existingDP.personne_id },
                    data: { email_connexion: data.email, mot_de_passe_hash: hash },
                });
                await prisma.personne.update({
                    where: { id_personne: existingDP.personne_id },
                    data: { email_academique: data.email },
                });
                console.log(`      ✅ Email mis à jour avec succès.`);
            }
            return existingDP.personne;
        }
        // Si aucun DP n'existe, on vérifie si la personne existe déjà par email
        let personne = await prisma.personne.findFirst({
            where: {
                OR: [
                    { email_academique: data.email },
                    { email_personnel: data.email },
                ],
            },
        });
        if (!personne) {
            console.log(`      🆕 Création d'une nouvelle personne : ${data.prenom} ${data.nom}...`);
            personne = await prisma.personne.create({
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
        }
        // S'assurer qu'il y a un compte utilisateur
        const compte = await prisma.compteUtilisateur.findUnique({
            where: { personne_id: personne.id_personne },
        });
        if (!compte) {
            console.log(`      🆕 Création du compte utilisateur pour ${data.email}...`);
            await prisma.compteUtilisateur.create({
                data: {
                    personne_id: personne.id_personne,
                    email_connexion: data.email,
                    mot_de_passe_hash: hash,
                    role_principal: 'PERSONNEL',
                },
            });
        }
        // Créer la relation DirecteurPedagogique
        console.log(`      🆕 Création de l'affectation Directeur Pédagogique...`);
        await prisma.directeurPedagogique.create({
            data: {
                personne_id: personne.id_personne,
                ecole_id: data.ecole_id,
                campus_id: data.campus_id,
            },
        });
        console.log(`   ✅ DP créé avec succès : ${data.prenom} ${data.nom} (${data.email})`);
        return personne;
    };
    // 3. Traitement des 3 directeurs pédagogiques
    console.log('\n👤 Traitement des comptes directeurs pédagogiques...');
    // 3.1. Suptech Santé
    await getOrCreateDP({
        nom: 'Cherkaoui',
        prenom: 'Fatima',
        cin: 'CD100003',
        email: 'dp.sante@uib.ma',
        tel: '+212600000003',
        sexe: 'F',
        dob: '1975-07-10',
        ecole_id: ecoleSante.id_ecole,
        campus_id: campus.id_campus,
    });
    // 3.2. Suptech Environnement
    await getOrCreateDP({
        nom: 'Alami',
        prenom: 'Ahmed',
        cin: 'CD100012',
        email: 'dp.envi@uib.ma',
        tel: '+212600000012',
        sexe: 'M',
        dob: '1980-05-12',
        ecole_id: ecoleEnv.id_ecole,
        campus_id: campus.id_campus,
    });
    // 3.3. Suptech Informatique
    await getOrCreateDP({
        nom: 'Kamal',
        prenom: 'Yassine',
        cin: 'CD100013',
        email: 'dp.info@uib.ma',
        tel: '+212600000013',
        sexe: 'M',
        dob: '1982-09-25',
        ecole_id: ecoleInfo.id_ecole,
        campus_id: campus.id_campus,
    });
    console.log('\n✨ Migration et configuration des comptes DP terminées !');
}
main()
    .catch(async (e) => {
    console.error('\n❌ Erreur pendant la création des DPs:', e);
    await prisma.$disconnect();
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
