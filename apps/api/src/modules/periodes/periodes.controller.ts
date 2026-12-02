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
import { PeriodesService } from "./periodes.service";
import { CreatePeriodeDto } from "./dto/create-periode.dto";
import { UpdatePeriodeDto } from "./dto/update-periode.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Périodes")
@ApiBearerAuth()
@Controller("periodes")
export class PeriodesController {
  constructor(private readonly periodesService: PeriodesService) {}

  @Post()
  @ApiOperation({ summary: "Créer une nouvelle période" })
  @ApiResponse({ status: 201, description: "Période créée avec succès." })
  @ApiResponse({ status: 400, description: "Requête invalide (dates incohérentes ou année introuvable)." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreatePeriodeDto) {
    return this.periodesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les périodes (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des périodes." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.periodesService.findAll(query.page, query.limit);
  }

  @Get("annee/:anneeId")
  @ApiOperation({ summary: "Récupérer toutes les périodes d'une année universitaire spécifique" })
  @ApiResponse({ status: 200, description: "Liste des périodes pour l'année." })
  @UseGuards(JwtAuthGuard)
  findByAnnee(@Param("anneeId", ParseIntPipe) anneeId: number) {
    return this.periodesService.findByAnnee(anneeId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une période par son ID" })
  @ApiResponse({ status: 200, description: "Période trouvée." })
  @ApiResponse({ status: 404, description: "Période introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.periodesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour une période" })
  @ApiResponse({ status: 200, description: "Période mise à jour." })
  @ApiResponse({ status: 400, description: "Requête invalide (dates incohérentes ou année introuvable)." })
  @ApiResponse({ status: 404, description: "Période introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdatePeriodeDto,
  ) {
    return this.periodesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une période" })
  @ApiResponse({ status: 200, description: "Période supprimée." })
  @ApiResponse({ status: 404, description: "Période introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.periodesService.remove(id);
  }
}
