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
import { AbsencesService } from "./absences.service";
import { CreateAbsenceDto } from "./dto/create-absence.dto";
import { UpdateAbsenceDto } from "./dto/update-absence.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Absences")
@ApiBearerAuth()
@Controller("absences")
export class AbsencesController {
  constructor(private readonly absencesService: AbsencesService) {}

  @Post()
  @ApiOperation({ summary: "Marquer une absence" })
  @ApiResponse({ status: 201, description: "Absence enregistrée." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "PROFESSEUR")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateAbsenceDto) {
    return this.absencesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les absences (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des absences." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.absencesService.findAll(
      query.page,
      query.limit,
      query.ecoleId,
      query.campusId,
      query.filiereId,
      query.niveauId,
      query.anneeId,
      query.sectionId,
      query.formationType,
    );
  }

  @Get("etudiant/:etudiantId")
  @ApiOperation({ summary: "Obtenir l'historique des absences d'un étudiant" })
  @ApiResponse({ status: 200, description: "Historique des absences." })
  @UseGuards(JwtAuthGuard)
  findByEtudiant(
    @Param("etudiantId", ParseIntPipe) etudiantId: number,
    @Query() query: PaginationQueryDto,
  ) {
    return this.absencesService.findByEtudiant(etudiantId, query.anneeId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une absence par ID" })
  @ApiResponse({ status: 200, description: "Absence trouvée." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.absencesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier une absence" })
  @ApiResponse({ status: 200, description: "Absence mise à jour." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "PROFESSEUR")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateAbsenceDto,
  ) {
    return this.absencesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une absence" })
  @ApiResponse({ status: 200, description: "Absence supprimée." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "PROFESSEUR")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.absencesService.remove(id);
  }
}
