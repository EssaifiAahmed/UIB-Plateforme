import {
  Controller,
  Get,
  Post,
  Patch,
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
import { EtudiantsService } from "./etudiants.service";
import { CreateEtudiantDto } from "./dto/create-etudiant.dto";
import { UpdateEtudiantDto } from "./dto/update-etudiant.dto";
import { UpdateOwnStudentProfileDto, UpdateStudentProfileSettingDto } from "./dto/student-profile-settings.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Étudiants")
@ApiBearerAuth()
@Controller("etudiants")
export class EtudiantsController {
  constructor(private readonly etudiantsService: EtudiantsService) {}

  // ── REGISTER (CREATE) ──────────────────────────────────
  @Post()
  @ApiOperation({
    summary: "Inscrire un nouvel étudiant",
    description:
      "Crée un compte utilisateur, une fiche Personne et un profil Étudiant dans une transaction atomique.",
  })
  @ApiResponse({
    status: 201,
    description: "Étudiant inscrit avec succès.",
  })
  @ApiResponse({
    status: 400,
    description: "Campus introuvable ou données invalides.",
  })
  @ApiResponse({
    status: 409,
    description: "Email, code Apogée ou code Massar déjà utilisé.",
  })
  @ApiResponse({ status: 403, description: "Accès refusé." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateEtudiantDto) {
    return this.etudiantsService.create(dto);
  }

  // ── LIST ALL ────────────────────────────────────────────
  @Get()
  @ApiOperation({ summary: "Lister tous les étudiants (paginé et filtré)" })
  @ApiResponse({ status: 200, description: "Liste des étudiants." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto, @Req() req: any) {
    const isDirector = req.user?.roles?.includes("DIRECTEUR_PEDAGOGIQUE");
    const ecoleId = isDirector ? req.user?.ecole_id : query.ecoleId;
    const campusId = isDirector ? undefined : query.campusId;

    return this.etudiantsService.findAll(
      query.page,
      query.limit,
      ecoleId,
      campusId,
      query.filiereId,
      query.niveauId,
      query.anneeId,
      query.sectionId,
      query.groupeId
    );
  }

  // ── FIND ONE ───────────────────────────────────────────
  @Get("me")
  @ApiOperation({ summary: "Consulter le profil de l'etudiant connecte" })
  @ApiResponse({ status: 200, description: "Profil de l'etudiant connecte." })
  @UseGuards(JwtAuthGuard)
  findMe(@Req() req: any) {
    return this.etudiantsService.findByPersonne(
      req.user?.personne_id || req.user?.userId || req.user?.sub,
      req.user?.email,
    );
  }

  @Get("profile-editing/settings")
  @ApiOperation({ summary: "Consulter l'autorisation de modification du profil étudiant" })
  @Roles("SUPER_ADMIN", "ETUDIANT")
  @UseGuards(JwtAuthGuard, RolesGuard)
  getProfileEditingSetting() {
    return this.etudiantsService.getStudentProfileEditingSetting();
  }

  @Patch("profile-editing/settings")
  @ApiOperation({ summary: "Activer ou désactiver la modification des profils étudiants" })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateProfileEditingSetting(@Body() dto: UpdateStudentProfileSettingDto, @Req() req: any) {
    return this.etudiantsService.updateStudentProfileEditingSetting(dto.enabled, req.user?.compte_id);
  }

  @Patch("me/profile")
  @ApiOperation({ summary: "Modifier ses informations personnelles étudiant" })
  @Roles("ETUDIANT")
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateMyProfile(@Body() dto: UpdateOwnStudentProfileDto, @Req() req: any) {
    return this.etudiantsService.updateOwnProfile(
      req.user?.personne_id || req.user?.userId || req.user?.sub,
      req.user?.email,
      dto,
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Consulter les détails complets d'un étudiant" })
  @ApiResponse({ status: 200, description: "Détails de l'étudiant." })
  @ApiResponse({ status: 404, description: "Étudiant introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.etudiantsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier les informations d'un etudiant" })
  @ApiResponse({ status: 200, description: "Etudiant mis a jour." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateEtudiantDto) {
    return this.etudiantsService.update(id, dto);
  }
}
