import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateTransfertCampusDto } from "./dto/create-transfert-campus.dto";
import { UpdateTransfertCampusDto } from "./dto/update-transfert-campus.dto";

@Injectable()
export class TransfertsCampusService {
  private readonly logger = new Logger(TransfertsCampusService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateTransfertCampusDto) {
    if (dto.campus_origine_id === dto.campus_destination_id) {
      throw new BadRequestException("Le campus de destination doit être différent du campus d'origine.");
    }

    const [etudiant, campusOrigine, campusDestination] = await Promise.all([
      this.prisma.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } }),
      this.prisma.campus.findUnique({ where: { id_campus: dto.campus_origine_id } }),
      this.prisma.campus.findUnique({ where: { id_campus: dto.campus_destination_id } }),
    ]);

    if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
    if (!campusOrigine) throw new BadRequestException(`Campus origine #${dto.campus_origine_id} introuvable.`);
    if (!campusDestination) throw new BadRequestException(`Campus destination #${dto.campus_destination_id} introuvable.`);

    this.logger.log(`Création d'un transfert de campus pour l'étudiant #${dto.etudiant_id}`);
    return this.prisma.transfertCampus.create({ data: dto });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.transfertCampus.findMany({
        skip,
        take: limit,
        orderBy: { date_transfert: "desc" },
        include: {
          etudiant: { include: { personne: { select: { nom: true, prenom: true } } } },
        },
      }),
      this.prisma.transfertCampus.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const transfert = await this.prisma.transfertCampus.findUnique({
      where: { id_transfert: id },
      include: {
        etudiant: { include: { personne: true } },
      },
    });

    if (!transfert) {
      throw new NotFoundException(`Transfert #${id} introuvable`);
    }

    return transfert;
  }

  async update(id: number, dto: UpdateTransfertCampusDto) {
    const existing = await this.findOne(id);

    const campusOrigineId = dto.campus_origine_id ?? existing.campus_origine_id;
    const campusDestId = dto.campus_destination_id ?? existing.campus_destination_id;

    if (campusOrigineId === campusDestId) {
      throw new BadRequestException("Le campus de destination doit être différent du campus d'origine.");
    }

    if (dto.etudiant_id) {
      const etudiant = await this.prisma.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } });
      if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
    }

    this.logger.log(`Mise à jour du transfert #${id}`);
    return this.prisma.transfertCampus.update({
      where: { id_transfert: id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression du transfert #${id}`);
    return this.prisma.transfertCampus.delete({ where: { id_transfert: id } });
  }
}
