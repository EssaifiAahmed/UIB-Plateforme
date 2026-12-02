import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  Query,
  Request,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { ProfesseursService } from "./professeurs.service";
import { CreateProfesseurDto } from "./dto/create-professeur.dto";
import { UpdateProfesseurDto } from "./dto/update-professeur.dto";
import { UpdateProfesseurAccessDto } from "./dto/update-professeur-access.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Professeurs")
@ApiBearerAuth()
@Controller("professeurs")
export class ProfesseursController {
  constructor(private readonly professeursService: ProfesseursService) {}

  // ── REGISTER (CREATE) ──────────────────────────────────
  @Post()
  @ApiOperation({
    summary: "Inscrire un nouveau professeur",
    description:
      "Crée un compte utilisateur, une fiche Personne et un profil Professeur dans une transaction atomique.",
  })
  @ApiResponse({
    status: 201,
    description: "Professeur inscrit avec succès.",
  })
  @ApiResponse({
    status: 409,
    description: "Email ou CIN déjà utilisé.",
  })
  @ApiResponse({ status: 403, description: "Accès refusé." })
  @Roles("SUPER_ADMIN", "AGENT_RH", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateProfesseurDto, @Request() req: any) {
    const roles = req.user?.roles || [];
    const scopedDto = roles.includes("DIRECTEUR_PEDAGOGIQUE")
      ? {
          ...dto,
          ecole_id: req.user.ecole_id,
          campus_id: req.user.campus_id,
        }
      : dto;

    return this.professeursService.create(scopedDto);
  }

  // ── LIST ALL ────────────────────────────────────────────
  @Get()
  @ApiOperation({ summary: "Lister tous les professeurs (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des professeurs." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto, @Request() req: any) {
    const roles = req.user?.roles || [];
    const ecoleId = roles.includes("DIRECTEUR_PEDAGOGIQUE")
      ? req.user.ecole_id
      : query.ecoleId;
    const campusId = roles.includes("DIRECTEUR_PEDAGOGIQUE")
      ? req.user.campus_id
      : query.campusId;

    return this.professeursService.findAll(
      query.page,
      query.limit,
      ecoleId,
      campusId,
    );
  }

  // ── GET ONE ─────────────────────────────────────────────
  @Get("me")
  @ApiOperation({ summary: "Obtenir le profil du professeur connecte" })
  @ApiResponse({ status: 200, description: "Professeur connecte." })
  @Roles("PROFESSEUR")
  @UseGuards(JwtAuthGuard, RolesGuard)
  findMe(@Request() req: any) {
    return this.professeursService.findByPersonne(req.user.personne_id || req.user.sub);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir le profil complet d'un professeur" })
  @ApiResponse({ status: 200, description: "Professeur trouvé." })
  @ApiResponse({ status: 404, description: "Professeur introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.professeursService.findOne(id);
  }

  // ── UPDATE ──────────────────────────────────────────────
  @Patch(":id/access")
  @ApiOperation({
    summary: "Mettre a jour les autorisations inter-ecoles d'un professeur",
    description:
      "Reserve au SuperAdmin: definit l'ecole principale et les filieres autorisees dans les autres ecoles.",
  })
  @ApiResponse({ status: 200, description: "Acces professeur mis a jour." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateAccess(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateProfesseurAccessDto,
  ) {
    return this.professeursService.updateAccess(id, dto);
  }

  @Patch(":id")
  @ApiOperation({
    summary: "Mettre à jour un professeur",
    description:
      "Met à jour les champs Personne et/ou Professeur dans une transaction.",
  })
  @ApiResponse({ status: 200, description: "Professeur mis à jour." })
  @ApiResponse({ status: 404, description: "Professeur introuvable." })
  @ApiResponse({ status: 409, description: "CIN déjà utilisé." })
  @Roles("SUPER_ADMIN", "AGENT_RH")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateProfesseurDto,
  ) {
    return this.professeursService.update(id, dto);
  }

  // ── DELETE ──────────────────────────────────────────────
  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un professeur" })
  @ApiResponse({ status: 200, description: "Professeur supprimé." })
  @ApiResponse({ status: 404, description: "Professeur introuvable." })
  @Roles("SUPER_ADMIN", "AGENT_RH")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.professeursService.remove(id);
  }
}
