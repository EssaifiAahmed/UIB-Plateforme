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
import { SallesService } from "./salles.service";
import { CreateSalleDto } from "./dto/create-salle.dto";
import { UpdateSalleDto } from "./dto/update-salle.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Logistique - Salles")
@ApiBearerAuth()
@Controller("salles")
export class SallesController {
  constructor(private readonly sallesService: SallesService) {}

  @Post()
  @ApiOperation({ summary: "Créer une nouvelle salle" })
  @ApiResponse({ status: 201, description: "Salle créée avec succès." })
  @ApiResponse({ status: 400, description: "Campus introuvable." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateSalleDto) {
    return this.sallesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les salles (paginé et filtré)" })
  @ApiResponse({ status: 200, description: "Liste des salles." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.sallesService.findAll(query.page, query.limit, query.campusId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une salle par son ID" })
  @ApiResponse({ status: 200, description: "Salle trouvée." })
  @ApiResponse({ status: 404, description: "Salle introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.sallesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour une salle" })
  @ApiResponse({ status: 200, description: "Salle mise à jour." })
  @ApiResponse({ status: 404, description: "Salle introuvable." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateSalleDto,
  ) {
    return this.sallesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une salle" })
  @ApiResponse({ status: 200, description: "Salle supprimée." })
  @ApiResponse({ status: 404, description: "Salle introuvable." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.sallesService.remove(id);
  }
}
