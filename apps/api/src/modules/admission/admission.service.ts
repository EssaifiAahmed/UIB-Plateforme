import { Injectable, NotFoundException, BadRequestException, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { StatutCandidature } from "@prisma/client";
import { SubmitDossierDto } from "./dto/submit-dossier.dto";
import { SaveAdmissionDraftDto } from "./dto/save-admission-draft.dto";
import {
  extractLevelNumberFromNiveau,
  getFiliereTypeFromNiveau,
  isNiveauCompatibleWithFiliereType,
} from "../../common/academic-cycle";
import { autoAssignSections } from "../../common/auto-section-assignment";
import { readFile } from "fs/promises";
import { extname, resolve, sep } from "path";
import ExcelJS from "exceljs";
import { PIECES_BOURSE, creerZip, nomZipDossier, piecesDossier } from "./dossier-export";
import {
  DIPLOME_BAC, MASSAR_HORS_SYSTEME, REGIONS_MAROC, TYPES_BOURSE, formatAnneeUniversitaire, pieceIdentiteAttendue, trouverProvince, validerSaisieCandidat,
} from "../ministere/ministere.rules";
import { buildAdmissionReceiptPdf } from "./admission-receipt-pdf.helper";

/** Types de formation ouverts selon le dernier diplôme obtenu. */
const TYPES_FORMATION_PAR_NIVEAU: Record<string, string[]> = {
  bac: ["LICENCE", "INGENIERIE"],
  "bac+2": ["LICENCE", "INGENIERIE"],
  "bac+3": ["MASTER", "INGENIERIE"],
  "bac+4": ["MASTER", "INGENIERIE"],
  "bac+5": ["DOCTORAT"],
};
/** Niveaux dont le dernier diplôme est saisi dans les champs « bac3 » (diplôme supérieur). */
const NIVEAUX_SUPERIEURS = ["bac+3", "bac+4", "bac+5"];

const SITUATIONS_FAMILIALES =["Célibataire", "Marié(e)", "Divorcé(e)", "Veuf(ve)"];

@Injectable()
export class AdmissionService {
  private readonly logger = new Logger(AdmissionService.name);
  private readonly sidiBennourSuptechSanteCodes = new Set([
    "STS-L-LIDSED",
    "STS-L-LIDE-S",
    "STS-L-LGIH",
    "STS-L-LGILH",
    "STS-L-LSG",
    "STE-L-QHSE",
    "STS-L-QHSE",
  ]);

  constructor(private prisma: PrismaService) {}

  private normalizeLabel(value?: string | null) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  private isSanteSchool(name?: string | null) {
    return this.normalizeLabel(name).includes("sante");
  }

  private isEnvironmentSchool(name?: string | null) {
    return this.normalizeLabel(name).includes("environnement");
  }

  private isEssaouiraCampus(name?: string | null) {
    return this.normalizeLabel(name).includes("essaouira");
  }

  private isSidiBennourCampus(name?: string | null) {
    return this.normalizeLabel(name).includes("sidi bennour");
  }

  private isAllowedSidiBennourFormation(filiere: { code?: string | null; nom?: string | null; type?: string | null }) {
    const code = String(filiere.code || "").toUpperCase();
    const name = this.normalizeLabel(filiere.nom);
    return (
      filiere.type === "LICENCE" &&
      (
        this.sidiBennourSuptechSanteCodes.has(code) ||
        name.includes("informatique decisionnelle") ||
        (name.includes("genie industriel") && name.includes("logistique")) ||
        name.includes("sciences de gestion") ||
        name.includes("qualite") ||
        name.includes("hygiene") ||
        name.includes("securite")
      )
    );
  }

  /** Situation familiale et parents : nom et CIN obligatoires pour un parent vivant. */
  private validerFamille(dto: SubmitDossierDto) {
    const situation = dto.situation_familiale?.trim() || "";
    if (!SITUATIONS_FAMILIALES.includes(situation)) {
      throw new BadRequestException(`Situation familiale invalide : choisissez ${SITUATIONS_FAMILIALES.join(", ")}.`);
    }
    const parent = (
      vivant: boolean | undefined,
      nom: string | undefined,
      cin: string | undefined,
      profession: string | undefined,
      revenuBrut: number | undefined,
      qui: string,
      exigerRevenuProfession: boolean,
    ) => {
      if (vivant === false) return { vivant: false, nom: null, cin: null, profession: null, revenu: null };
      const n = nom?.trim().replace(/\s+/g, " ") || "";
      const c = cin?.trim().toUpperCase() || "";
      if (n.length < 3 || /\d/.test(n)) throw new BadRequestException(`Nom complet ${qui} requis (sans chiffres).`);
      if (!/^[A-Z0-9]{4,12}$/.test(c)) throw new BadRequestException(`CIN ${qui} invalide : 4 à 12 lettres ou chiffres (ex. AB123456).`);
      const prof = profession?.trim() || null;
      const rev = revenuBrut !== undefined && revenuBrut !== null && !Number.isNaN(Number(revenuBrut)) ? Number(revenuBrut) : null;
      if (exigerRevenuProfession) {
        if (!prof) throw new BadRequestException(`Profession ${qui} requise pour la demande de bourse.`);
        if (rev === null || rev < 0) throw new BadRequestException(`Revenu brut annuel ${qui} requis (0 si néant).`);
      }
      return { vivant: true, nom: n, cin: c, profession: prof, revenu: rev };
    };
    const bourseStatut = dto.bourse_statut?.trim().toUpperCase();
    const exigerInfosBourse = bourseStatut === "DEMANDE";
    const pere = parent(dto.pere_vivant, dto.nom_pere, dto.cin_pere, dto.profession_pere, dto.revenu_brut_pere, "du père", exigerInfosBourse);
    const mere = parent(dto.mere_vivante, dto.nom_mere, dto.cin_mere, dto.profession_mere, dto.revenu_brut_mere, "de la mère", exigerInfosBourse);
    return {
      situation_familiale: situation,
      parents_separes: Boolean(dto.parents_separes),
      pere_vivant: pere.vivant, nom_pere: pere.nom, cin_pere: pere.cin, profession_pere: pere.profession, revenu_brut_pere: pere.revenu,
      mere_vivante: mere.vivant, nom_mere: mere.nom, cin_mere: mere.cin, profession_mere: mere.profession, revenu_brut_mere: mere.revenu,
    };
  }

  private async assertAdmissionCanStillBeEdited(personneId: number, candidatId?: number) {
    const candidat = candidatId
      ? { id_candidat: candidatId }
      : await this.prisma.candidat.findUnique({
          where: { personne_id: personneId },
          select: { id_candidat: true },
        });

    const [existingStudent, acceptedDossier] = await Promise.all([
      this.prisma.etudiant.findUnique({
        where: { personne_id: personneId },
        select: { id_etudiant: true },
      }),
      candidat
        ? this.prisma.dossierCandidature.findFirst({
            where: {
              candidat_id: candidat.id_candidat,
              OR: [
                { statut: "ADMIS" },
                { voeux: { some: { statut: "ADMIS" } } },
                { telecharge_le: { not: null } },
                { recu_telecharge_le: { not: null } },
              ],
            },
            select: { id_dossier: true },
          })
        : Promise.resolve(null),
    ]);

    if (existingStudent || acceptedDossier) {
      throw new BadRequestException("Votre dossier est déjà verrouillé (admission validée, dossier pris en charge par l'école ou reçu téléchargé) : la candidature ne peut plus être modifiée.");
    }
  }

  private async resolveDpCampusFilter(ecoleId?: number, campusId?: number) {
    if (!campusId || !ecoleId) {
      return campusId;
    }

    const scope = await this.prisma.ecole.findUnique({
      where: { id_ecole: ecoleId },
      select: {
        nom: true,
        campus: {
          select: {
            campus_id: true,
            campus: {
              select: { ville: true },
            },
          },
        },
      },
    });

    if (!scope) {
      return campusId;
    }

    const isEnvironmentSchool = scope.nom.toLowerCase().includes("environnement");
    const selectedCampus = scope?.campus.find((item) => item.campus_id === campusId);
    const isMohammediaAdminCampus = selectedCampus?.campus.ville.toLowerCase().includes("mohammedia");

    if (!isEnvironmentSchool || !isMohammediaAdminCampus) {
      return campusId;
    }

    const managedCampusIds = scope.campus
      .map((item) => item.campus_id)
      .filter((id): id is number => Number.isInteger(id));

    return managedCampusIds.length > 0 ? { in: managedCampusIds } : campusId;
  }

  private campusMatchesFilter(dossierCampusId?: number | null, campusFilter?: number | { in?: number[] } | null) {
    if (!campusFilter) return true;
    if (!dossierCampusId) return false;

    if (typeof campusFilter === "number") {
      return Number(dossierCampusId) === Number(campusFilter);
    }

    if (Array.isArray(campusFilter.in)) {
      return campusFilter.in.map(Number).includes(Number(dossierCampusId));
    }

    return true;
  }

  /** Le dossier relève du campus du DP si lui-même ou l'un de ses vœux y est rattaché. */
  private async assertDossierCampusScope(
    dossier: { campus_id?: number | null; voeux?: { campus_id?: number | null }[] },
    ecoleId?: number,
    campusId?: number,
  ) {
    const campusFilter = await this.resolveDpCampusFilter(ecoleId, campusId);
    const campusIds = [dossier.campus_id, ...(dossier.voeux ?? []).map((v) => v.campus_id)];
    if (!campusIds.some((id) => this.campusMatchesFilter(id, campusFilter))) {
      throw new BadRequestException("Ce dossier n'appartient pas au campus associe a votre compte.");
    }
  }

  async findAdmissionDraft(personneId: number) {
    const [draft] = await this.prisma.$queryRaw<Array<{
      current_step: number;
      pending_submission: boolean;
      form_data: any;
      updated_at: Date;
    }>>`
      SELECT current_step, pending_submission, form_data, updated_at
      FROM "AdmissionDraft"
      WHERE personne_id = ${personneId}
      LIMIT 1
    `;

    if (!draft) {
      return null;
    }

    return {
      currentStep: draft.current_step,
      pendingSubmission: draft.pending_submission,
      formData: draft.form_data || {},
      updatedAt: draft.updated_at,
    };
  }

  async saveAdmissionDraft(personneId: number, dto: SaveAdmissionDraftDto) {
    await this.assertAdmissionCanStillBeEdited(personneId);

    const currentStep = Math.min(6, Math.max(1, Number(dto.currentStep) || 3));
    const pendingSubmission = Boolean(dto.pendingSubmission);
    const formData = JSON.stringify(dto.formData || {});

    const [draft] = await this.prisma.$queryRaw<Array<{
      current_step: number;
      pending_submission: boolean;
      form_data: any;
      updated_at: Date;
    }>>`
      INSERT INTO "AdmissionDraft" (personne_id, current_step, pending_submission, form_data, updated_at)
      VALUES (${personneId}, ${currentStep}, ${pendingSubmission}, ${formData}::jsonb, NOW())
      ON CONFLICT (personne_id)
      DO UPDATE SET
        current_step = EXCLUDED.current_step,
        pending_submission = EXCLUDED.pending_submission,
        form_data = EXCLUDED.form_data,
        updated_at = NOW()
      RETURNING current_step, pending_submission, form_data, updated_at
    `;

    return {
      currentStep: draft.current_step,
      pendingSubmission: draft.pending_submission,
      formData: draft.form_data || {},
      updatedAt: draft.updated_at,
    };
  }

  async deleteAdmissionDraft(personneId: number) {
    await this.prisma.$executeRaw`
      DELETE FROM "AdmissionDraft"
      WHERE personne_id = ${personneId}
    `;

    return { deleted: true };
  }

  async findAdmissionDrafts(page = 1, limit = 20) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (safePage - 1) * safeLimit;

    const [data, total] = await Promise.all([
      this.prisma.admissionDraft.findMany({
        skip,
        take: safeLimit,
        orderBy: { updated_at: "desc" },
        include: {
          personne: {
            select: {
              id_personne: true,
              nom: true,
              prenom: true,
              email_personnel: true,
              email_academique: true,
              telephone: true,
              cin: true,
              passeport: true, titre_sejour: true,
              date_naissance: true,
              nationalite: true,
              sexe: true,
              adresse: true,
              photo_url: true,
              compte: {
                select: {
                  id_compte: true,
                  email_connexion: true,
                  status: true,
                  role_principal: true,
                },
              },
              candidat: {
                select: {
                  id_candidat: true,
                  code_candidat: true,
                  dossiers: {
                    orderBy: { date_soumission: "desc" },
                    take: 1,
                    select: {
                      id_dossier: true,
                      statut: true,
                      date_soumission: true,
                      campus: { select: { id_campus: true, nom: true, ville: true } },
                      ecole: { select: { id_ecole: true, nom: true } },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.admissionDraft.count(),
    ]);

    return {
      data: data.map((draft) => {
        const latestDossier = draft.personne.candidat?.dossiers?.[0] || null;

        return {
          id_draft: draft.id_draft,
          personne_id: draft.personne_id,
          currentStep: draft.current_step,
          pendingSubmission: draft.pending_submission,
          formData: draft.form_data || {},
          createdAt: draft.created_at,
          updatedAt: draft.updated_at,
          personne: {
            ...draft.personne,
            candidat: draft.personne.candidat
              ? {
                  id_candidat: draft.personne.candidat.id_candidat,
                  code_candidat: draft.personne.candidat.code_candidat,
                }
              : null,
          },
          submittedDossier: latestDossier,
        };
      }),
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  async findAll(page: number, limit: number, ecoleId?: number, campusId?: number) {
    const skip = (page - 1) * limit;

    const campusFilter = await this.resolveDpCampusFilter(ecoleId, campusId);
    // Campus du DP : il ne voit un dossier que si le vœu en cours est sur l'un de ses campus.
    const campusIds =
      typeof campusFilter === "number" ? [campusFilter] : campusFilter?.in?.length ? campusFilter.in.map(Number) : null;

    let dossierIds: number[] | null = null;
    if (ecoleId) {
      const rows = await this.prisma.$queryRaw<Array<{ dossier_id: number }>>`
        SELECT DISTINCT v.dossier_id
        FROM "VoeuCandidature" v
        JOIN "DossierCandidature" dc ON dc.id_dossier = v.dossier_id
        JOIN "Filiere" f ON v.filiere_id = f.id_filiere
        JOIN "Departement" d ON f.departement_id = d.id_departement
        WHERE d.ecole_id = ${ecoleId}
          AND (${campusIds}::int[] IS NULL OR COALESCE(v.campus_id, dc.campus_id) = ANY(${campusIds}::int[]))
          AND (
            v.statut IN ('ADMIS', 'REFUSE')
            OR (
              dc.statut IN ('SOUMIS', 'EN_ETUDE', 'LISTE_D_ATTENTE')
              AND v.statut = 'EN_ATTENTE'
              AND NOT EXISTS (
                SELECT 1
                FROM "VoeuCandidature" v2
                WHERE v2.dossier_id = v.dossier_id
                  AND v2.statut = 'EN_ATTENTE'
                  AND v2.ordre < v.ordre
              )
            )
          )
      `;
      dossierIds = rows.map(r => r.dossier_id);
    }

    const whereClause = {
      ...(campusFilter ? { OR: [{ campus_id: campusFilter }, { voeux: { some: { campus_id: campusFilter } } }] } : {}),
      ...(dossierIds !== null ? { id_dossier: { in: dossierIds } } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.dossierCandidature.findMany({
        skip,
        take: limit,
        where: whereClause,
        orderBy: { date_soumission: "desc" },
        include: {
          candidat: {
            include: {
              personne: {
                select: {
                  id_personne: true,
                  nom: true,
                  prenom: true,
                  email_personnel: true,
                  email_academique: true,
                  telephone: true,
                  cin: true,
                  passeport: true, titre_sejour: true,
                  date_naissance: true,
                  nationalite: true,
                  sexe: true,
                  adresse: true,
                  photo_url: true,
                  nom_ar: true,
                  prenom_ar: true,
                  lieu_naissance: true,
                  situation_familiale: true,
                  pere_vivant: true,
                  nom_pere: true,
                  cin_pere: true,
                  mere_vivante: true,
                  nom_mere: true,
                  cin_mere: true,
                },
              },
            },
          },
          campus: {
            select: { id_campus: true, nom: true, ville: true },
          },
          ecole: {
            select: { id_ecole: true, nom: true },
          },
          voeux: {
            orderBy: { ordre: "asc" },
            include: {
              campus: { select: { id_campus: true, nom: true, ville: true } },
              filiere: {
                select: {
                  id_filiere: true,
                  nom: true,
                  code: true,
                  type: true,
                  departement: {
                    select: {
                      id_departement: true,
                      nom: true,
                      ecole: {
                        select: { id_ecole: true, nom: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.dossierCandidature.count({ where: whereClause }),
    ]);

    const countData = await this.prisma.dossierCandidature.findMany({
      where: whereClause,
      select: {
        statut: true,
        voeux: {
          orderBy: { ordre: "asc" },
          select: {
            statut: true,
            filiere: {
              select: {
                departement: {
                  select: { ecole_id: true },
                },
              },
            },
          },
        },
      },
    });

    const statusForScope = (dossier: { statut: string; voeux?: any[] }) => {
      if (!ecoleId) {
        return dossier.statut;
      }

      const scopedVoeux = (dossier.voeux || []).filter((voeu) => voeu.filiere?.departement?.ecole_id === ecoleId);
      const decisionVoeu =
        scopedVoeux.find((voeu) => voeu.statut === "ADMIS") ||
        scopedVoeux.find((voeu) => voeu.statut === "REFUSE") ||
        scopedVoeux.find((voeu) => voeu.statut === "EN_ATTENTE") ||
        scopedVoeux[0];

      if (!decisionVoeu) {
        return dossier.statut;
      }

      return decisionVoeu.statut === "EN_ATTENTE" ? dossier.statut : decisionVoeu.statut;
    };

    const counts = countData.reduce(
      (acc, dossier) => {
        const status = statusForScope(dossier);
        if (status === "ADMIS") {
          acc.admis += 1;
        } else if (status === "REFUSE") {
          acc.refuses += 1;
        } else {
          acc.attente += 1;
        }
        return acc;
      },
      { attente: 0, admis: 0, refuses: 0 },
    );

    // Format output to match frontend expectation:
    // d.personne contains the prenom/nom
    // d.filiere contains the first voeu's filiere
    const dossierExtras = data.length > 0
      ? await this.prisma.$queryRaw<Array<{
        id_dossier: number;
        decision_bourse: string | null;
        taux_bourse: any;
        diploma_type: string | null;
        note_regionale: any;
        note_nationale: any;
        note_bac_total: any;
        notes_s1: any;
        notes_s2: any;
        notes_s3: any;
        notes_s4: any;
        notes_s5: any;
        notes_s6: any;
        justificatif_bourse_url: string | null;
        cne: string | null;
        document_type: string | null;
        diplome_bac_url: string | null;
        releve_notes_bac_url: string | null;
        diplome_bac2_url: string | null;
        releve_notes_bac2_url: string | null;
        diplome_bac3_url: string | null;
        releve_notes_bac3_url: string | null;
        bac_type: string | null;
        bac_serie: string | null;
        bac_annee: number | null;
        pays_origine: string | null;
        diplome_acces: string | null;
        mention_diplome_acces: string | null;
        lieu_obtention_diplome: string | null;
        handicap: string | null;
        est_fonctionnaire: boolean;
        annee_diplome_acces: number | null;
        etablissement_diplome_acces: string | null;
        bac_mention: string | null;
        bac_province: string | null;
        bourse_statut: string | null;
        bourse_rsu: string | null;
        bourse_type: string | null;
        bourse_etablissement: string | null;
        bourse_province: string | null;
        bourse_region: string | null;
        bourse_attestation_travail_url: string | null;
        bourse_releve_bancaire_url: string | null;
        bourse_attestation_revenu_url: string | null;
      }>>`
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
          justificatif_bourse_url,
          cne,
          document_type,
          diplome_bac_url,
          releve_notes_bac_url,
          diplome_bac2_url,
          releve_notes_bac2_url,
          diplome_bac3_url,
          releve_notes_bac3_url,
          bac_type,
          bac_serie,
          bac_annee,
          pays_origine,
          diplome_acces,
          mention_diplome_acces,
          lieu_obtention_diplome,
          handicap,
          est_fonctionnaire,
          annee_diplome_acces,
          etablissement_diplome_acces,
          bac_mention,
          bac_province,
          bourse_statut,
          bourse_rsu,
          bourse_type,
          bourse_etablissement,
          bourse_province,
          bourse_region,
          bourse_attestation_travail_url,
          bourse_releve_bancaire_url,
          bourse_attestation_revenu_url
        FROM "DossierCandidature"
      `
      : [];
    const extrasByDossier = new Map(dossierExtras.map((row) => [row.id_dossier, row]));

    const formattedData = data.map((d) => {
      const scopedVoeux = ecoleId
        ? d.voeux?.filter((voeu) => voeu.filiere?.departement?.ecole?.id_ecole === ecoleId) || []
        : d.voeux || [];
      const activeVoeu = scopedVoeux.find((voeu) => voeu.statut === "EN_ATTENTE") || null;
      const decisionVoeu =
        scopedVoeux.find((voeu) => voeu.statut === "ADMIS") ||
        scopedVoeux.find((voeu) => voeu.statut === "REFUSE") ||
        activeVoeu ||
        scopedVoeux[0] ||
        d.voeux?.[0] ||
        null;
      const filiere = decisionVoeu?.filiere || null;
      const scopedStatus = decisionVoeu?.statut === "EN_ATTENTE"
        ? d.statut
        : decisionVoeu?.statut || d.statut;
      const extras = extrasByDossier.get(d.id_dossier);
      return {
        id_dossier: d.id_dossier,
        candidat_id: d.candidat_id,
        campus_id: d.campus_id,
        ecole_id: d.ecole_id,
        statut: scopedStatus,
        demande_bourse: d.demande_bourse,
        fich_rsu: d.fich_rsu,
        date_creation: d.date_creation,
        date_soumission: d.date_soumission,
        releve_notes_url: d.releve_notes_url,
        bac_url: d.bac_url,
        cin_url: d.cin_url,
        justificatif_bourse_url: extras?.justificatif_bourse_url || null,
        cne: extras?.cne || null,
        document_type: extras?.document_type || null,
        diplome_bac_url: extras?.diplome_bac_url || null,
        releve_notes_bac_url: extras?.releve_notes_bac_url || null,
        diplome_bac2_url: extras?.diplome_bac2_url || null,
        releve_notes_bac2_url: extras?.releve_notes_bac2_url || null,
        diplome_bac3_url: extras?.diplome_bac3_url || null,
        releve_notes_bac3_url: extras?.releve_notes_bac3_url || null,
        decision_bourse: extras?.decision_bourse || null,
        taux_bourse: extras?.taux_bourse ? Number(extras.taux_bourse) : null,
        diploma_type: extras?.diploma_type || null,
        note_regionale: extras?.note_regionale ? Number(extras.note_regionale) : null,
        note_nationale: extras?.note_nationale ? Number(extras.note_nationale) : null,
        note_bac_total: extras?.note_bac_total ? Number(extras.note_bac_total) : null,
        notes_s1: extras?.notes_s1 ? Number(extras.notes_s1) : null,
        notes_s2: extras?.notes_s2 ? Number(extras.notes_s2) : null,
        notes_s3: extras?.notes_s3 ? Number(extras.notes_s3) : null,
        notes_s4: extras?.notes_s4 ? Number(extras.notes_s4) : null,
        notes_s5: extras?.notes_s5 ? Number(extras.notes_s5) : null,
        notes_s6: extras?.notes_s6 ? Number(extras.notes_s6) : null,
        bac_type: extras?.bac_type || null,
        bac_serie: extras?.bac_serie || null,
        bac_annee: extras?.bac_annee ?? null,
        pays_origine: extras?.pays_origine || null,
        diplome_acces: extras?.diplome_acces || null,
        mention_diplome_acces: extras?.mention_diplome_acces || null,
        lieu_obtention_diplome: extras?.lieu_obtention_diplome || null,
        handicap: extras?.handicap || null,
        est_fonctionnaire: extras?.est_fonctionnaire ?? false,
        annee_diplome_acces: extras?.annee_diplome_acces ?? null,
        etablissement_diplome_acces: extras?.etablissement_diplome_acces || null,
        bac_mention: extras?.bac_mention || null,
        bac_province: extras?.bac_province || null,
        bourse_statut: extras?.bourse_statut || null,
        bourse_rsu: extras?.bourse_rsu || null,
        bourse_type: extras?.bourse_type || null,
        bourse_etablissement: extras?.bourse_etablissement || null,
        bourse_province: extras?.bourse_province || null,
        bourse_region: extras?.bourse_region || null,
        bourse_attestation_travail_url: extras?.bourse_attestation_travail_url || null,
        bourse_releve_bancaire_url: extras?.bourse_releve_bancaire_url || null,
        bourse_attestation_revenu_url: extras?.bourse_attestation_revenu_url || null,
        voeux: d.voeux,
        active_voeu: activeVoeu,
        scoped_voeu: decisionVoeu,
        telecharge_le: d.telecharge_le,
        personne: d.candidat?.personne || null,
        filiere,
        campus: d.campus,
        ecole: d.ecole,
      };
    });

    return {
      data: formattedData,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        counts,
      },
    };
  }

  // ── Exports de l'école : dossier complet (ZIP) et liste des boursiers (Excel) ──

  /** Dossiers du périmètre, avec les mêmes règles que la liste des admissions. */
  // ponytail: tout le périmètre est chargé en mémoire ; paginer si les dossiers se comptent en milliers.
  private async dossiersPerimetre(p: { ecoleId?: number; campusId?: number }) {
    return (await this.findAll(1, 100_000, p.ecoleId, p.campusId)).data;
  }

  /** Fichier déposé (URL « …/uploads/… ») lu sur le disque de l'API ; null s'il est absent. */
  private async lireUpload(url?: string | null) {
    if (!url) return null;
    const chemin = decodeURIComponent(new URL(url, "http://local").pathname);
    if (!chemin.startsWith("/uploads/")) return null;
    const racine = resolve(process.cwd(), "uploads");
    const fichier = resolve(racine, "." + chemin.slice("/uploads".length));
    if (!fichier.startsWith(racine + sep)) return null; // pas de sortie du dossier uploads
    const contenu = await readFile(fichier).catch(() => null);
    return contenu && { contenu, extension: extname(fichier).toLowerCase() || ".pdf" };
  }

  /** ZIP du dossier d'un candidat (« Nom_Cycle_Année.zip ») ; le 1er téléchargement verrouille la candidature. */
  async exporterDossierZip(id: number, p: { ecoleId?: number; campusId?: number }) {
    const d = (await this.dossiersPerimetre(p)).find((x) => x.id_dossier === id);
    if (!d) throw new NotFoundException("Dossier introuvable dans votre périmètre.");
    const voeu = d.scoped_voeu;
    const pieces = await Promise.all(piecesDossier(d).map(async (piece) => ({ ...piece, fichier: await this.lireUpload(piece.url) })));
    const fiche = await this.ficheCandidat(d, pieces);
    const zip = creerZip([
      { nom: "00_Fiche_candidat.xlsx", contenu: fiche },
      ...pieces.flatMap((piece) => (piece.fichier ? [{ nom: piece.nom + piece.fichier.extension, contenu: piece.fichier.contenu }] : [])),
    ]);
    await this.prisma.$executeRaw`UPDATE "DossierCandidature" SET telecharge_le = COALESCE(telecharge_le, now()) WHERE id_dossier = ${id}`;
    return {
      buffer: zip,
      nom: nomZipDossier(d.personne?.nom, d.personne?.prenom, voeu?.filiere?.type, this.targetLevelNumberForAdmission(d, voeu)),
    };
  }

  /** Fiche Excel du candidat placée en tête du ZIP (identité, cursus, vœu, bourse, pièces). */
  private async ficheCandidat(d: any, pieces: { nom: string; url?: string | null; fichier: unknown }[]) {
    const pers = d.personne || {};
    const voeu = d.scoped_voeu;
    const lignes: [string, unknown][] = [
      ["Nom", pers.nom], ["Prénom", pers.prenom], ["Nom en arabe", [pers.nom_ar, pers.prenom_ar].filter(Boolean).join(" ")],
      ["CNE / Code Massar", d.cne], ["CNIE", pers.cin], ["Passeport", pers.passeport], ["Titre de séjour", pers.titre_sejour],
      ["Date de naissance", pers.date_naissance ? new Date(pers.date_naissance).toLocaleDateString("fr-FR") : ""],
      ["Lieu de naissance", pers.lieu_naissance], ["Sexe", pers.sexe], ["Nationalité", pers.nationalite], ["Pays d'origine", d.pays_origine],
      ["Email", pers.email_personnel || pers.email_academique], ["Téléphone", pers.telephone], ["Adresse", pers.adresse],
      ["Dernier diplôme", d.diploma_type], ["Diplôme d'accès", d.diplome_acces], ["Série du bac", d.bac_type || d.bac_serie], ["Année du bac", d.bac_annee],
      ["Vœu retenu", voeu?.filiere?.nom], ["École", voeu?.filiere?.departement?.ecole?.nom || d.ecole?.nom], ["Campus", voeu?.campus?.nom || d.campus?.nom],
      ["Statut", d.statut], ["Date de dépôt", d.date_soumission ? new Date(d.date_soumission).toLocaleDateString("fr-FR") : ""],
      ["Demande de bourse", d.demande_bourse ? "Oui" : "Non"],
      ...(d.demande_bourse
        ? ([["Type de bourse", TYPES_BOURSE[d.bourse_type as keyof typeof TYPES_BOURSE] || d.bourse_type], ["Établissement qui accorde", d.bourse_etablissement],
            ["Province", d.bourse_province], ["Région", d.bourse_region]] as [string, unknown][])
        : []),
      ...pieces.filter((piece) => piece.url).map((piece) => [`Pièce ${piece.nom}`, piece.fichier ? "Jointe" : "Introuvable sur le serveur"] as [string, unknown]),
    ];
    const classeur = new ExcelJS.Workbook();
    const feuille = classeur.addWorksheet("Fiche");
    feuille.columns = [{ width: 32 }, { width: 60 }];
    lignes.forEach(([libelle, valeur]) => feuille.addRow([libelle, valeur ?? ""]).getCell(1).font = { bold: true });
    return Buffer.from(await classeur.xlsx.writeBuffer());
  }

  /** Une ligne par boursier du périmètre, une colonne « Fourni / Manquant » par pièce. */
  async exporterBoursiers(p: { ecoleId?: number; campusId?: number }) {
    const boursiers = (await this.dossiersPerimetre(p)).filter((d) => d.demande_bourse);
    const classeur = new ExcelJS.Workbook();
    const feuille = classeur.addWorksheet("Boursiers");
    feuille.columns = [
      { header: "Nom", key: "nom", width: 18 }, { header: "Prénom", key: "prenom", width: 18 }, { header: "CNE / Massar", key: "cne", width: 14 },
      { header: "Pièce d'identité", key: "piece", width: 16 }, { header: "Email", key: "email", width: 28 }, { header: "Téléphone", key: "tel", width: 15 },
      { header: "École", key: "ecole", width: 26 }, { header: "Formation (vœu)", key: "formation", width: 34 }, { header: "Campus", key: "campus", width: 18 },
      { header: "Type de bourse", key: "type", width: 20 }, { header: "Établissement qui accorde", key: "etab", width: 24 },
      { header: "Province", key: "province", width: 26 }, { header: "Région", key: "region", width: 22 },
      ...PIECES_BOURSE.map((piece) => ({ header: piece.libelle, key: piece.champ, width: 18 })),
      { header: "Date de dépôt", key: "date", width: 13 },
    ];
    for (const d of boursiers) {
      const pers = d.personne || {};
      const voeu = d.scoped_voeu;
      const ligne = feuille.addRow({
        nom: pers.nom, prenom: pers.prenom, cne: d.cne, piece: pers.cin || pers.passeport || pers.titre_sejour,
        email: pers.email_personnel || pers.email_academique, tel: pers.telephone,
        ecole: voeu?.filiere?.departement?.ecole?.nom || d.ecole?.nom, formation: voeu?.filiere?.nom, campus: voeu?.campus?.nom || d.campus?.nom,
        type: TYPES_BOURSE[d.bourse_type as keyof typeof TYPES_BOURSE] || d.bourse_type || "", etab: d.bourse_etablissement,
        province: d.bourse_province, region: d.bourse_region,
        ...Object.fromEntries(PIECES_BOURSE.map((piece) => [piece.champ, d[piece.champ] ? "Fourni" : "Manquant"])),
        date: d.date_soumission ? new Date(d.date_soumission).toLocaleDateString("fr-FR") : "",
      });
      for (const piece of PIECES_BOURSE) {
        const cellule = ligne.getCell(piece.champ);
        cellule.font = { bold: true, color: { argb: cellule.value === "Fourni" ? "FF047857" : "FFB91C1C" } };
      }
    }
    feuille.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    feuille.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF00599C" } };
    feuille.views = [{ state: "frozen", ySplit: 1 }];
    feuille.autoFilter = { from: "A1", to: { row: 1, column: feuille.columnCount } };
    const date = new Date().toISOString().slice(0, 10);
    return { buffer: Buffer.from(await classeur.xlsx.writeBuffer()), nom: `boursiers_${date}.xlsx`, total: boursiers.length };
  }

  async updateStatus(id: number, statut: string, ecoleId?: number, campusId?: number) {
    const enumStatut = statut as StatutCandidature;

    const dossier = await this.prisma.dossierCandidature.findUnique({
      where: { id_dossier: id },
      include: {
        voeux: {
          orderBy: { ordre: "asc" },
          include: {
            filiere: {
              include: {
                departement: true,
              },
            },
          },
        },
      },
    });

    if (!dossier) {
      throw new NotFoundException(`Dossier #${id} introuvable`);
    }

    if (["ADMIS", "REFUSE"].includes(dossier.statut)) {
      throw new BadRequestException("La décision de ce dossier est déjà définitive et ne peut plus être modifiée.");
    }

    const activeWish = dossier.voeux.find((v) => v.statut === "EN_ATTENTE");

    if (!activeWish) {
      throw new BadRequestException("Aucun vœu en attente n'est disponible pour ce dossier.");
    }

    // La décision porte sur le vœu en cours : c'est son campus qui compte.
    await this.assertDossierCampusScope({ campus_id: activeWish.campus_id ?? dossier.campus_id }, ecoleId, campusId);

    if (ecoleId && activeWish.filiere.departement.ecole_id !== ecoleId) {
      throw new BadRequestException("Ce dossier n'est pas encore affecté à votre école.");
    }

    return this.prisma.$transaction(async (tx) => {
      if (enumStatut === "ADMIS" || enumStatut === "REFUSE") {
        await tx.voeuCandidature.update({
          where: { id_voeu: activeWish.id_voeu },
          data: { statut: enumStatut === "ADMIS" ? "ADMIS" : "REFUSE" },
        });
      }

      // Re-fetch all wishes to calculate the global status
      const allWishes = await tx.voeuCandidature.findMany({
        where: { dossier_id: id },
        orderBy: { ordre: "asc" },
      });

      let nextGlobalStatus = enumStatut;

      if (enumStatut === "REFUSE") {
        // If a DP refused, check if there's any other wish still EN_ATTENTE
        const nextWish = allWishes.find((v) => v.statut === "EN_ATTENTE");
        if (nextWish) {
          // There is another choice waiting, so the dossier remains active
          nextGlobalStatus = "SOUMIS";
        } else {
          // No more choices remain, the dossier is globally refused
          nextGlobalStatus = "REFUSE";
        }
      }

      const updated = await tx.dossierCandidature.update({
        where: { id_dossier: id },
        data: { statut: nextGlobalStatus },
      });

      if (nextGlobalStatus === "ADMIS") {
        await this.ensureStudentForAdmittedDossier(tx, id);
      }

      return updated;
    });
  }

  async updateScholarshipDecision(id: number, decision: string, taux?: number, ecoleId?: number, campusId?: number) {
    const dossier = await this.prisma.dossierCandidature.findUnique({
      where: { id_dossier: id },
      include: {
        voeux: {
          include: {
            filiere: {
              include: {
                departement: true,
              },
            },
          },
        },
      },
    });

    if (!dossier) {
      throw new NotFoundException(`Dossier #${id} introuvable`);
    }

    await this.assertDossierCampusScope(dossier, ecoleId, campusId);

    if (ecoleId && !dossier.voeux.some((voeu) => voeu.filiere?.departement?.ecole_id === ecoleId)) {
      throw new BadRequestException("Ce dossier n'est pas encore affecté à votre école.");
    }

    if (["ATTRIBUEE", "REFUSEE"].includes(dossier.decision_bourse || "")) {
      throw new BadRequestException("La decision de bourse est deja definitive et ne peut plus etre modifiee.");
    }

    if (!dossier.demande_bourse && decision === "ATTRIBUEE") {
      throw new BadRequestException("Ce candidat n'a pas demandé de bourse.");
    }

    if (!["ATTRIBUEE", "REFUSEE", "EN_ATTENTE"].includes(decision)) {
      throw new BadRequestException("Décision de bourse invalide.");
    }

    if (decision === "ATTRIBUEE") {
      if (typeof taux !== "number" || Number.isNaN(taux)) {
        throw new BadRequestException("Le pourcentage de bourse est obligatoire.");
      }

      if (taux < 0 || taux > 100) {
        throw new BadRequestException("Le pourcentage de bourse doit être entre 0 et 100.");
      }
    }

    const tauxValue = decision === "ATTRIBUEE" ? taux : null;
    await this.prisma.$executeRaw`
      UPDATE "DossierCandidature"
      SET decision_bourse = ${decision}, taux_bourse = ${tauxValue}
      WHERE id_dossier = ${id}
    `;

    const [updated] = await this.prisma.$queryRaw<any[]>`
      SELECT id_dossier, decision_bourse, taux_bourse
      FROM "DossierCandidature"
      WHERE id_dossier = ${id}
    `;

    if (dossier.statut === "ADMIS") {
      await this.prisma.$transaction((tx) => this.ensureStudentForAdmittedDossier(tx, id));
    }

    return updated;
  }

  /**
   * Soumet un dossier de candidature complet pour le candidat connecté
   */
  async submitDossier(personneId: number, dto: SubmitDossierDto) {
    // 1. Trouver le candidat correspondant
    const candidat = await this.prisma.candidat.findUnique({
      where: { personne_id: personneId },
    });

    if (!candidat) {
      throw new NotFoundException(`Profil candidat introuvable pour la personne #${personneId}`);
    }

    await this.assertAdmissionCanStillBeEdited(personneId, candidat.id_candidat);

    if (!dto.programChoices || dto.programChoices.length === 0) {
      throw new BadRequestException("Au moins un choix de formation est requis.");
    }

    const latestExistingDossier = await this.prisma.dossierCandidature.findFirst({
      where: { candidat_id: candidat.id_candidat },
      orderBy: { date_soumission: "desc" },
      select: { id_dossier: true },
    });

    const programChoices = dto.programChoices.map((choice) => ({
      programType: choice.programType,
      campusId: Number(choice.campusId),
      schoolId: Number(choice.schoolId),
      formationId: Number(choice.formationId),
    }));

    const invalidChoiceIndex = programChoices.findIndex(
      (choice) =>
        !Number.isInteger(choice.campusId) ||
        choice.campusId <= 0 ||
        !Number.isInteger(choice.schoolId) ||
        choice.schoolId <= 0 ||
        !Number.isInteger(choice.formationId) ||
        choice.formationId <= 0,
    );

    if (invalidChoiceIndex !== -1) {
      throw new BadRequestException(`Le vœu #${invalidChoiceIndex + 1} est incomplet ou invalide.`);
    }

    const allowedProgramTypes = TYPES_FORMATION_PAR_NIVEAU[dto.diplomaType] ?? TYPES_FORMATION_PAR_NIVEAU.bac;

    const invalidProgramTypeIndex = programChoices.findIndex((choice) => !choice.programType || !allowedProgramTypes.includes(choice.programType));

    if (invalidProgramTypeIndex !== -1) {
      throw new BadRequestException(`Le type de formation du vœu #${invalidProgramTypeIndex + 1} n'est pas compatible avec le dernier diplôme obtenu.`);
    }

    const duplicateFormationIndex = programChoices.findIndex((choice, index) =>
      programChoices.some((otherChoice, otherIndex) =>
        otherIndex < index && otherChoice.formationId === choice.formationId && otherChoice.campusId === choice.campusId,
      ),
    );

    if (duplicateFormationIndex !== -1) {
      throw new BadRequestException("Vous avez sélectionné la même formation sur le même campus plusieurs fois. Chaque vœu doit être différent.");
    }

    const rawCne = dto.cne?.trim() || "";
    // « be » : bac hors système marocain, pas de code Massar.
    const normalizedCne = rawCne.toLowerCase() === MASSAR_HORS_SYSTEME ? MASSAR_HORS_SYSTEME : rawCne.toUpperCase();
    const normalizedPhone = dto.telephone?.replace(/\s/g, "");
    const normalizedRsuDocumentUrl = dto.fich_rsu?.trim();
    const hasFile = (value?: string) => Boolean(value?.trim());
    const bacDiplomaUrl = dto.diplome_bac_url || dto.bac_url;
    const bacTranscriptUrl = dto.releve_notes_bac_url || dto.releve_notes_url;

    if (!dto.date_naissance) {
      throw new BadRequestException("La date de naissance est obligatoire.");
    }

    // Âge accepté par le Ministère : entre 14 et 70 ans.
    const birthDate = new Date(dto.date_naissance);
    const today = new Date();
    const maxBirthDate = new Date(today.getFullYear() - 14, today.getMonth(), today.getDate());
    const minBirthDate = new Date(today.getFullYear() - 70, today.getMonth(), today.getDate());

    if (Number.isNaN(birthDate.getTime()) || birthDate > maxBirthDate || birthDate < minBirthDate) {
      throw new BadRequestException("L'âge du candidat doit être compris entre 14 et 70 ans.");
    }

    const normalizedSexe = dto.sexe?.trim().toUpperCase();
    if (normalizedSexe !== "F" && normalizedSexe !== "M") {
      throw new BadRequestException("Le sexe doit être F (féminin) ou M (masculin), comme l'exige le Ministère.");
    }

    if (!dto.lieu_naissance?.trim()) {
      throw new BadRequestException("Le lieu de naissance est obligatoire.");
    }

    const famille = this.validerFamille(dto);

    // Informations Ministère : contrôlées avec les nomenclatures officielles (CNE obligatoire pour un marocain).
    const ministere = validerSaisieCandidat({
      pays: dto.pays_origine,
      massar: normalizedCne,
      nomAr: dto.nom_ar,
      prenomAr: dto.prenom_ar,
      diplomeAcces: dto.diplomaType === "bac" ? DIPLOME_BAC : dto.diplome_acces,
      specialite: dto.diplomaType === "bac+2" ? dto.bac2Field : dto.diplomaType === "bac" ? "" : dto.bac3Field,
      serieBac: dto.bac_serie,
      anneeBac: dto.bac_annee,
      mention: dto.mention_diplome_acces,
      lieuObtention: dto.lieu_obtention_diplome,
      handicap: dto.handicap,
      niveau: dto.diplomaType,
      anneeDiplome: dto.annee_diplome_acces,
      etablissementDiplome: dto.etablissement_diplome_acces,
      mentionBac: dto.bac_mention,
      provinceBac: dto.bac_province,
    });
    if (ministere.anomalies.length) {
      throw new BadRequestException(ministere.anomalies.map((a) => a.message));
    }

    // Pièce d'identité imposée par le pays d'origine (le type envoyé par le navigateur n'est pas pris en compte).
    const documentType = pieceIdentiteAttendue(ministere.valeurs.pays);
    const normalizedCin = documentType === "CNI" ? dto.cin?.trim().toUpperCase() || undefined : undefined;
    const normalizedPassport = documentType !== "CNI" ? dto.passeport?.trim().toUpperCase() || undefined : undefined;
    const normalizedTitreSejour = documentType !== "CNI" ? dto.titre_sejour?.trim().toUpperCase() || undefined : undefined;

    if (documentType === "CNI" && !normalizedCin) {
      throw new BadRequestException("Le numéro de CNIE est obligatoire pour un candidat marocain.");
    }
    // Titre de séjour facultatif (étranger résidant au Maroc) : contrôlé seulement s'il est saisi.
    if (normalizedTitreSejour && !/^[A-Z0-9]{5,12}$/.test(normalizedTitreSejour)) {
      throw new BadRequestException("N° du titre de séjour : 5 à 12 lettres ou chiffres.");
    }
    if (documentType !== "CNI" && !normalizedPassport) {
      throw new BadRequestException("Le numéro de passeport est obligatoire pour un candidat étranger.");
    }

    if (!hasFile(dto.cin_url)) {
      throw new BadRequestException("Le document d'identité est obligatoire.");
    }

    if (!hasFile(dto.photo_url)) {
      throw new BadRequestException("La photo de profil est obligatoire.");
    }

    if (!hasFile(bacDiplomaUrl)) {
      throw new BadRequestException("Le diplôme du baccalauréat est obligatoire.");
    }

    if (!hasFile(bacTranscriptUrl)) {
      throw new BadRequestException("Le relevé de notes du baccalauréat est obligatoire.");
    }

    if (dto.diplomaType === "bac+2") {
      if (!hasFile(dto.diplome_bac2_url)) {
        throw new BadRequestException("Le diplôme Bac+2 est obligatoire.");
      }
      if (!hasFile(dto.releve_notes_bac2_url)) {
        throw new BadRequestException("Le relevé de notes Bac+2 est obligatoire.");
      }
    }

    // Bac+3, Bac+4 et Bac+5 : dernier diplôme supérieur rangé dans les champs « bac3 ».
    if (NIVEAUX_SUPERIEURS.includes(dto.diplomaType)) {
      const niveau = dto.diplomaType.replace("bac", "Bac");
      if (!hasFile(dto.diplome_bac3_url)) {
        throw new BadRequestException(`Le diplôme ${niveau} est obligatoire.`);
      }
      if (!hasFile(dto.releve_notes_bac3_url)) {
        throw new BadRequestException(`Le relevé de notes ${niveau} est obligatoire.`);
      }
    }

    const validateNote = (value: number | undefined, label: string, required = false) => {
      if (value === undefined || value === null) {
        if (required) {
          throw new BadRequestException(`${label} est obligatoire.`);
        }
        return;
      }

      const note = Number(value);
      if (!Number.isFinite(note) || note < 0 || note > 20) {
        throw new BadRequestException(`${label} doit être comprise entre 0 et 20.`);
      }
    };

    validateNote(dto.noteRegionale, "La note régionale", true);
    validateNote(dto.noteNationale, "La note nationale", true);
    validateNote(dto.noteBacTotal, "La note totale du Bac", true);

    const postBacRequired = dto.diplomaType === "bac+2" || dto.diplomaType === "bac+3";
    validateNote(dto.notesS1, "La note S1", postBacRequired);
    validateNote(dto.notesS2, "La note S2", postBacRequired);
    validateNote(dto.notesS3, "La note S3", postBacRequired);
    validateNote(dto.notesS4, "La note S4", postBacRequired);
    validateNote(dto.notesS5, "La note S5", dto.diplomaType === "bac+3");
    validateNote(dto.notesS6, "La note S6", dto.diplomaType === "bac+3");

    // Bourse : 3 statuts possibles (DEJA_ATTRIBUEE | DEMANDE | NON).
    const bourseStatut = (dto.bourse_statut?.trim().toUpperCase() || (dto.demande_bourse ? "DEMANDE" : "NON")) as
      | "DEJA_ATTRIBUEE"
      | "DEMANDE"
      | "NON";
    if (!["DEJA_ATTRIBUEE", "DEMANDE", "NON"].includes(bourseStatut)) {
      throw new BadRequestException("Statut de bourse invalide (DEJA_ATTRIBUEE, DEMANDE ou NON).");
    }
    const hasBourse = bourseStatut !== "NON";
    const bourse = hasBourse
      ? {
          statut: bourseStatut,
          rsu: dto.bourse_rsu?.trim() || null,
          type: dto.bourse_type?.trim().toUpperCase() || (bourseStatut === "DEMANDE" ? "SOCIALE" : "AUTRE"),
          etablissement: dto.bourse_etablissement?.trim() || null,
          province: dto.bourse_province ? trouverProvince(dto.bourse_province) : null,
          region: dto.bourse_region ? (REGIONS_MAROC.find((r) => r === dto.bourse_region?.trim()) ?? null) : null,
        }
      : null;
    if (bourse?.statut === "DEJA_ATTRIBUEE") {
      if (!bourse.etablissement) {
        throw new BadRequestException("Indiquez la fondation ou l'organisme qui a attribué la bourse.");
      }
      if (!bourse.province) {
        throw new BadRequestException("Choisissez la province dans la liste officielle (bourse).");
      }
      if (!hasFile(dto.justificatif_bourse_url)) {
        throw new BadRequestException("La copie du dossier de bourse (PDF) est obligatoire.");
      }
    }
    if (bourse?.statut === "DEMANDE") {
      if (!bourse.rsu) {
        throw new BadRequestException("Le numéro / score RSU est obligatoire pour une demande de bourse.");
      }
      if (!hasFile(normalizedRsuDocumentUrl)) {
        throw new BadRequestException("L'attestation RSU (PDF) est obligatoire pour une demande de bourse.");
      }
      if (!hasFile(dto.bourse_attestation_revenu_url)) {
        throw new BadRequestException("L'attestation de revenu des parents (DGI) en PDF est obligatoire.");
      }
      if (!hasFile(dto.bourse_attestation_travail_url)) {
        throw new BadRequestException("L'attestation de travail et de salaire (ou de non-travail) des parents en PDF est obligatoire.");
      }
      if (!hasFile(dto.bourse_releve_bancaire_url)) {
        throw new BadRequestException("Le relevé bancaire des 3 derniers mois des parents en PDF est obligatoire.");
      }
    }
    const pieceBourse = (url?: string) => (bourse && hasFile(url) ? url!.trim() : null);

    if (normalizedCin) {
      const existingCinOwner = await this.prisma.personne.findUnique({
        where: { cin: normalizedCin },
        select: { id_personne: true },
      });

      if (existingCinOwner && existingCinOwner.id_personne !== personneId) {
        throw new BadRequestException("Cette CIN est déjà utilisée par un autre compte.");
      }
    }

    if (normalizedPassport) {
      const existingPassportOwner = await this.prisma.personne.findUnique({
        where: { passeport: normalizedPassport },
        select: { id_personne: true },
      });

      if (existingPassportOwner && existingPassportOwner.id_personne !== personneId) {
        throw new BadRequestException("Ce numéro de passeport est déjà utilisé par un autre compte.");
      }
    }

    if (normalizedTitreSejour) {
      const existingTitreOwner = await this.prisma.personne.findUnique({
        where: { titre_sejour: normalizedTitreSejour },
        select: { id_personne: true },
      });

      if (existingTitreOwner && existingTitreOwner.id_personne !== personneId) {
        throw new BadRequestException("Ce numéro de titre de séjour est déjà utilisé par un autre compte.");
      }
    }

    if (normalizedPhone) {
      const existingPhoneOwner = await this.prisma.personne.findFirst({
        where: {
          telephone: normalizedPhone,
          id_personne: { not: personneId },
        },
        select: { id_personne: true },
      });

      if (existingPhoneOwner) {
        throw new BadRequestException("Ce numéro de téléphone est déjà utilisé par un autre compte.");
      }
    }

    if (normalizedCne && normalizedCne !== MASSAR_HORS_SYSTEME) {
      const existingMassarOwner = await this.prisma.etudiant.findUnique({
        where: { code_massar: normalizedCne },
        select: { personne_id: true },
      });

      if (existingMassarOwner && existingMassarOwner.personne_id !== personneId) {
        throw new BadRequestException("Ce CNE / Code Massar est déjà utilisé par un autre étudiant.");
      }
    }

    const firstChoice = programChoices[0];

    try {
      return await this.prisma.$transaction(async (tx) => {
      const selectedFilieres = await tx.filiere.findMany({
        where: {
          id_filiere: {
            in: programChoices.map((choice) => choice.formationId),
          },
        },
        include: {
          departement: {
            select: {
              ecole_id: true,
              ecole: {
                select: { id_ecole: true, nom: true },
              },
            },
          },
        },
      });

      const selectedCampuses = await tx.campus.findMany({
        where: { id_campus: { in: Array.from(new Set(programChoices.map((choice) => choice.campusId))) } },
        select: { id_campus: true, nom: true, ville: true },
      });

      const selectedSchools = await tx.ecole.findMany({
        where: { id_ecole: { in: Array.from(new Set(programChoices.map((choice) => choice.schoolId))) } },
        select: { id_ecole: true, nom: true },
      });

      // Accréditations des filières choisies et campus qui en ont au moins une.
      const accreditations = await tx.accreditationFiliere.findMany({
        where: {
          OR: [
            { filiere_id: { in: programChoices.map((choice) => choice.formationId) } },
            { campus_id: { in: programChoices.map((choice) => choice.campusId) } },
          ],
        },
        select: { filiere_id: true, campus_id: true },
      });
      const ecolesDuCampus = await tx.ecoleCampus.findMany({
        where: { campus_id: { in: programChoices.map((choice) => choice.campusId) } },
        select: { ecole_id: true, campus_id: true },
      });

      const filiereById = new Map(selectedFilieres.map((f) => [f.id_filiere, f]));
      const campusById = new Map(selectedCampuses.map((campus) => [campus.id_campus, campus]));
      const schoolById = new Map(selectedSchools.map((school) => [school.id_ecole, school]));
      const firstFiliere = filiereById.get(firstChoice.formationId);

      if (!firstFiliere) {
        throw new BadRequestException(`Filière #${firstChoice.formationId} introuvable.`);
      }

      for (const choice of programChoices) {
        const filiere = filiereById.get(choice.formationId);
        if (!filiere) {
          throw new BadRequestException(`Filière #${choice.formationId} introuvable.`);
        }

        const expectedTypes =
          choice.programType === "INGENIERIE"
            ? [dto.diplomaType === "bac" ? "PREPA" : "CYCLE_INGENIEUR"]
            : [choice.programType]; // LICENCE, MASTER, DOCTORAT : même nom que le type de filière

        if (!expectedTypes.includes(filiere.type)) {
          throw new BadRequestException(`La filière du vœu #${programChoices.indexOf(choice) + 1} ne correspond pas au type de formation sélectionné.`);
        }

        const campus = campusById.get(choice.campusId);
        const school = schoolById.get(choice.schoolId);
        const campusLabel = `${campus?.nom || ""} ${campus?.ville || ""}`;

        if (!campus) {
          throw new BadRequestException(`Campus du vœu #${programChoices.indexOf(choice) + 1} introuvable.`);
        }

        if (!school) {
          throw new BadRequestException(`École du vœu #${programChoices.indexOf(choice) + 1} introuvable.`);
        }

        const numero = programChoices.indexOf(choice) + 1;
        if (filiere.departement.ecole_id !== school.id_ecole) {
          throw new BadRequestException(`La filière du vœu #${numero} n'appartient pas à l'école choisie.`);
        }

        const ecolesCampus = ecolesDuCampus.filter((ec) => ec.campus_id === campus.id_campus);
        if (ecolesCampus.length && !ecolesCampus.some((ec) => ec.ecole_id === school.id_ecole)) {
          throw new BadRequestException(`L'école du vœu #${numero} n'est pas présente à ${campus.ville}.`);
        }

        // Campus accrédité (Mohammedia, Essaouira) : la filière doit l'être sur ce campus.
        // Une filière pas encore rattachée au Ministère reste ouverte (la déclaration la signalera).
        const campusAccredite = accreditations.some((a) => a.campus_id === campus.id_campus);
        const accsFiliere = accreditations.filter((a) => a.filiere_id === filiere.id_filiere);
        if (
          campusAccredite &&
          accsFiliere.length &&
          !accsFiliere.some((a) => a.campus_id === campus.id_campus || a.campus_id === null)
        ) {
          throw new BadRequestException(`La filière du vœu #${numero} n'est pas accréditée à ${campus.ville}.`);
        }

        if (!campusAccredite && this.isEssaouiraCampus(campusLabel) && !this.isSanteSchool(school.nom) && !this.isEnvironmentSchool(school.nom)) {
          throw new BadRequestException("Le campus Essaouira propose uniquement SupTech Santé et SupTech Environnement.");
        }

        // Campus annexe sans accréditation propre : règle d'ouverture actuelle.
        if (!campusAccredite && this.isSidiBennourCampus(campusLabel)) {
          if (!this.isSanteSchool(school.nom)) {
            throw new BadRequestException("Le campus Sidi Bennour propose uniquement SupTech Santé.");
          }

          if (choice.programType !== "LICENCE" || !this.isAllowedSidiBennourFormation(filiere)) {
            throw new BadRequestException("Le campus Sidi Bennour propose uniquement les quatre licences autorisées.");
          }
        }
      }

      // 2. Mettre à jour les informations de Personne
      await tx.personne.update({
        where: { id_personne: personneId },
        data: {
          cin: normalizedCin || null,
          passeport: normalizedPassport || null,
          titre_sejour: normalizedTitreSejour || null,
          telephone: normalizedPhone || null,
          adresse: dto.adresse || null,
          sexe: normalizedSexe,
          lieu_naissance: dto.lieu_naissance?.trim() || null,
          ...famille,
          nationalite: dto.nationalite || null,
          date_naissance: dto.date_naissance ? new Date(dto.date_naissance) : null,
          photo_url: dto.photo_url || null,
          nom_ar: ministere.valeurs.nomAr,
          prenom_ar: ministere.valeurs.prenomAr,
        },
      });

      const dossierData = {
        candidat_id: candidat.id_candidat,
        campus_id: firstChoice.campusId,
        ecole_id: firstChoice.schoolId || firstFiliere.departement.ecole_id,
        statut: "SOUMIS",
        demande_bourse: hasBourse,
        fich_rsu: pieceBourse(normalizedRsuDocumentUrl),
        cin_url: dto.cin_url || null,
        bac_url: dto.bac_url || null,
        releve_notes_url: dto.releve_notes_url || null,
        date_soumission: new Date(),
      } as const;

      const dossier = latestExistingDossier
        ? await tx.dossierCandidature.update({
            where: { id_dossier: latestExistingDossier.id_dossier },
            data: dossierData,
          })
        : await tx.dossierCandidature.create({
            data: dossierData,
          });

      await tx.voeuCandidature.deleteMany({
        where: { dossier_id: dossier.id_dossier },
      });

      await tx.$executeRaw`
        UPDATE "DossierCandidature"
        SET
          diploma_type = ${dto.diplomaType || null},
          bac_type = ${dto.bacType || null},
          bac_type_other = ${dto.bacTypeOther || null},
          bac2_diploma_type = ${dto.bac2DiplomaType || null},
          bac2_field = ${dto.bac2Field || null},
          bac3_diploma_type = ${dto.bac3DiplomaType || null},
          bac3_field = ${dto.bac3Field || null},
          note_regionale = ${dto.noteRegionale ?? null},
          note_nationale = ${dto.noteNationale ?? null},
          note_bac_total = ${dto.noteBacTotal ?? null},
          notes_s1 = ${dto.notesS1 ?? null},
          notes_s2 = ${dto.notesS2 ?? null},
          notes_s3 = ${dto.notesS3 ?? null},
          notes_s4 = ${dto.notesS4 ?? null},
          notes_s5 = ${dto.notesS5 ?? null},
          notes_s6 = ${dto.notesS6 ?? null},
          cne = ${normalizedCne || null},
          document_type = ${documentType},
          diplome_bac_url = ${bacDiplomaUrl || null},
          releve_notes_bac_url = ${bacTranscriptUrl || null},
          diplome_bac2_url = ${dto.diplome_bac2_url || null},
          releve_notes_bac2_url = ${dto.releve_notes_bac2_url || null},
          diplome_bac3_url = ${dto.diplome_bac3_url || null},
          releve_notes_bac3_url = ${dto.releve_notes_bac3_url || null},
          justificatif_bourse_url = ${pieceBourse(dto.justificatif_bourse_url)},
          bourse_statut = ${bourse?.statut || "NON"},
          bourse_rsu = ${bourse?.rsu || null},
          bourse_type = ${bourse?.type || null},
          bourse_etablissement = ${bourse?.etablissement || null},
          bourse_province = ${bourse?.province || null},
          bourse_region = ${bourse?.region || null},
          bourse_attestation_travail_url = ${pieceBourse(dto.bourse_attestation_travail_url)},
          bourse_releve_bancaire_url = ${pieceBourse(dto.bourse_releve_bancaire_url)},
          bourse_attestation_revenu_url = ${pieceBourse(dto.bourse_attestation_revenu_url)},
          pays_origine = ${ministere.valeurs.pays},
          diplome_acces = ${ministere.valeurs.diplomeAcces},
          mention_diplome_acces = ${ministere.valeurs.mention},
          lieu_obtention_diplome = ${ministere.valeurs.lieuObtention},
          bac_serie = ${ministere.valeurs.serieBac},
          bac_annee = ${ministere.valeurs.anneeBac},
          handicap = ${ministere.valeurs.handicap},
          est_fonctionnaire = ${dto.est_fonctionnaire === true},
          annee_diplome_acces = ${ministere.valeurs.anneeDiplome},
          etablissement_diplome_acces = ${ministere.valeurs.etablissementDiplome},
          bac_mention = ${ministere.valeurs.mentionBac},
          bac_province = ${ministere.valeurs.provinceBac}
        WHERE id_dossier = ${dossier.id_dossier}
      `;

      // 5. Créer les VoeuCandidature correspondants
      for (let i = 0; i < programChoices.length; i++) {
        const choice = programChoices[i];
        await tx.voeuCandidature.create({
          data: {
            dossier_id: dossier.id_dossier,
            filiere_id: choice.formationId,
            campus_id: choice.campusId,
            ordre: i + 1,
          },
        });
      }

      return tx.dossierCandidature.findUnique({
        where: { id_dossier: dossier.id_dossier },
        include: {
          voeux: {
            orderBy: { ordre: "asc" },
            include: {
              filiere: true,
            },
          },
          campus: true,
          ecole: true,
        },
      });
      });
    } catch (error: any) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(`Erreur lors de la soumission du dossier pour personne #${personneId}: ${error?.message}`, error?.stack);

      if (error?.code === "P2002") {
        const target = Array.isArray(error?.meta?.target) ? error.meta.target.join(", ") : String(error?.meta?.target || "");
        if (target.includes("cin")) {
          throw new BadRequestException("Cette CIN est déjà utilisée par un autre compte.");
        }
        if (target.includes("email")) {
          throw new BadRequestException("Cette adresse email est déjà utilisée par un autre compte.");
        }
        if (target.includes("passeport")) {
          throw new BadRequestException("Ce numéro de passeport est déjà utilisé par un autre compte.");
        }
        if (target.includes("titre_sejour")) {
          throw new BadRequestException("Ce numéro de titre de séjour est déjà utilisé par un autre compte.");
        }
        if (target.includes("filiere_id")) {
          throw new BadRequestException("Vous avez sélectionné la même formation plusieurs fois. Chaque vœu doit contenir une formation différente.");
        }
        throw new BadRequestException("Une information unique existe déjà dans la base de données.");
      }

      if (error?.code === "P2003") {
        throw new BadRequestException("Une référence du dossier est invalide. Veuillez vérifier les choix de campus, école et formation.");
      }

      throw error;
    }
  }

  /**
   * Récupère le dossier de candidature soumis par le candidat
   */
  async findCandidatDossier(personneId: number) {
    const candidat = await this.prisma.candidat.findUnique({
      where: { personne_id: personneId },
    });

    if (!candidat) {
      return null;
    }

    const dossier = await this.prisma.dossierCandidature.findFirst({
      where: { candidat_id: candidat.id_candidat },
      orderBy: { date_soumission: "desc" },
      include: {
        candidat: {
          include: {
            personne: {
              select: {
                id_personne: true,
                nom: true,
                prenom: true,
                email_personnel: true,
                email_academique: true,
                telephone: true,
                cin: true,
                passeport: true, titre_sejour: true,
                date_naissance: true,
                nationalite: true,
                sexe: true,
                adresse: true,
                photo_url: true,
                nom_ar: true,
                prenom_ar: true,
                lieu_naissance: true,
                situation_familiale: true,
                parents_separes: true,
                pere_vivant: true,
                nom_pere: true,
                cin_pere: true,
                profession_pere: true,
                revenu_brut_pere: true,
                mere_vivante: true,
                nom_mere: true,
                cin_mere: true,
                profession_mere: true,
                revenu_brut_mere: true,
              },
            },
          },
        },
        voeux: {
          orderBy: { ordre: "asc" },
          include: {
            filiere: { include: { departement: { include: { ecole: { select: { id_ecole: true, nom: true } } } } } },
            campus: { select: { id_campus: true, nom: true, ville: true } },
          },
        },
        campus: true,
        ecole: true,
      },
    });

    if (!dossier) {
      return null;
    }

    return {
      ...dossier,
      personne: dossier.candidat?.personne || null,
    };
  }

  async generateCandidatReceiptPdf(personneId: number) {
    const dossier = await this.findCandidatDossier(personneId);
    if (!dossier) {
      throw new NotFoundException("Aucun dossier de candidature trouvé pour ce compte.");
    }
    const result = await buildAdmissionReceiptPdf(dossier);
    await this.prisma.$executeRaw`UPDATE "DossierCandidature" SET recu_telecharge_le = COALESCE(recu_telecharge_le, now()) WHERE id_dossier = ${dossier.id_dossier}`;
    return result;
  }

  private async ensureStudentForAdmittedDossier(tx: any, dossierId: number) {
    const dossier = await tx.dossierCandidature.findUnique({
      where: { id_dossier: dossierId },
      include: {
        candidat: { include: { personne: true } },
        voeux: {
          orderBy: { ordre: "asc" },
          include: { filiere: true },
        },
      },
    });

    if (!dossier?.candidat?.personne) {
      throw new BadRequestException("Le dossier n'est pas lié à un candidat valide.");
    }

    const personne = dossier.candidat.personne;
    // Find the wish that was accepted, otherwise default to first choice
    const acceptedChoice = dossier.voeux.find((v: any) => v.statut === "ADMIS") || dossier.voeux?.[0];
    if (!acceptedChoice?.filiere_id || !acceptedChoice?.filiere) {
      throw new BadRequestException("Aucun vœu admis avec filière valide n'est disponible pour ce dossier.");
    }

    const targetYearNumber = this.targetLevelNumberForAdmission(dossier, acceptedChoice);
    const [storedDossier] = await tx.$queryRaw<Array<{ cne: string | null }>>`
      SELECT cne
      FROM "DossierCandidature"
      WHERE id_dossier = ${dossierId}
      LIMIT 1
    `;

    let etudiant = await tx.etudiant.findUnique({
      where: { personne_id: personne.id_personne },
    });

    if (!etudiant) {
      etudiant = await tx.etudiant.create({
        data: {
          personne_id: personne.id_personne,
          campus_id: acceptedChoice.campus_id ?? dossier.campus_id,
          code_apogee: await this.generateApogeeCode(tx, dossier.id_dossier),
          code_massar: this.codeMassar(storedDossier?.cne),
          bac_note: dossier.note_bac_total ?? null,
          dernier_diplome: dossier.diploma_type ?? null,
          annee_reserve: targetYearNumber,
          ...this.donneesMinistere(dossier),
        },
      });
    } else {
      etudiant = await tx.etudiant.update({
        where: { id_etudiant: etudiant.id_etudiant },
        data: {
          campus_id: acceptedChoice.campus_id ?? dossier.campus_id,
          code_massar: this.codeMassar(storedDossier?.cne) || etudiant.code_massar,
          bac_note: dossier.note_bac_total ?? etudiant.bac_note,
          dernier_diplome: dossier.diploma_type ?? etudiant.dernier_diplome,
          annee_reserve: targetYearNumber,
          ...this.donneesMinistere(dossier),
        },
      });
    }

    await tx.compteUtilisateur.updateMany({
      where: { personne_id: personne.id_personne },
      data: { role_principal: "ETUDIANT" },
    });

    const [annee, niveaux] = await Promise.all([
      tx.anneeUniversitaire.findFirst({
        orderBy: [{ est_active: "desc" }, { date_debut: "desc" }],
      }),
      tx.niveauEtude.findMany({
        orderBy: { id_niveau: "asc" },
      }),
    ]);

    const niveau = this.resolveAdmissionLevel(niveaux, targetYearNumber, acceptedChoice.filiere);

    if (annee && !etudiant.premiere_annee_inscription) {
      etudiant = await tx.etudiant.update({
        where: { id_etudiant: etudiant.id_etudiant },
        data: { premiere_annee_inscription: formatAnneeUniversitaire(annee.libelle) },
      });
    }

    if (annee && niveau) {
      await this.ensureAdmissionSeatAvailable(tx, {
        etudiantId: etudiant.id_etudiant,
        filiereId: acceptedChoice.filiere_id,
        anneeId: annee.id_annee,
        niveauId: niveau.id_niveau,
      });

      const inscription = await tx.inscriptionAnnuelle.upsert({
        where: {
          etudiant_id_annee_id: {
            etudiant_id: etudiant.id_etudiant,
            annee_id: annee.id_annee,
          },
        },
        update: {
          filiere_id: acceptedChoice.filiere_id,
          niveau_id: niveau.id_niveau,
          status: "ACTIVE",
        },
        create: {
          etudiant_id: etudiant.id_etudiant,
          annee_id: annee.id_annee,
          filiere_id: acceptedChoice.filiere_id,
          niveau_id: niveau.id_niveau,
          status: "ACTIVE",
        },
      });

      await autoAssignSections(tx, {
        filiereId: acceptedChoice.filiere_id,
        anneeId: annee.id_annee,
        niveauId: niveau.id_niveau,
        inscriptionId: inscription.id_inscription,
      });
    }

    if (annee && dossier.decision_bourse === "ATTRIBUEE") {
      const existing = await tx.bourse.findFirst({
        where: { etudiant_id: etudiant.id_etudiant, annee_id: annee.id_annee },
      });

      if (existing) {
        await tx.bourse.update({
          where: { id_bourse: existing.id_bourse },
          data: {
            taux: dossier.taux_bourse ?? 0,
            decision: "ATTRIBUEE",
            type_selection: "ETUDE_DOSSIER",
          },
        });
      } else {
        await tx.bourse.create({
          data: {
            etudiant_id: etudiant.id_etudiant,
            annee_id: annee.id_annee,
            type_selection: "ETUDE_DOSSIER",
            taux: dossier.taux_bourse ?? 0,
            decision: "ATTRIBUEE",
          },
        });
      }
    }

    return etudiant;
  }

  private targetLevelNumberForAdmission(dossier: any, acceptedChoice: any) {
    const diploma = this.normalizeLabel(dossier?.diploma_type);
    const type = String(acceptedChoice?.filiere?.type || "");

    if (type === "MASTER") return 1;
    if (type === "CYCLE_INGENIEUR") return diploma.includes("bac+3") || diploma.includes("bac+4") ? 2 : 1;
    if (type === "LICENCE") return diploma.includes("bac+2") ? 3 : 1;
    return 1;
  }

  private resolveAdmissionLevel(levels: any[], targetYearNumber: number, filiere: any) {
    if (!levels?.length) {
      throw new BadRequestException("Aucun niveau d'etude n'est configure.");
    }

    const duration = Number(filiere?.duree_annees) || 1;
    const typeLevels = levels.filter((level) => this.levelMatchesFiliereType(level, filiere?.type));
    const sourceLevels = typeLevels.length ? typeLevels : levels;
    const compatibleLevels = sourceLevels.filter((level) => {
      const levelNumber = extractLevelNumberFromNiveau(level);
      return isNiveauCompatibleWithFiliereType(filiere?.type, level) && (!levelNumber || levelNumber <= duration);
    });
    const pool = compatibleLevels.length ? compatibleLevels : sourceLevels;

    return (
      pool.find((level) => extractLevelNumberFromNiveau(level) === targetYearNumber) ||
      pool[targetYearNumber - 1] ||
      pool[0]
    );
  }

  private levelMatchesFiliereType(level: { code?: string | null; nom?: string | null }, type?: string | null) {
    return getFiliereTypeFromNiveau(level) === type;
  }

  private async ensureAdmissionSeatAvailable(
    tx: any,
    params: { etudiantId: number; filiereId: number; anneeId: number; niveauId: number },
  ) {
    let [capacity] = await tx.$queryRaw<Array<{ capacite_max: number }>>`
      SELECT capacite_max
      FROM "FiliereNiveauCapacite"
      WHERE filiere_id = ${params.filiereId}
        AND annee_id = ${params.anneeId}
        AND niveau_id = ${params.niveauId}
      LIMIT 1
    `;

    let maxCapacity = capacity?.capacite_max;

    if (maxCapacity === undefined || maxCapacity === null) {
      // Fallback to Filiere.capacite_max
      const filiere = await tx.filiere.findUnique({
        where: { id_filiere: params.filiereId },
        select: { capacite_max: true },
      });
      maxCapacity = filiere?.capacite_max ?? 100; // Default to 100 if none is set

      // Auto-create FiliereNiveauCapacite so it exists for future queries
      await tx.filiereNiveauCapacite.create({
        data: {
          filiere_id: params.filiereId,
          annee_id: params.anneeId,
          niveau_id: params.niveauId,
          capacite_max: maxCapacity,
        },
      });
    }

    const reservedSeats = await tx.inscriptionAnnuelle.count({
      where: {
        filiere_id: params.filiereId,
        annee_id: params.anneeId,
        niveau_id: params.niveauId,
        etudiant_id: { not: params.etudiantId },
        status: { notIn: ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any },
      },
    });

    if (reservedSeats >= maxCapacity) {
      throw new BadRequestException("La capacite de cette filiere et de ce niveau est deja atteinte.");
    }
  }

  /** « be » n'est pas un code Massar (unique) : la déclaration le déduit du pays ou de la série du bac. */
  private codeMassar(cne?: string | null) {
    return cne && cne.toLowerCase() !== MASSAR_HORS_SYSTEME ? cne : null;
  }

  /** Informations Ministère saisies à l'inscription en ligne, recopiées dans la fiche étudiant (seulement si renseignées). */
  private donneesMinistere(dossier: any) {
    const postBac = Boolean(dossier.diploma_type) && dossier.diploma_type !== "bac";
    const valeurs = {
      pays_origine: dossier.pays_origine,
      diplome_acces: dossier.diplome_acces,
      specialite_diplome_acces: postBac ? dossier.bac3_field || dossier.bac2_field : null,
      mention_diplome_acces: dossier.mention_diplome_acces,
      lieu_obtention_diplome: dossier.lieu_obtention_diplome,
      bac_serie: dossier.bac_serie,
      bac_annee: dossier.bac_annee,
      handicap: dossier.handicap,
      est_fonctionnaire: dossier.est_fonctionnaire,
      // Mention du bac : celle du diplôme d'accès pour un bachelier, celle saisie à part pour un Bac+2/Bac+3.
      bac_mention: postBac ? dossier.bac_mention : dossier.mention_diplome_acces,
    };
    return Object.fromEntries(Object.entries(valeurs).filter(([, v]) => v !== null && v !== undefined && v !== ""));
  }

  private async generateApogeeCode(tx: any, dossierId: number) {
    const year = new Date().getFullYear();
    const base = `APG-${year}-${String(dossierId).padStart(5, "0")}`;
    let code = base;
    let suffix = 1;

    while (await tx.etudiant.findUnique({ where: { code_apogee: code } })) {
      suffix += 1;
      code = `${base}-${suffix}`;
    }

    return code;
  }
}
