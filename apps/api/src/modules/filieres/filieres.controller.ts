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
import { FilieresService } from "./filieres.service";
import { CreateFiliereDto } from "./dto/create-filiere.dto";
import { UpdateFiliereDto } from "./dto/update-filiere.dto";
import { UpdateNiveauCapaciteDto } from "./dto/update-niveau-capacite.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Filières")
@ApiBearerAuth()
@Controller("filieres")
export class FilieresController {
  constructor(private readonly filieresService: FilieresService) {}

  @Post()
  @ApiOperation({ summary: "Créer une nouvelle filière" })
  @ApiResponse({ status: 201, description: "Filière créée avec succès." })
  @ApiResponse({
    status: 400,
    description: "Département parent introuvable.",
  })
  @ApiResponse({ status: 403, description: "Accès refusé." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateFiliereDto) {
    return this.filieresService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les filières (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des filières." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.filieresService.findAll(query.page, query.limit, query.ecoleId);
  }

  @Get("capacites")
  @ApiOperation({ summary: "Lister les capacites d'accueil par filiere" })
  @ApiResponse({ status: 200, description: "Capacites des filieres." })
  @UseGuards(JwtAuthGuard)
  findCapacities(@Query() query: PaginationQueryDto) {
    return this.filieresService.findCapacities(query.ecoleId);
  }

  @Patch(":id/niveaux/:niveauId/capacite")
  @ApiOperation({ summary: "Mettre a jour la capacite d'un niveau dans une filiere" })
  @ApiResponse({ status: 200, description: "Capacite du niveau mise a jour." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateNiveauCapacity(
    @Param("id", ParseIntPipe) id: number,
    @Param("niveauId", ParseIntPipe) niveauId: number,
    @Body() dto: UpdateNiveauCapaciteDto,
  ) {
    return this.filieresService.updateNiveauCapacity(id, niveauId, dto.annee_id, dto.capacite_max);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une filière par son ID" })
  @ApiResponse({ status: 200, description: "Filière trouvée." })
  @ApiResponse({ status: 404, description: "Filière introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.filieresService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour une filière" })
  @ApiResponse({ status: 200, description: "Filière mise à jour." })
  @ApiResponse({ status: 404, description: "Filière introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateFiliereDto,
  ) {
    return this.filieresService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une filière" })
  @ApiResponse({ status: 200, description: "Filière supprimée." })
  @ApiResponse({ status: 404, description: "Filière introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.filieresService.remove(id);
  }
}
