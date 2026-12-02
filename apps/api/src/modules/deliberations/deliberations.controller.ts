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
  Request,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { DeliberationsService } from "./deliberations.service";
import { CreateDeliberationDto } from "./dto/create-deliberation.dto";
import { UpdateDeliberationDto } from "./dto/update-deliberation.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Délibérations")
@ApiBearerAuth()
@Controller("deliberations")
export class DeliberationsController {
  constructor(private readonly deliberationsService: DeliberationsService) {}

  private getScopedEcoleId(req: any): number | undefined {
    if (!req.user?.roles?.includes("DIRECTEUR_PEDAGOGIQUE")) return undefined;
    const ecoleId = Number(req.user?.ecole_id || 0);
    return ecoleId || undefined;
  }

  @Get("progression/students")
  @ApiOperation({ summary: "Lister les decisions de progression annuelle" })
  @ApiResponse({ status: 200, description: "Liste des progressions." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  listProgressions(
    @Query("anneeId") anneeId?: string,
    @Query("ecoleId") ecoleId?: string,
    @Query("filiereId") filiereId?: string,
    @Query("niveauId") niveauId?: string,
    @Query("status") status?: string,
    @Request() req?: any,
  ) {
    return this.deliberationsService.listProgressions({
      anneeId: anneeId ? Number(anneeId) : undefined,
      ecoleId: this.getScopedEcoleId(req) ?? (ecoleId ? Number(ecoleId) : undefined),
      filiereId: filiereId ? Number(filiereId) : undefined,
      niveauId: niveauId ? Number(niveauId) : undefined,
      status,
    });
  }

  @Post("progression/:id/decision")
  @ApiOperation({ summary: "Valider ou faire redoubler un etudiant apres deliberation" })
  @ApiResponse({ status: 200, description: "Decision de progression appliquee." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  decideProgression(
    @Param("id", ParseIntPipe) id: number,
    @Body() body: { decision: "VALIDE" | "NON_VALIDE"; reason?: string },
    @Request() req: any,
  ) {
    const userId = Number(req.user?.sub || req.user?.userId || req.user?.id_compte || 0) || null;
    return this.deliberationsService.decideProgression(id, body, userId, this.getScopedEcoleId(req));
  }

  @Post(":id/notes-review/:etudiantId/decision")
  @ApiOperation({ summary: "Valider au seuil du cycle ou maintenir la note d'un etudiant en deliberation" })
  @ApiResponse({ status: 200, description: "Decision de deliberation enregistree." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  decideNotesReviewStudent(
    @Param("id", ParseIntPipe) id: number,
    @Param("etudiantId", ParseIntPipe) etudiantId: number,
    @Body() body: { decision: "VALIDE" | "NON_VALIDE"; reason?: string },
    @Request() req: any,
  ) {
    const compteId = Number(req.user?.compte_id || req.user?.id_compte || 0) || null;
    return this.deliberationsService.decideNotesReviewStudent(
      id,
      etudiantId,
      body,
      compteId,
      this.getScopedEcoleId(req),
    );
  }

  @Patch(":id/students/:etudiantId/modules/:moduleId/final-average")
  @ApiOperation({ summary: "Modifier la moyenne finale d'un module dans une délibération" })
  @ApiResponse({ status: 200, description: "Moyenne finale du module enregistrée et auditée." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateModuleFinalAverage(
    @Param("id", ParseIntPipe) id: number,
    @Param("etudiantId", ParseIntPipe) etudiantId: number,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @Body() body: { valeur: number; reason?: string },
    @Request() req: any,
  ) {
    const compteId = Number(req.user?.compte_id || req.user?.id_compte || req.user?.sub || 0) || null;
    return this.deliberationsService.updateModuleFinalAverage(
      id,
      etudiantId,
      moduleId,
      body,
      compteId,
      this.getScopedEcoleId(req),
    );
  }

  @Get("notes-review/scope")
  @ApiOperation({ summary: "Previsualiser les notes d'une future session de deliberation" })
  @ApiResponse({ status: 200, description: "Classement et notes du perimetre choisi." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  getNotesReviewByScope(
    @Query("anneeId") anneeId?: string,
    @Query("filiereId") filiereId?: string,
    @Query("niveauId") niveauId?: string,
    @Query("semestre") semestre?: string,
    @Query("campusId") campusId?: string,
    @Query("minAverage") minAverage?: string,
    @Query("maxAverage") maxAverage?: string,
    @Request() req?: any,
  ) {
    return this.deliberationsService.getNotesReviewByScope({
      anneeId: anneeId ? Number(anneeId) : undefined,
      ecoleId: this.getScopedEcoleId(req),
      filiereId: filiereId ? Number(filiereId) : undefined,
      niveauId: niveauId ? Number(niveauId) : undefined,
      semestre,
      campusId: campusId ? Number(campusId) : undefined,
      minAverage: minAverage ? Number(minAverage) : 4,
      maxAverage: maxAverage ? Number(maxAverage) : undefined,
    });
  }

  @Post()
  @ApiOperation({ summary: "Créer une nouvelle délibération" })
  @ApiResponse({ status: 201, description: "Délibération créée." })
  @ApiResponse({ status: 409, description: "Délibération existante." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateDeliberationDto, @Request() req: any) {
    const compteId = Number(req.user?.compte_id || req.user?.id_compte || req.user?.sub || 0) || null;
    return this.deliberationsService.create(dto, compteId, this.getScopedEcoleId(req));
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les délibérations (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des délibérations." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto, @Request() req: any) {
    return this.deliberationsService.findAll(query.page, query.limit, this.getScopedEcoleId(req));
  }

  @Get(":id/notes-review")
  @ApiOperation({ summary: "Lister le classement et les notes des etudiants en deliberation" })
  @ApiResponse({ status: 200, description: "Notes des etudiants a examiner." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  getNotesReview(
    @Param("id", ParseIntPipe) id: number,
    @Query("minAverage") minAverage?: string,
    @Query("maxAverage") maxAverage?: string,
    @Request() req?: any,
  ) {
    return this.deliberationsService.getNotesReview(
      id,
      minAverage ? Number(minAverage) : 4,
      maxAverage ? Number(maxAverage) : undefined,
      this.getScopedEcoleId(req),
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une délibération avec ses résultats" })
  @ApiResponse({ status: 200, description: "Délibération trouvée." })
  @ApiResponse({ status: 404, description: "Délibération introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number, @Request() req: any) {
    return this.deliberationsService.findOne(id, this.getScopedEcoleId(req));
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour une délibération" })
  @ApiResponse({ status: 200, description: "Délibération mise à jour." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDeliberationDto,
    @Request() req: any,
  ) {
    const compteId = Number(req.user?.compte_id || req.user?.id_compte || req.user?.sub || 0) || null;
    return this.deliberationsService.update(id, dto, compteId, this.getScopedEcoleId(req));
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une délibération" })
  @ApiResponse({ status: 200, description: "Délibération supprimée." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number, @Request() req: any) {
    return this.deliberationsService.remove(id, this.getScopedEcoleId(req));
  }
}
