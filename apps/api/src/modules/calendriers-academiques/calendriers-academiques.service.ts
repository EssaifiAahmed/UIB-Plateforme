import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateCalendrierAcademiqueDto } from "./dto/create-calendrier.dto";
import { UpdateCalendrierAcademiqueDto } from "./dto/update-calendrier.dto";

@Injectable()
export class CalendriersAcademiquesService {
  private readonly logger = new Logger(CalendriersAcademiquesService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateCalendrierAcademiqueDto) {
    // 1. Validate parent references
    const [annee, filiere, niveau] = await Promise.all([
      this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } }),
      this.prisma.filiere.findUnique({ where: { id_filiere: dto.filiere_id } }),
      this.prisma.niveauEtude.findUnique({ where: { id_niveau: dto.niveau_id } }),
    ]);

    if (!annee) throw new BadRequestException(`Année #${dto.annee_id} introuvable.`);
    if (!filiere) throw new BadRequestException(`Filière #${dto.filiere_id} introuvable.`);
    if (!niveau) throw new BadRequestException(`Niveau #${dto.niveau_id} introuvable.`);

    // 2. Check composite unique constraint
    const existing = await this.prisma.calendrierAcademique.findUnique({
      where: {
        annee_id_filiere_id_niveau_id: {
          annee_id: dto.annee_id,
          filiere_id: dto.filiere_id,
          niveau_id: dto.niveau_id,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        "Un calendrier académique existe déjà pour cette filière, cette année et ce niveau.",
      );
    }

    this.logger.log(`Création d'un calendrier pour Filière #${dto.filiere_id} en Année #${dto.annee_id}`);
    return this.prisma.calendrierAcademique.create({
      data: {
        annee_id: dto.annee_id,
        filiere_id: dto.filiere_id,
        niveau_id: dto.niveau_id,
        est_actif: dto.est_actif ?? true,
      },
    });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.calendrierAcademique.findMany({
        skip,
        take: limit,
        orderBy: [{ annee_id: "desc" }, { filiere_id: "asc" }],
        include: {
          annee: { select: { libelle: true } },
          filiere: { select: { nom: true, code: true } },
          niveau: { select: { nom: true } },
          _count: { select: { seances: true } },
        },
      }),
      this.prisma.calendrierAcademique.count(),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async createPublication(dto: any, user: any) {
    const filiereId = Number(dto.filiere_id);
    const niveauId = Number(dto.niveau_id);
    const ecoleId = Number(dto.ecole_id || user?.ecole_id);
    const campusId = Number(dto.campus_id || user?.campus_id);
    const sectionId = dto.section_id ? Number(dto.section_id) : null;

    if (!filiereId || !niveauId || !ecoleId || !campusId || !dto.semestre || !dto.file_url) {
      throw new BadRequestException("Filière, niveau, école, campus, semestre et fichier PDF sont requis.");
    }

    const [filiere, niveau, ecole, campus] = await Promise.all([
      this.prisma.filiere.findUnique({ where: { id_filiere: filiereId } }),
      this.prisma.niveauEtude.findUnique({ where: { id_niveau: niveauId } }),
      this.prisma.ecole.findUnique({ where: { id_ecole: ecoleId } }),
      this.prisma.campus.findUnique({ where: { id_campus: campusId } }),
    ]);

    if (!filiere) throw new BadRequestException(`Filière #${filiereId} introuvable.`);
    if (!niveau) throw new BadRequestException(`Niveau #${niveauId} introuvable.`);
    if (!ecole) throw new BadRequestException(`École #${ecoleId} introuvable.`);
    if (!campus) throw new BadRequestException(`Campus #${campusId} introuvable.`);

    const payload = {
      ecole_id: ecoleId,
      campus_id: campusId,
      filiere_id: filiereId,
      niveau_id: niveauId,
      section_id: sectionId,
      semestre: String(dto.semestre),
      file_url: String(dto.file_url),
      file_name: dto.file_name || "emploi-du-temps.pdf",
      statut: "ACTIF",
      published_at: new Date().toISOString(),
      published_by: user?.personne_id || null,
      filiere: { id_filiere: filiere.id_filiere, nom: filiere.nom, code: filiere.code, type: filiere.type },
      niveau: { id_niveau: niveau.id_niveau, nom: niveau.nom, code: niveau.code },
      ecole: { id_ecole: ecole.id_ecole, nom: ecole.nom },
      campus: { id_campus: campus.id_campus, nom: campus.nom, ville: campus.ville },
      section: sectionId ? { id_section: sectionId, numero: dto.section_numero || null } : null,
    };

    const [created] = await this.prisma.$queryRaw<any[]>`
      INSERT INTO "AuditLog" (compte_id, action, entite, entite_id, ancienne_valeur, nouvelle_valeur, date_action, adresse_ip)
      VALUES (${user?.compte_id || null}, 'CREATE', 'EmploiTempsPublication', ${filiereId}, null, ${JSON.stringify(payload)}, now(), null)
      RETURNING id_audit AS id_publication, nouvelle_valeur::jsonb AS payload, date_action
    `;

    await this.diffusePublicationNotification(payload);
    return this.mapPublicationRow(created);
  }

  async findPublications(query: any = {}) {
    const ecoleId = query.ecoleId ? Number(query.ecoleId) : null;
    const campusId = query.campusId ? Number(query.campusId) : null;
    const filiereId = query.filiereId ? Number(query.filiereId) : null;
    const niveauId = query.niveauId ? Number(query.niveauId) : null;

    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT id_audit AS id_publication, nouvelle_valeur::jsonb AS payload, date_action
      FROM "AuditLog"
      WHERE entite = 'EmploiTempsPublication'
        AND action = 'CREATE'
        AND (${ecoleId}::integer IS NULL OR (nouvelle_valeur::jsonb->>'ecole_id')::integer = ${ecoleId})
        AND (${campusId}::integer IS NULL OR (nouvelle_valeur::jsonb->>'campus_id')::integer = ${campusId})
        AND (${filiereId}::integer IS NULL OR (nouvelle_valeur::jsonb->>'filiere_id')::integer = ${filiereId})
        AND (${niveauId}::integer IS NULL OR (nouvelle_valeur::jsonb->>'niveau_id')::integer = ${niveauId})
      ORDER BY date_action DESC, id_audit DESC
      LIMIT 100
    `;

    return { data: rows.map((row) => this.mapPublicationRow(row)) };
  }

  async findMyPublication(personneId: number) {
    const etudiant = await this.prisma.etudiant.findUnique({
      where: { personne_id: personneId },
      include: {
        inscriptions: {
          orderBy: { id_inscription: "desc" },
          take: 1,
          include: {
            filiere: { include: { departement: true } },
            niveau: true,
            groupe: { include: { section: true } },
          },
        },
      },
    });
    const inscription = etudiant?.inscriptions?.[0];
    if (!etudiant || !inscription) {
      return { data: null };
    }

    const sectionId = inscription.groupe?.section?.id_section || null;
    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT id_audit AS id_publication, nouvelle_valeur::jsonb AS payload, date_action
      FROM "AuditLog"
      WHERE entite = 'EmploiTempsPublication'
        AND action = 'CREATE'
        AND (nouvelle_valeur::jsonb->>'campus_id')::integer = ${etudiant.campus_id}
        AND (nouvelle_valeur::jsonb->>'ecole_id')::integer = ${inscription.filiere.departement.ecole_id}
        AND (nouvelle_valeur::jsonb->>'filiere_id')::integer = ${inscription.filiere_id}
        AND (nouvelle_valeur::jsonb->>'niveau_id')::integer = ${inscription.niveau_id}
        AND (
          nouvelle_valeur::jsonb->>'section_id' IS NULL
          OR NULLIF(nouvelle_valeur::jsonb->>'section_id', '')::integer = ${sectionId}
        )
      ORDER BY date_action DESC, id_audit DESC
      LIMIT 1
    `;

    return { data: rows[0] ? this.mapPublicationRow(rows[0]) : null };
  }

  private mapPublicationRow(row: any) {
    const payload = row.payload || {};
    return {
      id_publication: row.id_publication,
      date_publication: row.date_action || payload.published_at,
      ...payload,
    };
  }

  private async diffusePublicationNotification(payload: any) {
    const activeYear = await this.prisma.anneeUniversitaire.findFirst({
      where: { est_active: true },
      orderBy: [{ date_debut: "desc" }, { id_annee: "desc" }],
    });
    if (!activeYear) return;

    const inscriptions = await this.prisma.inscriptionAnnuelle.findMany({
      where: {
        annee_id: activeYear.id_annee,
        status: "ACTIVE",
        filiere_id: payload.filiere_id,
        niveau_id: payload.niveau_id,
        etudiant: { campus_id: payload.campus_id },
        ...(payload.section_id
          ? {
              groupe: {
                section_id: payload.section_id,
              },
            }
          : {}),
      },
      select: { etudiant: { select: { personne_id: true } } },
    });

    const uniquePersonIds = Array.from(new Set(inscriptions.map((ins) => ins.etudiant.personne_id)));
    if (!uniquePersonIds.length) return;

    await this.prisma.notification.createMany({
      data: uniquePersonIds.map((destinataireId) => ({
        destinataire_id: destinataireId,
        canal: "PLATEFORME",
        sujet: "Nouvel emploi du temps publié",
        contenu: `Un nouvel emploi du temps est disponible pour ${payload.filiere?.nom || "votre filière"} - ${payload.niveau?.nom || "votre niveau"} (${payload.semestre}).`,
        est_lue: false,
      })),
    });
  }

  async findOne(id: number) {
    const edt = await this.prisma.calendrierAcademique.findUnique({
      where: { id_edt: id },
      include: {
        annee: true,
        filiere: true,
        niveau: true,
        seances: {
          include: {
            affectation: {
              include: {
                element: true,
                prof: { include: { personne: true } },
              },
            },
            salle: true,
          },
          orderBy: [{ jour: "asc" }, { heure_debut: "asc" }],
        },
      },
    });

    if (!edt) {
      throw new NotFoundException(`Calendrier #${id} introuvable`);
    }

    return edt;
  }

  async update(id: number, dto: UpdateCalendrierAcademiqueDto) {
    const existing = await this.findOne(id);

    // If changing unique fields, check conflict
    if (
      (dto.annee_id && dto.annee_id !== existing.annee_id) ||
      (dto.filiere_id && dto.filiere_id !== existing.filiere_id) ||
      (dto.niveau_id && dto.niveau_id !== existing.niveau_id)
    ) {
      const conflict = await this.prisma.calendrierAcademique.findUnique({
        where: {
          annee_id_filiere_id_niveau_id: {
            annee_id: dto.annee_id ?? existing.annee_id,
            filiere_id: dto.filiere_id ?? existing.filiere_id,
            niveau_id: dto.niveau_id ?? existing.niveau_id,
          },
        },
      });

      if (conflict && conflict.id_edt !== id) {
        throw new ConflictException(
          "Un calendrier académique existe déjà pour ces paramètres.",
        );
      }
    }

    this.logger.log(`Mise à jour du calendrier #${id}`);
    return this.prisma.calendrierAcademique.update({
      where: { id_edt: id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression du calendrier #${id}`);
    return this.prisma.calendrierAcademique.delete({
      where: { id_edt: id },
    });
  }
}
