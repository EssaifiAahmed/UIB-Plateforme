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
import { EcolesService } from "./ecoles.service";
import { CreateEcoleDto } from "./dto/create-ecole.dto";
import { UpdateEcoleDto } from "./dto/update-ecole.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Écoles / Facultés")
@ApiBearerAuth()
@Controller("ecoles")
export class EcolesController {
  constructor(private readonly ecolesService: EcolesService) {}

  // ── CREATE ──────────────────────────────────────────────
  @Post()
  @ApiOperation({ summary: "Créer une nouvelle école / faculté" })
  @ApiResponse({ status: 201, description: "École créée avec succès." })
  @ApiResponse({ status: 400, description: "Université parente introuvable." })
  @ApiResponse({ status: 403, description: "Accès refusé." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateEcoleDto) {
    return this.ecolesService.create(dto);
  }

  // ── READ ALL ────────────────────────────────────────────
  @Get()
  @ApiOperation({ summary: "Lister toutes les écoles (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des écoles." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.ecolesService.findAll(query.page, query.limit);
  }

  // ── READ ONE ────────────────────────────────────────────
  @Get(":id")
  @ApiOperation({ summary: "Obtenir une école par son ID" })
  @ApiResponse({ status: 200, description: "École trouvée." })
  @ApiResponse({ status: 404, description: "École introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.ecolesService.findOne(id);
  }

  // ── UPDATE ──────────────────────────────────────────────
  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour une école" })
  @ApiResponse({ status: 200, description: "École mise à jour." })
  @ApiResponse({ status: 404, description: "École introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateEcoleDto,
  ) {
    return this.ecolesService.update(id, dto);
  }

  // ── DELETE ──────────────────────────────────────────────
  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une école" })
  @ApiResponse({ status: 200, description: "École supprimée." })
  @ApiResponse({ status: 404, description: "École introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.ecolesService.remove(id);
  }
}
