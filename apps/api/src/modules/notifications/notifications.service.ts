import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateNotificationDto } from "./dto/create-notification.dto";
import { UpdateNotificationDto } from "./dto/update-notification.dto";

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private prisma: PrismaService) {}

  private normalizeId(value?: number | string | null) {
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric > 0 ? numeric : undefined;
  }

  private async getActiveYear() {
    return this.prisma.anneeUniversitaire.findFirst({
      where: { est_active: true },
      orderBy: [{ date_debut: "desc" }, { id_annee: "desc" }],
    });
  }

  private async insertNotification(data: {
    destinataire_id: number;
    canal: string;
    sujet: string;
    contenu: string;
    est_lue?: boolean;
    cible?: string | null;
    ecole_id?: number | null;
    campus_id?: number | null;
    filiere_id?: number | null;
    groupe_id?: number | null;
    etudiant_id?: number | null;
  }) {
    const [notification] = await this.prisma.$queryRawUnsafe<any[]>(
      `
        INSERT INTO "Notification"
          ("destinataire_id", "canal", "sujet", "contenu", "est_lue", "cible", "ecole_id", "campus_id", "filiere_id", "groupe_id", "etudiant_id")
        VALUES
          ($1, $2::"CanalNotif", $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *
      `,
      data.destinataire_id,
      data.canal,
      data.sujet,
      data.contenu,
      data.est_lue ?? false,
      data.cible ?? null,
      data.ecole_id ?? null,
      data.campus_id ?? null,
      data.filiere_id ?? null,
      data.groupe_id ?? null,
      data.etudiant_id ?? null,
    );
    return notification;
  }

  private async createScopedNotifications(personneIds: number[], dto: CreateNotificationDto) {
    const uniquePersonIds = Array.from(new Set(personneIds));

    for (const pId of uniquePersonIds) {
      await this.insertNotification({
        destinataire_id: pId,
        canal: dto.canal,
        sujet: dto.sujet,
        contenu: dto.contenu,
        est_lue: dto.est_lue ?? false,
        cible: dto.cible ?? null,
        ecole_id: dto.ecole_id ?? null,
        campus_id: dto.campus_id ?? null,
        filiere_id: dto.filiere_id ?? null,
        groupe_id: dto.groupe_id ?? null,
      });
    }

    return uniquePersonIds.length;
  }

  async create(dto: CreateNotificationDto) {
    if (dto.cible && dto.cible !== "ETUDIANT") {
      let personneIds: number[] = [];

      const activeYear = await this.getActiveYear();
      if (!activeYear) {
        throw new BadRequestException("Aucune année universitaire active.");
      }

      if (dto.cible === "TOUS") {
        const ecoleId = dto.ecole_id;
        if (!ecoleId) {
          throw new BadRequestException("ID de l'école (ecole_id) requis pour la diffusion générale.");
        }
        const inscriptions = await this.prisma.inscriptionAnnuelle.findMany({
          where: {
            annee_id: activeYear.id_annee,
            status: "ACTIVE",
            ...(dto.campus_id ? { etudiant: { campus_id: dto.campus_id } } : {}),
            filiere: {
              departement: {
                ecole_id: ecoleId,
              },
            },
          },
          select: { etudiant: { select: { personne_id: true } } },
        });
        personneIds = inscriptions.map((ins) => ins.etudiant.personne_id);
      } else if (dto.cible === "FILIERE") {
        if (!dto.filiere_id) {
          throw new BadRequestException("ID de la filière (filiere_id) requis pour la diffusion par filière.");
        }
        if (dto.ecole_id) {
          const filiere = await this.prisma.filiere.findFirst({
            where: {
              id_filiere: dto.filiere_id,
              departement: { ecole_id: dto.ecole_id },
            },
            select: { id_filiere: true },
          });
          if (!filiere) {
            throw new BadRequestException("La filiere cible ne correspond pas a l'ecole de l'agent.");
          }
        }
        const inscriptions = await this.prisma.inscriptionAnnuelle.findMany({
          where: {
            annee_id: activeYear.id_annee,
            status: "ACTIVE",
            filiere_id: dto.filiere_id,
            ...(dto.campus_id ? { etudiant: { campus_id: dto.campus_id } } : {}),
          },
          select: { etudiant: { select: { personne_id: true } } },
        });
        personneIds = inscriptions.map((ins) => ins.etudiant.personne_id);
      } else if (dto.cible === "GROUPE") {
        if (!dto.groupe_id) {
          throw new BadRequestException("ID du groupe (groupe_id) requis pour la diffusion par groupe.");
        }
        const inscriptions = await this.prisma.inscriptionAnnuelle.findMany({
          where: {
            annee_id: activeYear.id_annee,
            status: "ACTIVE",
            OR: [
              { groupe_id: dto.groupe_id },
              { groupes: { some: { groupe_id: dto.groupe_id } } },
            ],
            ...(dto.campus_id ? { etudiant: { campus_id: dto.campus_id } } : {}),
            ...(dto.ecole_id
              ? {
                  filiere: {
                    departement: {
                      ecole_id: dto.ecole_id,
                    },
                  },
                }
              : {}),
          },
          select: { etudiant: { select: { personne_id: true } } },
        });
        personneIds = inscriptions.map((ins) => ins.etudiant.personne_id);
      }

      if (personneIds.length === 0) {
        return {
          message: "Aucun étudiant actif trouvé pour cette cible.",
          count: 0,
        };
      }

      const sentCount = await this.createScopedNotifications(personneIds, dto);

      return {
        message: `${personneIds.length} notification(s) envoyée(s) avec succès.`,
        count: sentCount,
      };
    }

    let destinataireId = dto.destinataire_id;

    if (dto.cible === "ETUDIANT") {
      if (!dto.etudiant_id) {
        throw new BadRequestException("ID de l'étudiant (etudiant_id) requis pour le ciblage individuel.");
      }
      const activeYear = await this.getActiveYear();
      const etudiant = await this.prisma.etudiant.findUnique({
        where: { id_etudiant: dto.etudiant_id },
        select: {
          id_etudiant: true,
          personne_id: true,
          campus_id: true,
          inscriptions: {
            where: {
              status: "ACTIVE",
              ...(activeYear ? { annee_id: activeYear.id_annee } : {}),
            },
            orderBy: { date_inscription: "desc" },
            take: 1,
            select: {
              filiere_id: true,
              groupe_id: true,
              filiere: {
                select: {
                  departement: { select: { ecole_id: true } },
                },
              },
            },
          },
        },
      });
      if (!etudiant) {
        throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
      }
      const activeInscription = etudiant.inscriptions[0];
      if (dto.ecole_id && activeInscription?.filiere?.departement?.ecole_id !== dto.ecole_id) {
        throw new BadRequestException("L'etudiant cible ne correspond pas a l'ecole de l'agent.");
      }
      if (dto.campus_id && etudiant.campus_id !== dto.campus_id) {
        throw new BadRequestException("L'etudiant cible ne correspond pas au campus de l'agent.");
      }
      dto.filiere_id = dto.filiere_id ?? activeInscription?.filiere_id;
      dto.groupe_id = dto.groupe_id ?? activeInscription?.groupe_id ?? undefined;
      dto.etudiant_id = etudiant.id_etudiant;
      destinataireId = etudiant.personne_id;
    }

    if (!destinataireId) {
      throw new BadRequestException("Aucun destinataire ou cible spécifié.");
    }

    const destinataire = await this.prisma.personne.findUnique({
      where: { id_personne: destinataireId },
    });
    if (!destinataire) {
      throw new BadRequestException(`Personne #${destinataireId} introuvable.`);
    }

    this.logger.log(`Création d'une notification pour la personne #${destinataireId}`);
    return this.insertNotification({
      destinataire_id: destinataireId,
      canal: dto.canal,
      sujet: dto.sujet,
      contenu: dto.contenu,
      est_lue: dto.est_lue ?? false,
      cible: dto.cible ?? null,
      ecole_id: dto.ecole_id ?? null,
      campus_id: dto.campus_id ?? null,
      filiere_id: dto.filiere_id ?? null,
      groupe_id: dto.groupe_id ?? null,
      etudiant_id: dto.etudiant_id ?? null,
    });
  }

  async findAll(
    page: number,
    limit: number,
    filters: {
      ecoleId?: number;
      campusId?: number;
      filiereId?: number;
      etudiantId?: number;
      groupeId?: number;
    } = {},
  ) {
    const skip = (page - 1) * limit;
    const ecoleId = this.normalizeId(filters.ecoleId);
    const campusId = this.normalizeId(filters.campusId);
    const filiereId = this.normalizeId(filters.filiereId);
    const etudiantId = this.normalizeId(filters.etudiantId);
    const groupeId = this.normalizeId(filters.groupeId);
    const where: any = {};

    if (ecoleId || campusId || filiereId || etudiantId || groupeId) {
      const activeYear = await this.getActiveYear();

      if (!activeYear) {
        return {
          data: [],
          meta: { total: 0, page, limit, totalPages: 0 },
        };
      }

      const inscriptionWhere: any = {
        annee_id: activeYear.id_annee,
        status: "ACTIVE",
      };

      if (filiereId) inscriptionWhere.filiere_id = filiereId;
      if (groupeId) {
        inscriptionWhere.OR = [
          { groupe_id: groupeId },
          { groupes: { some: { groupe_id: groupeId } } },
        ];
      }
      if (ecoleId) {
        inscriptionWhere.filiere = {
          departement: {
            ecole_id: ecoleId,
          },
        };
      }

      const etudiantWhere: any = {
        inscriptions: {
          some: inscriptionWhere,
        },
      };

      if (campusId) etudiantWhere.campus_id = campusId;
      if (etudiantId) etudiantWhere.id_etudiant = etudiantId;

      const etudiants = await this.prisma.etudiant.findMany({
        where: etudiantWhere,
        select: {
          id_etudiant: true,
          personne_id: true,
          campus_id: true,
          inscriptions: {
            where: { status: "ACTIVE" },
            orderBy: { date_inscription: "desc" },
            take: 1,
            select: {
              filiere_id: true,
              groupe_id: true,
              filiere: {
                select: {
                  departement: { select: { ecole_id: true } },
                },
              },
            },
          },
        },
      });
      const personneIds = etudiants.map((etudiant) => etudiant.personne_id);

      if (personneIds.length === 0) {
        return {
          data: [],
          meta: { total: 0, page, limit, totalPages: 0 },
        };
      }

      where.destinataire_id = { in: personneIds };
    }

    const [data, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date_envoi: "desc" },
        include: {
          destinataire: {
            select: {
              nom: true,
              prenom: true,
              email_academique: true,
              etudiant: {
                select: {
                  id_etudiant: true,
                  code_apogee: true,
                  campus_id: true,
                  inscriptions: {
                    where: { status: "ACTIVE" },
                    orderBy: { date_inscription: "desc" },
                    take: 1,
                    select: {
                      filiere_id: true,
                      filiere: { select: { nom: true, code: true } },
                      groupe_id: true,
                      groupe: { select: { numero: true, type: true } },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findUnreadByDestinataire(destinataireId: number) {
    if (!destinataireId) return [];
    return this.findByDestinataire(destinataireId, { unreadOnly: true });
  }

  async findByDestinataire(destinataireId: number, options: { unreadOnly?: boolean } = {}) {
    if (!destinataireId) return [];
    const activeYear = await this.getActiveYear();
    const etudiant = await this.prisma.etudiant.findUnique({
      where: { personne_id: destinataireId },
      select: {
        id_etudiant: true,
        campus_id: true,
        inscriptions: {
          where: {
            status: "ACTIVE",
            ...(activeYear ? { annee_id: activeYear.id_annee } : {}),
          },
          orderBy: { date_inscription: "desc" },
          take: 1,
          select: {
            filiere_id: true,
            groupe_id: true,
            groupes: { select: { groupe_id: true } },
            filiere: {
              select: {
                departement: { select: { ecole_id: true } },
              },
            },
          },
        },
      },
    });
    const inscription = etudiant?.inscriptions?.[0];
    const ecoleId = inscription?.filiere?.departement?.ecole_id ?? null;
    const campusId = etudiant?.campus_id ?? null;
    const filiereId = inscription?.filiere_id ?? null;
    const groupeIds = Array.from(new Set([
      inscription?.groupe_id,
      ...(inscription?.groupes || []).map((membership: any) => membership.groupe_id),
    ].filter(Boolean)));
    const etudiantId = etudiant?.id_etudiant ?? null;

    return this.prisma.$queryRawUnsafe(
      `
        SELECT *
        FROM "Notification"
        WHERE "destinataire_id" = $1
          ${options.unreadOnly ? 'AND "est_lue" = false' : ""}
          AND ("ecole_id" IS NULL OR "ecole_id" = $2)
          AND ("campus_id" IS NULL OR "campus_id" = $3)
          AND ("filiere_id" IS NULL OR "filiere_id" = $4)
          AND ("groupe_id" IS NULL OR "groupe_id" = ANY($5::int[]))
          AND ("etudiant_id" IS NULL OR "etudiant_id" = $6)
        ORDER BY "date_envoi" DESC
      `,
      destinataireId,
      ecoleId,
      campusId,
      filiereId,
      groupeIds,
      etudiantId,
    );
  }

  async findOne(id: number) {
    const notification = await this.prisma.notification.findUnique({
      where: { id_notification: id },
      include: { destinataire: true },
    });

    if (!notification) {
      throw new NotFoundException(`Notification #${id} introuvable`);
    }

    return notification;
  }

  async update(id: number, dto: UpdateNotificationDto) {
    await this.findOne(id);

    if (dto.destinataire_id) {
      const destinataire = await this.prisma.personne.findUnique({ where: { id_personne: dto.destinataire_id } });
      if (!destinataire) throw new BadRequestException(`Personne #${dto.destinataire_id} introuvable.`);
    }

    this.logger.log(`Mise à jour de la notification #${id}`);
    return this.prisma.notification.update({
      where: { id_notification: id },
      data: dto,
    });
  }

  async markAsRead(id: number) {
    await this.findOne(id);
    return this.prisma.notification.update({
      where: { id_notification: id },
      data: { est_lue: true },
    });
  }

  async markAsReadForDestinataire(id: number, destinataireId: number) {
    const notification = await this.prisma.notification.findUnique({
      where: { id_notification: id },
      select: { id_notification: true, destinataire_id: true },
    });

    if (!notification || notification.destinataire_id !== destinataireId) {
      throw new NotFoundException(`Notification #${id} introuvable`);
    }

    return this.prisma.notification.update({
      where: { id_notification: id },
      data: { est_lue: true },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression de la notification #${id}`);
    return this.prisma.notification.delete({ where: { id_notification: id } });
  }
}
