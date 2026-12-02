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
import { SeancesService } from "./seances.service";
import { CreateSeanceDto } from "./dto/create-seance.dto";
import { UpdateSeanceDto } from "./dto/update-seance.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Séances (Heures de cours)")
@ApiBearerAuth()
@Controller("seances")
export class SeancesController {
  constructor(private readonly seancesService: SeancesService) {}

  @Post()
  @ApiOperation({ summary: "Créer une nouvelle séance de cours" })
  @ApiResponse({ status: 201, description: "Séance créée." })
  @ApiResponse({ status: 400, description: "Relations ou horaires invalides." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateSeanceDto) {
    return this.seancesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les séances (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des séances." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.seancesService.findAll(query.page, query.limit);
  }

  @Get("edt/:edtId")
  @ApiOperation({ summary: "Récupérer toutes les séances d'un emploi du temps (EDT)" })
  @ApiResponse({ status: 200, description: "Liste des séances de l'EDT." })
  @UseGuards(JwtAuthGuard)
  findByEdt(@Param("edtId", ParseIntPipe) edtId: number) {
    return this.seancesService.findByEdt(edtId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une séance par son ID" })
  @ApiResponse({ status: 200, description: "Séance trouvée." })
  @ApiResponse({ status: 404, description: "Séance introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.seancesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour une séance" })
  @ApiResponse({ status: 200, description: "Séance mise à jour." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateSeanceDto,
  ) {
    return this.seancesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une séance" })
  @ApiResponse({ status: 200, description: "Séance supprimée." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.seancesService.remove(id);
  }
}
