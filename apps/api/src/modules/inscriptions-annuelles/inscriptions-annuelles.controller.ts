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
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { InscriptionsAnnuellesService } from "./inscriptions-annuelles.service";
import { CreateInscriptionDto } from "./dto/create-inscription.dto";
import { UpdateInscriptionDto } from "./dto/update-inscription.dto";
import { AssignSectionDto } from "./dto/assign-section.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Inscriptions Annuelles")
@ApiBearerAuth()
@Controller("inscriptions-annuelles")
export class InscriptionsAnnuellesController {
  constructor(private readonly inscriptionsService: InscriptionsAnnuellesService) {}

  @Post()
  @ApiOperation({ summary: "Créer une nouvelle inscription" })
  @ApiResponse({ status: 201, description: "Inscription créée." })
  @ApiResponse({ status: 400, description: "Entités liées introuvables." })
  @ApiResponse({ status: 409, description: "L'étudiant est déjà inscrit pour cette année." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateInscriptionDto) {
    return this.inscriptionsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les inscriptions (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des inscriptions." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.inscriptionsService.findAll(query.page, query.limit, query.ecoleId, query.campusId);
  }

  @Get("etudiant/:etudiantId")
  @ApiOperation({ summary: "Récupérer l'historique des inscriptions d'un étudiant" })
  @ApiResponse({ status: 200, description: "Liste des inscriptions de l'étudiant." })
  @UseGuards(JwtAuthGuard)
  findByEtudiant(@Param("etudiantId", ParseIntPipe) etudiantId: number) {
    return this.inscriptionsService.findByEtudiant(etudiantId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une inscription par son ID" })
  @ApiResponse({ status: 200, description: "Inscription trouvée." })
  @ApiResponse({ status: 404, description: "Inscription introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.inscriptionsService.findOne(id);
  }

  @Patch(":id/section")
  @ApiOperation({ summary: "Affecter une inscription a une section" })
  @ApiResponse({ status: 200, description: "Section affectee." })
  @ApiResponse({ status: 400, description: "Section incompatible ou pleine." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  assignSection(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: AssignSectionDto,
  ) {
    return this.inscriptionsService.assignSection(id, dto.section_id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour une inscription" })
  @ApiResponse({ status: 200, description: "Inscription mise à jour." })
  @ApiResponse({ status: 404, description: "Inscription introuvable." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateInscriptionDto,
  ) {
    return this.inscriptionsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une inscription" })
  @ApiResponse({ status: 200, description: "Inscription supprimée." })
  @ApiResponse({ status: 404, description: "Inscription introuvable." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.inscriptionsService.remove(id);
  }
}
