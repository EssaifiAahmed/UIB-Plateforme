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
import { DossiersFinanciersService } from "./dossiers-financiers.service";
import { CreateDossierFinancierDto } from "./dto/create-dossier-financier.dto";
import { UpdateDossierFinancierDto } from "./dto/update-dossier-financier.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Dossiers Financiers")
@ApiBearerAuth()
@Controller("dossiers-financiers")
export class DossiersFinanciersController {
  constructor(private readonly dossiersService: DossiersFinanciersService) {}

  @Post()
  @ApiOperation({ summary: "Créer un dossier financier" })
  @ApiResponse({ status: 201, description: "Dossier créé." })
  @ApiResponse({ status: 409, description: "Un dossier existe déjà pour cet étudiant/année." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateDossierFinancierDto) {
    return this.dossiersService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les dossiers financiers (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des dossiers." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.dossiersService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un dossier par ID (inclus paiements et bourse)" })
  @ApiResponse({ status: 200, description: "Dossier trouvé." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.dossiersService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier un dossier financier" })
  @ApiResponse({ status: 200, description: "Dossier mis à jour." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDossierFinancierDto,
  ) {
    return this.dossiersService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un dossier financier" })
  @ApiResponse({ status: 200, description: "Dossier supprimé." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.dossiersService.remove(id);
  }
}
