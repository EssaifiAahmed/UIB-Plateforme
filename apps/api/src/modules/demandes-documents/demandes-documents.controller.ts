import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Request,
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
import { DemandesDocumentsService } from "./demandes-documents.service";
import { CreateDemandeDocumentDto } from "./dto/create-demande-document.dto";
import { UpdateDemandeDocumentDto } from "./dto/update-demande-document.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Demandes de Documents")
@ApiBearerAuth()
@Controller("demandes-documents")
export class DemandesDocumentsController {
  constructor(private readonly demandesService: DemandesDocumentsService) {}

  @Post()
  @ApiOperation({ summary: "Soumettre une demande de document" })
  @ApiResponse({ status: 201, description: "Demande soumise." })
  @Roles("SUPER_ADMIN", "ETUDIANT")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateDemandeDocumentDto) {
    return this.demandesService.create(dto);
  }

  @Post("me")
  @ApiOperation({ summary: "Soumettre une demande pour l'etudiant connecte" })
  @ApiResponse({ status: 201, description: "Demande soumise." })
  @Roles("SUPER_ADMIN", "ETUDIANT")
  @UseGuards(JwtAuthGuard, RolesGuard)
  createMine(@Request() req: any, @Body() dto: any) {
    return this.demandesService.createForPersonne(
      req.user?.personne_id || req.user?.userId || req.user?.sub,
      dto,
      req.user?.email,
    );
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les demandes (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des demandes." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.demandesService.findAll(query.page, query.limit, query.ecoleId, query.campusId);
  }

  @Get("types/config")
  @ApiOperation({ summary: "Lister les types de documents configures" })
  @UseGuards(JwtAuthGuard)
  findTypes(@Query("ecoleId") ecoleId?: string) {
    return this.demandesService.findDocumentTypes(ecoleId ? Number(ecoleId) : undefined);
  }

  @Patch("types/config")
  @ApiOperation({ summary: "Configurer les types de documents et canevas" })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateTypes(@Request() req: any, @Body() dto: any) {
    return this.demandesService.updateDocumentTypes(
      dto.ecoleId ? Number(dto.ecoleId) : undefined,
      dto.types || [],
      req.user?.compte_id || req.user?.id_compte,
    );
  }

  @Get("etudiant/:etudiantId")
  @ApiOperation({ summary: "Obtenir l'historique des demandes d'un étudiant" })
  @ApiResponse({ status: 200, description: "Historique trouvé." })
  @UseGuards(JwtAuthGuard)
  findByEtudiant(@Param("etudiantId", ParseIntPipe) etudiantId: number) {
    return this.demandesService.findByEtudiant(etudiantId);
  }

  @Get("me")
  @ApiOperation({ summary: "Obtenir l'historique des demandes de l'etudiant connecte" })
  @ApiResponse({ status: 200, description: "Historique trouve." })
  @Roles("SUPER_ADMIN", "ETUDIANT")
  @UseGuards(JwtAuthGuard, RolesGuard)
  findMine(@Request() req: any) {
    return this.demandesService.findByPersonne(
      req.user?.personne_id || req.user?.userId || req.user?.sub,
      req.user?.email,
    );
  }

  @Post(":id/generate")
  @ApiOperation({ summary: "Generer un document officiel depuis une demande" })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  generateFromRequest(@Request() req: any, @Param("id", ParseIntPipe) id: number) {
    return this.demandesService.generateFromRequest(
      id,
      req.user?.agent_id || req.user?.id_agent,
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une demande par ID" })
  @ApiResponse({ status: 200, description: "Demande trouvée." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.demandesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour le statut d'une demande" })
  @ApiResponse({ status: 200, description: "Demande mise à jour." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDemandeDocumentDto,
  ) {
    return this.demandesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une demande" })
  @ApiResponse({ status: 200, description: "Demande supprimée." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.demandesService.remove(id);
  }
}
