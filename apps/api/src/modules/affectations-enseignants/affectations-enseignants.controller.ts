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
import { AffectationsEnseignantsService } from "./affectations-enseignants.service";
import { CreateAffectationEnseignantDto } from "./dto/create-affectation.dto";
import { UpdateAffectationEnseignantDto } from "./dto/update-affectation.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Affectations des Enseignants")
@ApiBearerAuth()
@Controller("affectations-enseignants")
export class AffectationsEnseignantsController {
  constructor(private readonly affectationsService: AffectationsEnseignantsService) {}

  @Post()
  @ApiOperation({ summary: "Créer une nouvelle affectation enseignant" })
  @ApiResponse({ status: 201, description: "Affectation créée avec succès." })
  @ApiResponse({ status: 400, description: "Relations (Prof, Élément, Année...) introuvables." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateAffectationEnseignantDto, @Request() req: any) {
    const scopeEcoleId = req.user?.roles?.includes("DIRECTEUR_PEDAGOGIQUE")
      ? req.user.ecole_id
      : undefined;
    return this.affectationsService.create(dto, scopeEcoleId);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les affectations (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des affectations." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.affectationsService.findAll(query.page, query.limit);
  }

  @Get("prof/:profId/annee/:anneeId")
  @ApiOperation({ summary: "Récupérer la charge horaire d'un professeur pour une année" })
  @ApiResponse({ status: 200, description: "Liste des affectations du professeur." })
  @UseGuards(JwtAuthGuard)
  findByProfAndAnnee(
    @Param("profId", ParseIntPipe) profId: number,
    @Param("anneeId", ParseIntPipe) anneeId: number,
    @Request() req: any,
  ) {
    const scopeEcoleId = req.user?.roles?.includes("DIRECTEUR_PEDAGOGIQUE")
      ? req.user.ecole_id
      : undefined;
    return this.affectationsService.findByProfAndAnnee(profId, anneeId, scopeEcoleId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une affectation par son ID" })
  @ApiResponse({ status: 200, description: "Affectation trouvée." })
  @ApiResponse({ status: 404, description: "Affectation introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number, @Request() req: any) {
    const scopeEcoleId = req.user?.roles?.includes("DIRECTEUR_PEDAGOGIQUE")
      ? req.user.ecole_id
      : undefined;
    return this.affectationsService.findOne(id, scopeEcoleId);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour une affectation" })
  @ApiResponse({ status: 200, description: "Affectation mise à jour." })
  @ApiResponse({ status: 404, description: "Affectation introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateAffectationEnseignantDto,
    @Request() req: any,
  ) {
    const scopeEcoleId = req.user?.roles?.includes("DIRECTEUR_PEDAGOGIQUE")
      ? req.user.ecole_id
      : undefined;
    return this.affectationsService.update(id, dto, scopeEcoleId);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une affectation" })
  @ApiResponse({ status: 200, description: "Affectation supprimée." })
  @ApiResponse({ status: 404, description: "Affectation introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number, @Request() req: any) {
    const scopeEcoleId = req.user?.roles?.includes("DIRECTEUR_PEDAGOGIQUE")
      ? req.user.ecole_id
      : undefined;
    return this.affectationsService.remove(id, scopeEcoleId);
  }
}
