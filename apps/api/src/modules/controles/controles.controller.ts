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
import { ControlesService } from "./controles.service";
import { CreateControleDto } from "./dto/create-controle.dto";
import { UpdateControleDto } from "./dto/update-controle.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Contrôles (Évaluations)")
@ApiBearerAuth()
@Controller("controles")
export class ControlesController {
  constructor(private readonly controlesService: ControlesService) {}

  @Post()
  @ApiOperation({ summary: "Créer un nouveau contrôle" })
  @ApiResponse({ status: 201, description: "Contrôle créé." })
  @ApiResponse({ status: 400, description: "Relations invalides." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateControleDto) {
    return this.controlesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les contrôles (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des contrôles." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.controlesService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un contrôle par son ID" })
  @ApiResponse({ status: 200, description: "Contrôle trouvé." })
  @ApiResponse({ status: 404, description: "Contrôle introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.controlesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour un contrôle" })
  @ApiResponse({ status: 200, description: "Contrôle mis à jour." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateControleDto,
  ) {
    return this.controlesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un contrôle" })
  @ApiResponse({ status: 200, description: "Contrôle supprimé." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.controlesService.remove(id);
  }
}
