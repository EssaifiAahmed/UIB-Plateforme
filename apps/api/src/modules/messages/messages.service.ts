import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateMessageDto } from "./dto/create-message.dto";
import { UpdateMessageDto } from "./dto/update-message.dto";

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateMessageDto) {
    const [expediteur, destinataire] = await Promise.all([
      this.prisma.personne.findUnique({ where: { id_personne: dto.expediteur_id } }),
      this.prisma.personne.findUnique({ where: { id_personne: dto.destinataire_id } }),
    ]);

    if (!expediteur) throw new BadRequestException(`Expéditeur #${dto.expediteur_id} introuvable.`);
    if (!destinataire) throw new BadRequestException(`Destinataire #${dto.destinataire_id} introuvable.`);

    this.logger.log(`Création d'un message de #${dto.expediteur_id} à #${dto.destinataire_id}`);
    return this.prisma.message.create({
      data: {
        ...dto,
        est_lu: dto.est_lu ?? false,
      },
    });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.message.findMany({
        skip,
        take: limit,
        orderBy: { date_envoi: "desc" },
        include: {
          expediteur: { select: { nom: true, prenom: true } },
          destinataire: { select: { nom: true, prenom: true } },
        },
      }),
      this.prisma.message.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findByDestinataire(destinataireId: number) {
    return this.prisma.message.findMany({
      where: { destinataire_id: destinataireId },
      include: {
        expediteur: { select: { nom: true, prenom: true, email_academique: true } },
      },
      orderBy: { date_envoi: "desc" },
    });
  }

  async findByExpediteur(expediteurId: number) {
    return this.prisma.message.findMany({
      where: { expediteur_id: expediteurId },
      include: {
        destinataire: { select: { nom: true, prenom: true, email_academique: true } },
      },
      orderBy: { date_envoi: "desc" },
    });
  }

  async findOne(id: number) {
    const message = await this.prisma.message.findUnique({
      where: { id_message: id },
      include: {
        expediteur: { select: { nom: true, prenom: true, email_academique: true } },
        destinataire: { select: { nom: true, prenom: true, email_academique: true } },
      },
    });

    if (!message) {
      throw new NotFoundException(`Message #${id} introuvable`);
    }

    return message;
  }

  async update(id: number, dto: UpdateMessageDto) {
    await this.findOne(id);

    if (dto.expediteur_id) {
      const expediteur = await this.prisma.personne.findUnique({ where: { id_personne: dto.expediteur_id } });
      if (!expediteur) throw new BadRequestException(`Expéditeur #${dto.expediteur_id} introuvable.`);
    }

    if (dto.destinataire_id) {
      const destinataire = await this.prisma.personne.findUnique({ where: { id_personne: dto.destinataire_id } });
      if (!destinataire) throw new BadRequestException(`Destinataire #${dto.destinataire_id} introuvable.`);
    }

    this.logger.log(`Mise à jour du message #${id}`);
    return this.prisma.message.update({
      where: { id_message: id },
      data: dto,
    });
  }

  async markAsRead(id: number) {
    await this.findOne(id);
    return this.prisma.message.update({
      where: { id_message: id },
      data: { est_lu: true },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression du message #${id}`);
    return this.prisma.message.delete({ where: { id_message: id } });
  }
}
