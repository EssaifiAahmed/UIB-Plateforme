import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from "@nestjs/swagger";
import { PlanEtudesService } from "./plan-etudes.service";
import { CreatePlanEtudeDto } from "./dto/create-plan-etude.dto";
import { UpdatePlanEtudeSemesterDto } from "./dto/update-plan-etude-semester.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";
import { Semestre } from "@prisma/client";

@ApiTags("Plan d'Études")
@ApiBearerAuth()
@Controller("plan-etudes")
export class PlanEtudesController {
  constructor(private readonly planEtudesService: PlanEtudesService) {}

  @Post()
  @ApiOperation({ summary: "Créer une entrée dans le plan d'études" })
  @ApiResponse({ status: 201, description: "Plan d'études créé avec succès." })
  @ApiResponse({ status: 400, description: "Entité parente introuvable." })
  @ApiResponse({ status: 409, description: "Conflit de clé composite." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreatePlanEtudeDto) {
    return this.planEtudesService.create(dto);
  }

  @Get("filiere/:filiereId/annee/:anneeId")
  @ApiOperation({ summary: "Récupérer le plan d'études pour une filière et une année" })
  @ApiResponse({ status: 200, description: "Liste des modules planifiés." })
  @UseGuards(JwtAuthGuard)
  findByFiliereAndAnnee(
    @Param("filiereId", ParseIntPipe) filiereId: number,
    @Param("anneeId", ParseIntPipe) anneeId: number,
  ) {
    return this.planEtudesService.findByFiliereAndAnnee(filiereId, anneeId);
  }

  @Patch("filiere/:filiereId/module/:moduleId/annee/:anneeId/semestre")
  @ApiOperation({ summary: "Modifier le semestre d'un module dans le plan d'études" })
  @ApiResponse({ status: 200, description: "Semestre mis à jour." })
  @ApiResponse({ status: 400, description: "Entrée introuvable ou semestre incompatible." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateSemester(
    @Param("filiereId", ParseIntPipe) filiereId: number,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @Param("anneeId", ParseIntPipe) anneeId: number,
    @Body() dto: UpdatePlanEtudeSemesterDto,
  ) {
    return this.planEtudesService.updateSemester(filiereId, moduleId, anneeId, dto.semestre);
  }

  @Delete("filiere/:filiereId/module/:moduleId/annee/:anneeId/semestre/:semestre")
  @ApiOperation({ summary: "Supprimer une entrée du plan d'études" })
  @ApiParam({ name: "semestre", enum: Semestre })
  @ApiResponse({ status: 200, description: "Entrée supprimée." })
  @ApiResponse({ status: 400, description: "Entrée introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(
    @Param("filiereId", ParseIntPipe) filiereId: number,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @Param("anneeId", ParseIntPipe) anneeId: number,
    @Param("semestre") semestre: Semestre,
  ) {
    return this.planEtudesService.remove(filiereId, moduleId, anneeId, semestre);
  }
}
