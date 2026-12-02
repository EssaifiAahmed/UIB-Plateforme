import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateSeanceDto } from "./dto/create-seance.dto";
import { UpdateSeanceDto } from "./dto/update-seance.dto";
import { JourSemaine } from "@prisma/client";

@Injectable()
export class SeancesService {
  private readonly logger = new Logger(SeancesService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateSeanceDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Basic Validations
      const [edt, affectation] = await Promise.all([
        tx.calendrierAcademique.findUnique({ where: { id_edt: dto.edt_id } }),
        tx.affectationEnseignant.findUnique({ 
          where: { id_affectation: dto.affectation_id },
          include: { prof: true }
        }),
      ]);

      if (!edt) throw new BadRequestException(`Calendrier #${dto.edt_id} introuvable.`);
      if (!affectation) throw new BadRequestException(`Affectation #${dto.affectation_id} introuvable.`);

      if (dto.salle_id) {
        const salle = await tx.salle.findUnique({ where: { id_salle: dto.salle_id } });
        if (!salle) throw new BadRequestException(`Salle #${dto.salle_id} introuvable.`);
      }

      if (new Date(dto.heure_fin) <= new Date(dto.heure_debut)) {
        throw new BadRequestException("L'heure de fin doit être après l'heure de début.");
      }

      // 2. Conflict Detection: Room
      if (dto.salle_id) {
        const roomConflict = await tx.seance.findFirst({
          where: {
            salle_id: dto.salle_id,
            jour: dto.jour as JourSemaine,
            OR: [
              {
                heure_debut: { lt: dto.heure_fin },
                heure_fin: { gt: dto.heure_debut },
              },
            ],
          },
        });
        if (roomConflict) {
          throw new ConflictException(`La salle #${dto.salle_id} est déjà occupée sur ce créneau.`);
        }
      }

      // 3. Conflict Detection: Professor
      const profConflict = await tx.seance.findFirst({
        where: {
          affectation: { prof_id: affectation.prof_id },
          jour: dto.jour as JourSemaine,
          OR: [
            {
              heure_debut: { lt: dto.heure_fin },
              heure_fin: { gt: dto.heure_debut },
            },
          ],
        },
      });
      if (profConflict) {
        throw new ConflictException(`Le professeur #${affectation.prof_id} a déjà une autre séance sur ce créneau.`);
      }

      this.logger.log(`Création d'une séance pour l'EDT #${dto.edt_id}`);
      return tx.seance.create({
        data: {
          edt_id: dto.edt_id,
          affectation_id: dto.affectation_id,
          salle_id: dto.salle_id,
          jour: dto.jour as JourSemaine,
          heure_debut: dto.heure_debut,
          heure_fin: dto.heure_fin,
          conflit_salle: false,
          conflit_prof: false,
          salle_temp: dto.salle_temp,
        },
      });
    });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.seance.findMany({
        skip,
        take: limit,
        orderBy: [{ edt_id: "asc" }, { jour: "asc" }, { heure_debut: "asc" }],
        include: {
          affectation: {
            include: {
              element: { select: { nom: true } },
              prof: { include: { personne: { select: { nom: true, prenom: true } } } },
            },
          },
          salle: { select: { nom: true } },
        },
      }),
      this.prisma.seance.count(),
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

  async findByEdt(edtId: number) {
    return this.prisma.seance.findMany({
      where: { edt_id: edtId },
      include: {
        affectation: {
          include: {
            element: true,
            prof: { include: { personne: true } },
            section: true,
            groupe: true,
          },
        },
        salle: true,
      },
      orderBy: [{ jour: "asc" }, { heure_debut: "asc" }],
    });
  }

  async findOne(id: number) {
    const seance = await this.prisma.seance.findUnique({
      where: { id_seance: id },
      include: {
        edt: true,
        affectation: {
          include: {
            element: true,
            prof: { include: { personne: true } },
          },
        },
        salle: true,
      },
    });

    if (!seance) {
      throw new NotFoundException(`Séance #${id} introuvable`);
    }

    return seance;
  }

  async update(id: number, dto: UpdateSeanceDto) {
    await this.findOne(id);

    // Validate relations if updated
    if (dto.edt_id) {
      const edt = await this.prisma.calendrierAcademique.findUnique({ where: { id_edt: dto.edt_id } });
      if (!edt) throw new BadRequestException(`Calendrier #${dto.edt_id} introuvable.`);
    }
    if (dto.affectation_id) {
      const aff = await this.prisma.affectationEnseignant.findUnique({ where: { id_affectation: dto.affectation_id } });
      if (!aff) throw new BadRequestException(`Affectation #${dto.affectation_id} introuvable.`);
    }

    this.logger.log(`Mise à jour de la séance #${id}`);
    return this.prisma.seance.update({
      where: { id_seance: id },
      data: {
        ...dto,
        jour: dto.jour as JourSemaine | undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression de la séance #${id}`);
    return this.prisma.seance.delete({
      where: { id_seance: id },
    });
  }
}
