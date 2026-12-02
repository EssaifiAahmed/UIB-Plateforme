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
import { UniversitesService } from "./universites.service";
import { CreateUniversiteDto } from "./dto/create-universite.dto";
import { UpdateUniversiteDto } from "./dto/update-universite.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Universités")
@ApiBearerAuth()
@Controller("universites")
export class UniversitesController {
  constructor(private readonly universitesService: UniversitesService) {}

  // ── CREATE ──────────────────────────────────────────────
  @Post()
  @ApiOperation({ summary: "Créer une nouvelle université" })
  @ApiResponse({ status: 201, description: "Université créée avec succès." })
  @ApiResponse({ status: 403, description: "Accès refusé." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateUniversiteDto) {
    return this.universitesService.create(dto);
  }

  // ── READ ALL ────────────────────────────────────────────
  @Get()
  @ApiOperation({ summary: "Lister toutes les universités (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des universités." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.universitesService.findAll(query.page, query.limit);
  }

  // ── READ ONE ────────────────────────────────────────────
  @Get(":id")
  @ApiOperation({ summary: "Obtenir une université par son ID" })
  @ApiResponse({ status: 200, description: "Université trouvée." })
  @ApiResponse({ status: 404, description: "Université introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.universitesService.findOne(id);
  }

  // ── UPDATE ──────────────────────────────────────────────
  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour une université" })
  @ApiResponse({ status: 200, description: "Université mise à jour." })
  @ApiResponse({ status: 404, description: "Université introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateUniversiteDto,
  ) {
    return this.universitesService.update(id, dto);
  }

  // ── DELETE ──────────────────────────────────────────────
  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une université" })
  @ApiResponse({ status: 200, description: "Université supprimée." })
  @ApiResponse({ status: 404, description: "Université introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.universitesService.remove(id);
  }
}
