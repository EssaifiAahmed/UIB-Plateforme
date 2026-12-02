import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateDemandeCongeDto } from "./dto/create-demande-conge.dto";
import { UpdateDemandeCongeDto } from "./dto/update-demande-conge.dto";

@Injectable()
export class DemandesCongesService {
  private readonly logger = new Logger(DemandesCongesService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateDemandeCongeDto) {
    if (dto.date_fin < dto.date_debut) {
      throw new BadRequestException("La date de fin doit être postérieure ou égale à la date de début.");
    }

    const prof = await this.prisma.professeur.findUnique({ where: { id_prof: dto.prof_id } });
    if (!prof) throw new BadRequestException(`Professeur #${dto.prof_id} introuvable.`);

    this.logger.log(`Création d'une demande de congé pour le professeur #${dto.prof_id}`);
    return this.prisma.demandeConge.create({
      data: {
        prof_id: dto.prof_id,
        date_debut: dto.date_debut,
        date_fin: dto.date_fin,
        nb_jours: dto.nb_jours,
        motif: dto.motif,
        statut: dto.statut ?? "SOUMISE",
      },
    });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.demandeConge.findMany({
        skip,
        take: limit,
        orderBy: { date_soumission: "desc" },
        include: {
          prof: { include: { personne: { select: { nom: true, prenom: true } } } },
        },
      }),
      this.prisma.demandeConge.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const demande = await this.prisma.demandeConge.findUnique({
      where: { id_conge: id },
      include: {
        prof: { include: { personne: true } },
        approbateur_dp: { include: { personne: { select: { nom: true, prenom: true } } } },
        validateur_rh: { include: { personne: { select: { nom: true, prenom: true } } } },
      },
    });

    if (!demande) {
      throw new NotFoundException(`Demande de congé #${id} introuvable`);
    }

    return demande;
  }

  async update(id: number, dto: UpdateDemandeCongeDto) {
    const existing = await this.findOne(id);

    const dateDebut = dto.date_debut ?? existing.date_debut;
    const dateFin = dto.date_fin ?? existing.date_fin;

    if (dateFin < dateDebut) {
      throw new BadRequestException("La date de fin doit être postérieure ou égale à la date de début.");
    }

    if (dto.prof_id) {
      const prof = await this.prisma.professeur.findUnique({ where: { id_prof: dto.prof_id } });
      if (!prof) throw new BadRequestException(`Professeur #${dto.prof_id} introuvable.`);
    }

    this.logger.log(`Mise à jour de la demande de congé #${id}`);
    return this.prisma.demandeConge.update({
      where: { id_conge: id },
      data: {
        ...(dto.prof_id !== undefined && { prof_id: dto.prof_id }),
        ...(dto.date_debut !== undefined && { date_debut: dto.date_debut }),
        ...(dto.date_fin !== undefined && { date_fin: dto.date_fin }),
        ...(dto.nb_jours !== undefined && { nb_jours: dto.nb_jours }),
        ...(dto.motif !== undefined && { motif: dto.motif }),
        ...(dto.statut !== undefined && { statut: dto.statut }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression de la demande de congé #${id}`);
    return this.prisma.demandeConge.delete({ where: { id_conge: id } });
  }
}
