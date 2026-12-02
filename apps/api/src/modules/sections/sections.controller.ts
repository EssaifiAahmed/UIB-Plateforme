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
import { SectionsService } from "./sections.service";
import { CreateSectionDto } from "./dto/create-section.dto";
import { UpdateSectionDto } from "./dto/update-section.dto";
import { CloneSectionsDto } from "./dto/clone-sections.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Sections")
@ApiBearerAuth()
@Controller("sections")
export class SectionsController {
  constructor(private readonly sectionsService: SectionsService) {}

  @Post()
  @ApiOperation({ summary: "Créer une nouvelle section" })
  @ApiResponse({ status: 201, description: "Section créée avec succès." })
  @ApiResponse({ status: 400, description: "Relations invalides." })
  @ApiResponse({ status: 409, description: "Section existante." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateSectionDto) {
    return this.sectionsService.create(dto);
  }

  @Post("clone-from-previous-year")
  @ApiOperation({ summary: "Cloner les sections de l'annee precedente vers une annee cible" })
  @ApiResponse({ status: 201, description: "Sections clonees ou deja disponibles." })
  @ApiResponse({ status: 400, description: "Aucune section source disponible." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  cloneFromPreviousYear(@Body() dto: CloneSectionsDto) {
    return this.sectionsService.cloneFromPreviousYear(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les sections (paginé et filtré)" })
  @ApiResponse({ status: 200, description: "Liste des sections." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.sectionsService.findAll(query.page, query.limit, query.filiereId, query.niveauId, query.anneeId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une section par son ID" })
  @ApiResponse({ status: 200, description: "Section trouvée." })
  @ApiResponse({ status: 404, description: "Section introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.sectionsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour une section" })
  @ApiResponse({ status: 200, description: "Section mise à jour." })
  @ApiResponse({ status: 404, description: "Section introuvable." })
  @ApiResponse({ status: 409, description: "Section existante." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateSectionDto,
  ) {
    return this.sectionsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une section" })
  @ApiResponse({ status: 200, description: "Section supprimée." })
  @ApiResponse({ status: 404, description: "Section introuvable." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.sectionsService.remove(id);
  }
}
