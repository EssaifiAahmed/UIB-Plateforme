import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
  Request,
  ForbiddenException,
  Res,
} from "@nestjs/common";
import type { Response } from "express";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { AdmissionService } from "./admission.service";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { Roles } from "../../auth/decorators/roles.decorator";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { SubmitDossierDto } from "./dto/submit-dossier.dto";
import { SaveAdmissionDraftDto } from "./dto/save-admission-draft.dto";

/** Rôles qui consultent les dossiers ; seuls DP et super admin décident. */
const LECTURE = ["SUPER_ADMIN", "PRESIDENT", "DIRECTEUR_PEDAGOGIQUE", "AGENT_SCOLARITE"];
const DECISION = ["SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE"];

/**
 * Périmètre des dossiers visibles : président et super admin voient toutes les écoles
 * (filtre facultatif) ; DP et scolarité seulement l'école (et le campus) de leur compte.
 */
export function perimetreAdmission(req: any, q: { ecoleId?: number; campusId?: number } = {}) {
  const user = req?.user || {};
  const roles: string[] = user.roles || [];
  if (roles.includes("SUPER_ADMIN") || roles.includes("PRESIDENT")) return { ecoleId: q.ecoleId, campusId: q.campusId };
  if (!user.ecole_id) throw new ForbiddenException("Aucune école n'est rattachée à votre compte.");
  return { ecoleId: Number(user.ecole_id), campusId: user.campus_id ? Number(user.campus_id) : undefined };
}

@ApiTags("Admissions")
@ApiBearerAuth()
@Controller("admissions")
@UseGuards(JwtAuthGuard)
export class AdmissionController {
  constructor(private readonly admissionService: AdmissionService) {}

  @Get()
  @Roles(...LECTURE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: "Lister les dossiers d'admission du périmètre de l'utilisateur (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des dossiers." })
  findAll(@Query() query: PaginationQueryDto, @Request() req: any) {
    const { ecoleId, campusId } = perimetreAdmission(req, query);
    return this.admissionService.findAll(query.page, query.limit, ecoleId, campusId);
  }

  @Get("export/boursiers")
  @Roles(...LECTURE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: "Excel des boursiers du périmètre : une ligne par étudiant, « Fourni / Manquant » par pièce" })
  async exportBoursiers(@Query() query: PaginationQueryDto, @Request() req: any, @Res() res: Response) {
    const { buffer, nom, total } = await this.admissionService.exporterBoursiers(perimetreAdmission(req, query));
    res.set({
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nom}"`,
      "Access-Control-Expose-Headers": "Content-Disposition, X-Total",
      "X-Total": String(total),
    });
    res.send(buffer);
  }

  @Get(":id/zip")
  @Roles(...LECTURE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: "Dossier complet du candidat (ZIP « Nom_Cycle_Année ») ; verrouille la candidature" })
  async exportDossierZip(@Param("id", ParseIntPipe) id: number, @Request() req: any, @Res() res: Response) {
    const { buffer, nom } = await this.admissionService.exporterDossierZip(id, perimetreAdmission(req));
    res.set({
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${nom}"`,
      "Access-Control-Expose-Headers": "Content-Disposition",
    });
    res.send(buffer);
  }

  @Get("drafts")
  @Roles("SUPER_ADMIN")
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: "Lister les brouillons de pré-inscription des candidats" })
  @ApiResponse({ status: 200, description: "Liste des brouillons sauvegardés." })
  findDrafts(@Query() query: PaginationQueryDto) {
    return this.admissionService.findAdmissionDrafts(query.page, query.limit);
  }

  @Patch(":id/status")
  @Roles(...DECISION)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: "Mettre à jour le statut d'un dossier d'admission" })
  @ApiResponse({ status: 200, description: "Dossier mis à jour." })
  @ApiResponse({ status: 404, description: "Dossier introuvable." })
  updateStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body("statut") statut: string,
    @Request() req: any,
  ) {
    const isDirector = req.user?.roles?.includes("DIRECTEUR_PEDAGOGIQUE");
    const ecoleId = isDirector ? req.user?.ecole_id : undefined;
    const campusId = isDirector ? req.user?.campus_id : undefined;
    return this.admissionService.updateStatus(id, statut, ecoleId, campusId);
  }

  @Patch(":id/scholarship")
  @Roles(...DECISION)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: "Mettre à jour la décision de bourse d'un dossier" })
  @ApiResponse({ status: 200, description: "Décision de bourse mise à jour." })
  updateScholarship(
    @Param("id", ParseIntPipe) id: number,
    @Body("decision") decision: string,
    @Body("taux") taux?: number,
    @Request() req?: any,
  ) {
    const isDirector = req?.user?.roles?.includes("DIRECTEUR_PEDAGOGIQUE");
    const ecoleId = isDirector ? req?.user?.ecole_id : undefined;
    const campusId = isDirector ? req?.user?.campus_id : undefined;
    return this.admissionService.updateScholarshipDecision(id, decision, taux, ecoleId, campusId);
  }


  @Post("submit")
  @ApiOperation({ summary: "Soumettre son dossier de pré-inscription complet" })
  @ApiResponse({ status: 201, description: "Dossier soumis avec succès." })
  submit(@Request() req: any, @Body() dto: SubmitDossierDto) {
    // req.user.sub contient le personneId injecté par JwtStrategy
    return this.admissionService.submitDossier(req.user.sub, dto);
  }

  @Get("my-dossier")
  @ApiOperation({ summary: "Récupérer son propre dossier d'admission" })
  @ApiResponse({ status: 200, description: "Dossier trouvé." })
  getMyDossier(@Request() req: any) {
    return this.admissionService.findCandidatDossier(req.user.sub);
  }

  @Get("my-dossier/receipt.pdf")
  @ApiOperation({ summary: "Télécharger le reçu officiel de pré-inscription en PDF" })
  @ApiResponse({ status: 200, description: "PDF généré." })
  async getMyDossierReceiptPdf(@Request() req: any, @Res() res: Response) {
    const { buffer, filename } = await this.admissionService.generateCandidatReceiptPdf(req.user.sub);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  @Get("my-draft")
  @ApiOperation({ summary: "Récupérer son brouillon de pré-inscription" })
  @ApiResponse({ status: 200, description: "Brouillon récupéré." })
  getMyDraft(@Request() req: any) {
    return this.admissionService.findAdmissionDraft(req.user.sub);
  }

  @Put("my-draft")
  @ApiOperation({ summary: "Sauvegarder son brouillon de pré-inscription" })
  @ApiResponse({ status: 200, description: "Brouillon sauvegardé." })
  saveMyDraft(@Request() req: any, @Body() dto: SaveAdmissionDraftDto) {
    return this.admissionService.saveAdmissionDraft(req.user.sub, dto);
  }

  @Delete("my-draft")
  @ApiOperation({ summary: "Supprimer son brouillon de pré-inscription" })
  @ApiResponse({ status: 200, description: "Brouillon supprimé." })
  deleteMyDraft(@Request() req: any) {
    return this.admissionService.deleteAdmissionDraft(req.user.sub);
  }
}
