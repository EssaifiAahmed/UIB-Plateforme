import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateDemandeDocumentDto } from "./dto/create-demande-document.dto";
import { UpdateDemandeDocumentDto } from "./dto/update-demande-document.dto";

@Injectable()
export class DemandesDocumentsService {
  private readonly logger = new Logger(DemandesDocumentsService.name);
  private readonly defaultDocumentTypes = [
    { value: "ATTESTATION_INSCRIPTION", label: "Attestation d'inscription", actif: true, canevas_url: null },
    { value: "CERTIFICAT_SCOLARITE", label: "Certificat de scolarite", actif: true, canevas_url: null },
    { value: "RELEVE_NOTES", label: "Releve de notes", actif: true, canevas_url: null },
    { value: "ATTESTATION_REUSSITE", label: "Attestation de reussite", actif: true, canevas_url: null },
  ];
  private readonly documentTypeLabels: Record<string, string> = {
    ATTESTATION_INSCRIPTION: "Attestation d'inscription",
    CERTIFICAT_SCOLARITE: "Certificat de scolarite",
    RELEVE_NOTES: "Releve de notes",
    ATTESTATION_REUSSITE: "Attestation de reussite",
    DIPLOME: "Diplome",
  };
  private readonly allowedDocumentTypes = new Set(Object.keys(this.documentTypeLabels));

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateDemandeDocumentDto) {
    const typeDocument = this.normalizeDocumentType(dto.type_document);
    const etudiant = await this.prisma.etudiant.findUnique({
      where: { id_etudiant: dto.etudiant_id },
      select: { id_etudiant: true },
    });
    if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);

    if (dto.traitee_par) {
      const agent = await this.prisma.agentScolarite.findUnique({
        where: { id_agent: dto.traitee_par },
      });
      if (!agent) throw new BadRequestException(`Agent scolarité #${dto.traitee_par} introuvable.`);
    }

    this.logger.log(`Création d'une demande de document pour l'étudiant #${dto.etudiant_id}`);
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('DemandeDocument:id_demande'))`;
        await tx.$executeRaw`
          SELECT setval(
            pg_get_serial_sequence('"DemandeDocument"', 'id_demande'),
            COALESCE((SELECT MAX(id_demande) FROM "DemandeDocument"), 0) + 1,
            false
          )
        `;

        return tx.demandeDocument.create({
          data: {
            etudiant_id: dto.etudiant_id,
            type_document: typeDocument as any,
            statut: dto.statut ?? "EN_ATTENTE",
            ...(dto.traitee_par ? { traitee_par: dto.traitee_par } : {}),
          },
        });
      });
    } catch (error: any) {
      this.logger.error(`Erreur creation demande document: ${error?.message || error}`);
      throw new BadRequestException("Impossible d'enregistrer la demande de document. Verifiez le profil et le type de document.");
    }
  }

  private normalizeDocumentType(type?: any) {
    const normalized = String(type || "").trim().toUpperCase();
    if (!this.allowedDocumentTypes.has(normalized)) {
      throw new BadRequestException(`Type de document invalide: ${type || "-"}.`);
    }
    return normalized;
  }

  private async resolveEtudiant(personneId: number, email?: string) {
    const normalizedEmail = email?.trim().toLowerCase();
    const numericPersonneId = Number(personneId);
    const orConditions: any[] = [];
    if (Number.isFinite(numericPersonneId) && numericPersonneId > 0) {
      orConditions.push({ personne_id: numericPersonneId });
    }
    if (normalizedEmail) {
      orConditions.push(
        { personne: { email_academique: normalizedEmail } },
        { personne: { email_personnel: normalizedEmail } },
      );
    }
    if (!orConditions.length) {
      return null;
    }

    return this.prisma.etudiant.findFirst({
      where: {
        OR: orConditions,
      },
      select: { id_etudiant: true },
    });
  }

  async createForPersonne(personneId: number, dto: any, email?: string) {
    const etudiant = await this.resolveEtudiant(personneId, email);
    if (!etudiant) throw new BadRequestException(`Profil etudiant introuvable.`);

    return this.create({
      etudiant_id: etudiant.id_etudiant,
      type_document: this.normalizeDocumentType(dto.type_document) as any,
      statut: "EN_ATTENTE" as any,
    });
  }

  async findAll(page: number, limit: number, ecoleId?: number, campusId?: number) {
    const safePage = Number.isFinite(Number(page)) && Number(page) > 0 ? Number(page) : 1;
    const safeLimit = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Number(limit) : 20;
    const skip = (safePage - 1) * safeLimit;

    const whereClause: any = {};
    if (ecoleId || campusId) {
      whereClause.etudiant = {
        ...(campusId ? { campus_id: campusId } : {}),
      };

      if (ecoleId) {
        whereClause.etudiant.OR = [
          {
            inscriptions: {
              some: {
                filiere: {
                  departement: {
                    ecole_id: ecoleId,
                  },
                },
              },
            },
          },
          {
            personne: {
              candidat: {
                is: {
                  dossiers: {
                    some: {
                      ecole_id: ecoleId,
                      voeux: {
                        some: {
                          statut: "ADMIS",
                          filiere: {
                            departement: {
                              ecole_id: ecoleId,
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ];
      }
    }

    const [data, total] = await Promise.all([
      this.prisma.demandeDocument.findMany({
        skip,
        take: safeLimit,
        where: whereClause,
        orderBy: { date_demande: "desc" },
        include: {
          etudiant: { include: { personne: { select: { nom: true, prenom: true } } } },
          agent: { include: { personne: { select: { nom: true, prenom: true } } } },
        },
      }),
      this.prisma.demandeDocument.count({
        where: whereClause,
      }),
    ]);

    return {
      data,
      meta: { total, page: safePage, limit: safeLimit, totalPages: Math.ceil(total / safeLimit) },
    };
  }

  async findByEtudiant(etudiantId: number) {
    return this.prisma.demandeDocument.findMany({
      where: { etudiant_id: etudiantId },
      include: {
        agent: { include: { personne: { select: { nom: true, prenom: true } } } },
      },
      orderBy: { date_demande: "desc" },
    });
  }

  async findByPersonne(personneId: number, email?: string) {
    const etudiant = await this.resolveEtudiant(personneId, email);
    if (!etudiant) return [];
    return this.findByEtudiant(etudiant.id_etudiant);
  }

  async findDocumentTypes(ecoleId?: number) {
    const latest = await this.prisma.auditLog.findFirst({
      where: {
        entite: "DocumentTypeConfig",
        entite_id: ecoleId ?? null,
      },
      orderBy: [{ date_action: "desc" }, { id_audit: "desc" }],
      select: { nouvelle_valeur: true },
    });

    if (!latest?.nouvelle_valeur) {
      return { data: this.defaultDocumentTypes };
    }

    try {
      return { data: JSON.parse(latest.nouvelle_valeur) };
    } catch {
      return { data: this.defaultDocumentTypes };
    }
  }

  async updateDocumentTypes(ecoleId: number | undefined, types: any[], compteId?: number) {
    const normalizedTypes = this.defaultDocumentTypes.map((defaultType) => {
      const incoming = types.find((item) => item.value === defaultType.value) || {};
      return {
        ...defaultType,
        label: incoming.label || defaultType.label,
        actif: incoming.actif !== false,
        canevas_url: incoming.canevas_url || null,
      };
    });

    await this.prisma.auditLog.create({
      data: {
        compte_id: compteId,
        action: "UPSERT",
        entite: "DocumentTypeConfig",
        entite_id: ecoleId,
        nouvelle_valeur: JSON.stringify(normalizedTypes),
      },
    });

    return { data: normalizedTypes };
  }

  async findOne(id: number) {
    const demande = await this.prisma.demandeDocument.findUnique({
      where: { id_demande: id },
      include: {
        etudiant: { include: { personne: true } },
        agent: { include: { personne: true } },
      },
    });

    if (!demande) {
      throw new NotFoundException(`Demande #${id} introuvable`);
    }

    return demande;
  }

  private async findRequestForGeneration(id: number) {
    const demande = await this.prisma.demandeDocument.findUnique({
      where: { id_demande: id },
      include: {
        agent: { include: { personne: { select: { nom: true, prenom: true } } } },
        etudiant: {
          include: {
            personne: {
              include: {
                candidat: {
                  include: {
                    dossiers: {
                      orderBy: { date_soumission: "desc" },
                      include: {
                        campus: true,
                        ecole: true,
                        voeux: {
                          orderBy: { ordre: "asc" },
                          include: {
                            filiere: {
                              include: {
                                departement: { include: { ecole: true } },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            campus: true,
            inscriptions: {
              orderBy: { date_inscription: "desc" },
              take: 1,
              include: {
                annee: true,
                niveau: true,
                groupe: { include: { section: true } },
                filiere: {
                  include: {
                    departement: { include: { ecole: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!demande) {
      throw new NotFoundException(`Demande #${id} introuvable`);
    }
    return demande;
  }

  private resolveAcademicContext(etudiant: any) {
    const inscription = etudiant.inscriptions?.[0] || {};
    const dossiers = etudiant.personne?.candidat?.dossiers || [];
    const voeuEntries = dossiers.flatMap((dossier: any) =>
      (dossier.voeux || []).map((voeu: any) => ({ voeu, dossier })),
    );
    const admittedEntry =
      voeuEntries.find(({ voeu, dossier }: any) => voeu.statut === "ADMIS" || dossier.statut === "ADMIS") ||
      voeuEntries.find(({ voeu }: any) => Boolean(voeu.filiere)) ||
      (dossiers[0] ? { voeu: null, dossier: dossiers[0] } : null);

    const admissionFiliere = admittedEntry?.voeu?.filiere || {};
    const admissionDossier = admittedEntry?.dossier || {};
    const filiere = inscription.filiere || admissionFiliere || {};

    return {
      inscription,
      filiere,
      niveau: inscription.niveau || {},
      section: inscription.groupe?.section,
      campus: etudiant.campus || admissionDossier.campus || {},
      ecole: filiere.departement?.ecole || admissionDossier.ecole || {},
    };
  }

  private buildDocumentPreview(demande: any, document: any) {
    const etudiant = demande.etudiant;
    const personne = etudiant.personne || {};
    const { inscription, filiere, niveau, section, campus, ecole } = this.resolveAcademicContext(etudiant);
    const fullName = [personne.prenom, personne.nom].filter(Boolean).join(" ").trim() || "-";

    return {
      title: this.documentTypeLabels[demande.type_document] || demande.type_document,
      type: demande.type_document,
      numero_document: document.numero_document,
      date_generation: document.date_generation,
      etudiant: {
        id_etudiant: etudiant.id_etudiant,
        nom_complet: fullName,
        nom: personne.nom || "-",
        prenom: personne.prenom || "-",
        code_apogee: etudiant.code_apogee || "-",
        code_massar: etudiant.code_massar || "-",
        cin: personne.cin || personne.passeport || "-",
        date_naissance: personne.date_naissance,
        email: personne.email_academique || personne.email_personnel || "-",
      },
      scolarite: {
        ecole: ecole?.nom || "-",
        campus: campus?.nom || campus?.ville || "-",
        filiere: filiere.nom || "-",
        niveau: niveau.nom || "-",
        section: section ? `Section ${section.numero}` : "-",
        annee_universitaire: inscription.annee?.libelle || "-",
        statut_inscription: inscription.status || "-",
      },
    };
  }

  async generateFromRequest(id: number, agentId?: number) {
    const demande = await this.findRequestForGeneration(id);

    if (demande.statut === "REFUSEE") {
      throw new BadRequestException("Impossible de generer un document pour une demande refusee.");
    }

    let document: any = null;
    const existingDocumentId = demande.fichier_url?.match(/^official-document:(\d+)$/)?.[1];
    if (existingDocumentId) {
      document = await this.prisma.documentOfficiel.findUnique({
        where: { id_document: Number(existingDocumentId) },
      });
    }

    if (!document) {
      const year = new Date().getFullYear();
      const baseNumber = `DOC-${demande.type_document}-${year}-${String(demande.id_demande).padStart(5, "0")}`;
      let numeroDocument = baseNumber;
      let suffix = 1;
      while (await this.prisma.documentOfficiel.findUnique({ where: { numero_document: numeroDocument } })) {
        numeroDocument = `${baseNumber}-${suffix}`;
        suffix += 1;
      }

      const inscription = demande.etudiant.inscriptions?.[0];
      document = await this.prisma.documentOfficiel.create({
        data: {
          etudiant_id: demande.etudiant_id,
          annee_id: inscription?.annee_id || null,
          type: demande.type_document,
          numero_document: numeroDocument,
          langue: "fr",
          duree_conservation: "VIE",
        },
      });
    }

    const updatedDemande = await this.prisma.demandeDocument.update({
      where: { id_demande: id },
      data: {
        statut: "ACCEPTEE",
        fichier_url: `official-document:${document.id_document}`,
        ...(agentId ? { traitee_par: agentId } : {}),
      },
      include: {
        etudiant: { include: { personne: { select: { nom: true, prenom: true } } } },
        agent: { include: { personne: { select: { nom: true, prenom: true } } } },
      },
    });

    return {
      demande: updatedDemande,
      document,
      preview: this.buildDocumentPreview(demande, document),
    };
  }

  async update(id: number, dto: UpdateDemandeDocumentDto) {
    await this.findOne(id);

    if (dto.etudiant_id) {
      const etudiant = await this.prisma.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } });
      if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
    }

    if (dto.traitee_par) {
      const agent = await this.prisma.agentScolarite.findUnique({ where: { id_agent: dto.traitee_par } });
      if (!agent) throw new BadRequestException(`Agent scolarité #${dto.traitee_par} introuvable.`);
    }

    this.logger.log(`Mise à jour de la demande #${id}`);
    return this.prisma.demandeDocument.update({
      where: { id_demande: id },
      data: dto,
    });
  }

  async remove(id: number) {
    const demande = await this.prisma.demandeDocument.findUnique({
      where: { id_demande: id },
      select: { id_demande: true },
    });
    if (!demande) throw new NotFoundException(`Demande #${id} introuvable`);

    this.logger.log(`Suppression de la demande #${id}`);
    return this.prisma.demandeDocument.delete({ where: { id_demande: id } });
  }
}
