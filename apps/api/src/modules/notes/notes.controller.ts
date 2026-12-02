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
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { NotesService } from "./notes.service";
import { CreateNoteDto } from "./dto/create-note.dto";
import { UpdateNoteDto } from "./dto/update-note.dto";
import { SaveGradebookDto, SaveGradeWeightsDto } from "./dto/save-gradebook.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Notes (Résultats)")
@ApiBearerAuth()
@Controller("notes")
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post()
  @ApiOperation({ summary: "Saisir une nouvelle note" })
  @ApiResponse({ status: 201, description: "Note enregistrée." })
  @ApiResponse({ status: 400, description: "Relations invalides." })
  @ApiResponse({ status: 409, description: "L'étudiant a déjà une note pour ce contrôle." })
  @Roles("SUPER_ADMIN", "PROFESSEUR")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateNoteDto) {
    return this.notesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les notes (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des notes." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.notesService.findAll(query.page, query.limit, query);
  }

  @Get("gradebook")
  @ApiOperation({ summary: "Consulter les notes saisies par contexte pédagogique" })
  @ApiResponse({ status: 200, description: "Carnet de notes partagé." })
  @UseGuards(JwtAuthGuard)
  findGradebook(@Query() query: PaginationQueryDto & { elementId?: number; profId?: number }) {
    return this.notesService.findGradebook(query);
  }

  @Post("gradebook")
  @ApiOperation({ summary: "Enregistrer un carnet de notes professeur" })
  @ApiResponse({ status: 201, description: "Carnet de notes enregistré." })
  @Roles("SUPER_ADMIN", "PROFESSEUR")
  @UseGuards(JwtAuthGuard, RolesGuard)
  saveGradebook(@Body() dto: SaveGradebookDto, @Req() req: any) {
    return this.notesService.saveGradebook(dto, req.user);
  }

  @Get("gradebook/publication")
  @ApiOperation({ summary: "Consulter le statut de publication des notes" })
  @UseGuards(JwtAuthGuard)
  getGradePublication(@Query() query: any) {
    return this.notesService.getGradePublication(query);
  }

  @Post("gradebook/approve")
  @ApiOperation({ summary: "Approuver et publier les notes aux étudiants" })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  approveGradebook(@Body() dto: any, @Req() req: any) {
    return this.notesService.approveGradebook(dto, req.user);
  }

  @Get("gradebook/weights")
  @ApiOperation({ summary: "Récupérer la pondération DP/professeur" })
  @ApiResponse({ status: 200, description: "Pondération trouvée." })
  @UseGuards(JwtAuthGuard)
  getGradeWeights(@Query() query: any) {
    return this.notesService.getGradeWeights({
      annee_id: Number(query.anneeId || query.annee_id),
      filiere_id: Number(query.filiereId || query.filiere_id),
      element_id: Number(query.elementId || query.element_id),
      prof_id: query.profId || query.prof_id ? Number(query.profId || query.prof_id) : null,
    });
  }

  @Post("gradebook/weights")
  @ApiOperation({ summary: "Enregistrer une pondération DP/professeur" })
  @ApiResponse({ status: 201, description: "Pondération enregistrée." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE", "PROFESSEUR")
  @UseGuards(JwtAuthGuard, RolesGuard)
  saveGradeWeights(@Body() dto: SaveGradeWeightsDto, @Req() req: any) {
    return this.notesService.saveGradeWeights(dto, req.user);
  }

  @Get("element-dispenses")
  @ApiOperation({ summary: "Lister les dispenses d'element par etudiant" })
  @ApiResponse({ status: 200, description: "Dispenses trouvees." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE", "PROFESSEUR", "ETUDIANT")
  @UseGuards(JwtAuthGuard, RolesGuard)
  getElementDispenses(@Query() query: any) {
    return this.notesService.getElementDispenses(query);
  }

  @Post("element-dispenses")
  @ApiOperation({ summary: "Marquer ou retirer une dispense d'element" })
  @ApiResponse({ status: 201, description: "Dispense enregistree." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  saveElementDispense(@Body() dto: any, @Req() req: any) {
    return this.notesService.saveElementDispense(dto, req.user);
  }

  @Get("etudiant/:etudiantId")
  @ApiOperation({ summary: "Récupérer toutes les notes d'un étudiant" })
  @ApiResponse({ status: 200, description: "Relevé de notes de l'étudiant." })
  @UseGuards(JwtAuthGuard)
  findByEtudiant(
    @Param("etudiantId", ParseIntPipe) etudiantId: number,
    @Query() query: PaginationQueryDto,
    @Req() req: any,
  ) {
    return this.notesService.findByEtudiant(etudiantId, query, req.user);
  }

  @Get("controle/:controleId")
  @ApiOperation({ summary: "Récupérer toutes les notes d'un contrôle (pour la saisie prof)" })
  @ApiResponse({ status: 200, description: "Liste des notes du contrôle." })
  @UseGuards(JwtAuthGuard)
  findByControle(@Param("controleId", ParseIntPipe) controleId: number) {
    return this.notesService.findByControle(controleId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une note par son ID" })
  @ApiResponse({ status: 200, description: "Note trouvée." })
  @ApiResponse({ status: 404, description: "Note introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.notesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier une note" })
  @ApiResponse({ status: 200, description: "Note mise à jour." })
  @Roles("SUPER_ADMIN", "PROFESSEUR", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateNoteDto,
    @Req() req: any,
  ) {
    return this.notesService.update(id, dto, req.user);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une note" })
  @ApiResponse({ status: 200, description: "Note supprimée." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.notesService.remove(id);
  }
}
