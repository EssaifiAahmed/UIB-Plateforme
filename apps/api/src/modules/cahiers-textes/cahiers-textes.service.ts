import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateCahierTexteDto } from "./dto/create-cahier-texte.dto";
import { CahierTexteQueryDto } from "./dto/cahier-texte-query.dto";

const includeGraph = {
  annee: true,
  prof: { include: { personne: true, ecole: true, campus: true } },
  filiere: { include: { departement: { include: { ecole: true } } } },
  niveau: true,
  section: true,
  groupe: true,
  element: { include: { module: true } },
  affectation: true,
};

@Injectable()
export class CahiersTextesService {
  private readonly logger = new Logger(CahiersTextesService.name);
  private tableReady = false;

  constructor(private prisma: PrismaService) {}

  private async ensureTable() {
    if (this.tableReady) return;

    await (this.prisma as any).$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "CahierTexte" (
        "id_cahier" SERIAL PRIMARY KEY,
        "prof_id" INTEGER NOT NULL,
        "annee_id" INTEGER NOT NULL,
        "filiere_id" INTEGER NOT NULL,
        "element_id" INTEGER NOT NULL,
        "affectation_id" INTEGER,
        "niveau_id" INTEGER,
        "section_id" INTEGER,
        "groupe_id" INTEGER,
        "semestre" "Semestre" NOT NULL,
        "cycle" TEXT,
        "date_seance" DATE NOT NULL,
        "heure_debut" TEXT NOT NULL,
        "heure_fin" TEXT NOT NULL,
        "activites" TEXT NOT NULL,
        "objectifs" TEXT NOT NULL,
        "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "CahierTexte_prof_id_fkey" FOREIGN KEY ("prof_id") REFERENCES "Professeur"("id_prof") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "CahierTexte_annee_id_fkey" FOREIGN KEY ("annee_id") REFERENCES "AnneeUniversitaire"("id_annee") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "CahierTexte_filiere_id_fkey" FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "CahierTexte_element_id_fkey" FOREIGN KEY ("element_id") REFERENCES "Element"("id_element") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "CahierTexte_affectation_id_fkey" FOREIGN KEY ("affectation_id") REFERENCES "AffectationEnseignant"("id_affectation") ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT "CahierTexte_niveau_id_fkey" FOREIGN KEY ("niveau_id") REFERENCES "NiveauEtude"("id_niveau") ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT "CahierTexte_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "Section"("id_section") ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT "CahierTexte_groupe_id_fkey" FOREIGN KEY ("groupe_id") REFERENCES "Groupe"("id_groupe") ON DELETE SET NULL ON UPDATE CASCADE
      );
    `);
    await (this.prisma as any).$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "CahierTexte_annee_id_filiere_id_semestre_idx" ON "CahierTexte"("annee_id", "filiere_id", "semestre");`);
    await (this.prisma as any).$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "CahierTexte_prof_id_annee_id_idx" ON "CahierTexte"("prof_id", "annee_id");`);
    await (this.prisma as any).$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "CahierTexte_date_seance_idx" ON "CahierTexte"("date_seance");`);

    this.tableReady = true;
  }

  async create(dto: CreateCahierTexteDto) {
    await this.ensureTable();

    const [prof, annee, filiere, element] = await Promise.all([
      this.prisma.professeur.findUnique({ where: { id_prof: dto.prof_id } }),
      this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } }),
      this.prisma.filiere.findUnique({
        where: { id_filiere: dto.filiere_id },
        include: { departement: { select: { ecole_id: true } } },
      }),
      this.prisma.element.findUnique({ where: { id_element: dto.element_id } }),
    ]);

    if (!prof) throw new BadRequestException(`Professeur #${dto.prof_id} introuvable.`);
    if (!annee) throw new BadRequestException(`Annee #${dto.annee_id} introuvable.`);
    if (!filiere) throw new BadRequestException(`Filiere #${dto.filiere_id} introuvable.`);
    if (!element) throw new BadRequestException(`Element #${dto.element_id} introuvable.`);

    if (dto.affectation_id) {
      const affectation = await this.prisma.affectationEnseignant.findUnique({
        where: { id_affectation: dto.affectation_id },
      });
      if (!affectation) throw new BadRequestException(`Affectation #${dto.affectation_id} introuvable.`);
      if (affectation.prof_id !== dto.prof_id || affectation.element_id !== dto.element_id || affectation.annee_id !== dto.annee_id) {
        throw new BadRequestException("L'affectation ne correspond pas au professeur, a l'element ou a l'annee.");
      }
    }

    this.logger.log(`Creation cahier de texte prof #${dto.prof_id} filiere #${dto.filiere_id}`);
    return (this.prisma as any).cahierTexte.create({
      data: {
        ...dto,
        date_seance: new Date(dto.date_seance),
      },
      include: includeGraph,
    });
  }

  async findAll(query: CahierTexteQueryDto) {
    await this.ensureTable();

    const where: any = {};

    if (query.anneeId) where.annee_id = query.anneeId;
    if (query.filiereId) where.filiere_id = query.filiereId;
    if (query.profId) where.prof_id = query.profId;
    if (query.semestre) where.semestre = query.semestre;
    if (query.ecoleId) {
      where.filiere = { departement: { ecole_id: query.ecoleId } };
    }
    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { activites: { contains: term, mode: "insensitive" } },
        { objectifs: { contains: term, mode: "insensitive" } },
        { filiere: { nom: { contains: term, mode: "insensitive" } } },
        { element: { nom: { contains: term, mode: "insensitive" } } },
        { element: { module: { nom: { contains: term, mode: "insensitive" } } } },
        { prof: { personne: { nom: { contains: term, mode: "insensitive" } } } },
        { prof: { personne: { prenom: { contains: term, mode: "insensitive" } } } },
      ];
    }

    return (this.prisma as any).cahierTexte.findMany({
      where,
      include: includeGraph,
      orderBy: [{ date_seance: "desc" }, { created_at: "desc" }],
    });
  }
}
