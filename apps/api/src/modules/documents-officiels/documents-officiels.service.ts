import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateDocumentOfficielDto } from "./dto/create-document-officiel.dto";
import { UpdateDocumentOfficielDto } from "./dto/update-document-officiel.dto";

@Injectable()
export class DocumentsOfficielsService {
  private readonly logger = new Logger(DocumentsOfficielsService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateDocumentOfficielDto) {
    if (dto.etudiant_id) {
      const etudiant = await this.prisma.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } });
      if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
    }

    if (dto.annee_id) {
      const annee = await this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } });
      if (!annee) throw new BadRequestException(`Année #${dto.annee_id} introuvable.`);
    }

    if (dto.approuve_par) {
      const dp = await this.prisma.directeurPedagogique.findUnique({ where: { id_dp: dto.approuve_par } });
      if (!dp) throw new BadRequestException(`Directeur pédagogique #${dto.approuve_par} introuvable.`);
    }

    const existingDoc = await this.prisma.documentOfficiel.findUnique({
      where: { numero_document: dto.numero_document },
    });

    if (existingDoc) {
      throw new ConflictException(`Le document avec le numéro ${dto.numero_document} existe déjà.`);
    }

    this.logger.log(`Création d'un document officiel ${dto.numero_document}`);
    return this.prisma.documentOfficiel.create({
      data: {
        ...dto,
        langue: dto.langue ?? "fr",
        duree_conservation: dto.duree_conservation ?? "VIE",
      },
    });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.documentOfficiel.findMany({
        skip,
        take: limit,
        orderBy: { date_generation: "desc" },
        include: {
          etudiant: { include: { personne: { select: { nom: true, prenom: true } } } },
          annee: { select: { libelle: true } },
        },
      }),
      this.prisma.documentOfficiel.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const document = await this.prisma.documentOfficiel.findUnique({
      where: { id_document: id },
      include: {
        etudiant: { include: { personne: true } },
        annee: true,
        approbateur: { include: { personne: { select: { nom: true, prenom: true } } } },
      },
    });

    if (!document) {
      throw new NotFoundException(`Document #${id} introuvable`);
    }

    return document;
  }

  async update(id: number, dto: UpdateDocumentOfficielDto) {
    await this.findOne(id);

    if (dto.numero_document) {
      const existingDoc = await this.prisma.documentOfficiel.findFirst({
        where: { numero_document: dto.numero_document, id_document: { not: id } },
      });
      if (existingDoc) {
        throw new ConflictException(`Le document avec le numéro ${dto.numero_document} existe déjà.`);
      }
    }

    this.logger.log(`Mise à jour du document #${id}`);
    return this.prisma.documentOfficiel.update({
      where: { id_document: id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression du document #${id}`);
    return this.prisma.documentOfficiel.delete({ where: { id_document: id } });
  }
}
