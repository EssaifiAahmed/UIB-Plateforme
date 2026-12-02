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
import { DemandesCongesService } from "./demandes-conges.service";
import { CreateDemandeCongeDto } from "./dto/create-demande-conge.dto";
import { UpdateDemandeCongeDto } from "./dto/update-demande-conge.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Demandes de Congés")
@ApiBearerAuth()
@Controller("demandes-conges")
export class DemandesCongesController {
  constructor(private readonly demandesService: DemandesCongesService) {}

  @Post()
  @ApiOperation({ summary: "Créer une demande de congé" })
  @ApiResponse({ status: 201, description: "Demande créée." })
  @ApiResponse({ status: 400, description: "Date de fin invalide." })
  @Roles("SUPER_ADMIN", "AGENT_RH", "PROFESSEUR", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateDemandeCongeDto) {
    return this.demandesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les demandes de congés (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des demandes." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.demandesService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une demande par ID" })
  @ApiResponse({ status: 200, description: "Demande trouvée." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.demandesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier une demande (ex: valider/refuser)" })
  @ApiResponse({ status: 200, description: "Demande mise à jour." })
  @Roles("SUPER_ADMIN", "AGENT_RH", "PROFESSEUR", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDemandeCongeDto,
  ) {
    return this.demandesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une demande de congé" })
  @ApiResponse({ status: 200, description: "Demande supprimée." })
  @Roles("SUPER_ADMIN", "AGENT_RH", "PROFESSEUR", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.demandesService.remove(id);
  }
}
