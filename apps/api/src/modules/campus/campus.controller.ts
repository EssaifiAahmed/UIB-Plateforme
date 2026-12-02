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
import { CampusService } from "./campus.service";
import { CreateCampusDto } from "./dto/create-campus.dto";
import { UpdateCampusDto } from "./dto/update-campus.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Campus")
@ApiBearerAuth()
@Controller("campus")
export class CampusController {
  constructor(private readonly campusService: CampusService) {}

  // ── CREATE ──────────────────────────────────────────────
  @Post()
  @ApiOperation({ summary: "Créer un nouveau campus" })
  @ApiResponse({ status: 201, description: "Campus créé avec succès." })
  @ApiResponse({ status: 400, description: "Université parente introuvable." })
  @ApiResponse({ status: 403, description: "Accès refusé." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateCampusDto) {
    return this.campusService.create(dto);
  }

  // ── READ ALL ────────────────────────────────────────────
  @Get()
  @ApiOperation({ summary: "Lister tous les campus (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des campus." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.campusService.findAll(query.page, query.limit);
  }

  // ── READ ONE ────────────────────────────────────────────
  @Get(":id")
  @ApiOperation({ summary: "Obtenir un campus par son ID" })
  @ApiResponse({ status: 200, description: "Campus trouvé." })
  @ApiResponse({ status: 404, description: "Campus introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.campusService.findOne(id);
  }

  // ── UPDATE ──────────────────────────────────────────────
  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour un campus" })
  @ApiResponse({ status: 200, description: "Campus mis à jour." })
  @ApiResponse({ status: 404, description: "Campus introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateCampusDto,
  ) {
    return this.campusService.update(id, dto);
  }

  // ── DELETE ──────────────────────────────────────────────
  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un campus" })
  @ApiResponse({ status: 200, description: "Campus supprimé." })
  @ApiResponse({ status: 404, description: "Campus introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.campusService.remove(id);
  }
}
