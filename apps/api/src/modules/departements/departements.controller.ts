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
import { DepartementsService } from "./departements.service";
import { CreateDepartementDto } from "./dto/create-departement.dto";
import { UpdateDepartementDto } from "./dto/update-departement.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Départements")
@ApiBearerAuth()
@Controller("departements")
export class DepartementsController {
  constructor(private readonly departementsService: DepartementsService) {}

  @Post()
  @ApiOperation({ summary: "Créer un nouveau département" })
  @ApiResponse({ status: 201, description: "Département créé avec succès." })
  @ApiResponse({ status: 400, description: "École parente introuvable." })
  @ApiResponse({ status: 403, description: "Accès refusé." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateDepartementDto) {
    return this.departementsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les départements (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des départements." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.departementsService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un département par son ID" })
  @ApiResponse({ status: 200, description: "Département trouvé." })
  @ApiResponse({ status: 404, description: "Département introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.departementsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour un département" })
  @ApiResponse({ status: 200, description: "Département mis à jour." })
  @ApiResponse({ status: 404, description: "Département introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDepartementDto,
  ) {
    return this.departementsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un département" })
  @ApiResponse({ status: 200, description: "Département supprimé." })
  @ApiResponse({ status: 404, description: "Département introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.departementsService.remove(id);
  }
}
