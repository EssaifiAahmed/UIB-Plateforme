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
const path = __importStar(require("path"));
const dotenv_1 = require("dotenv");
(0, dotenv_1.config)({ path: path.join(__dirname, '../../apps/api/.env.development') });
const adapter = new adapter_pg_1.PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new client_1.PrismaClient({ adapter });
async function main() {
    console.log('🔍 Testing DossierCandidature table columns...');
    try {
        const columns = await prisma.$queryRaw `
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'DossierCandidature'
    `;
        console.log('Columns in DossierCandidature:', columns);
    }
    catch (err) {
        console.error('Error fetching columns:', err);
    }
    try {
        console.log('🔍 Testing queryRaw from admission.service...');
        const result = await prisma.$queryRaw `
      SELECT
        id_dossier,
        decision_bourse,
        taux_bourse,
        diploma_type,
        note_regionale,
        note_nationale,
        note_bac_total,
        notes_s1,
        notes_s2,
        notes_s3,
        notes_s4,
        notes_s5,
        notes_s6,
        justificatif_bourse_url
      FROM "DossierCandidature"
      LIMIT 1
    `;
        console.log('Sample row from query:', result);
    }
    catch (err) {
        console.error('Error running select query:', err);
    }
}
main().finally(() => prisma.$disconnect());
