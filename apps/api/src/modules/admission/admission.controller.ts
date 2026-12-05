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
  Res,
} from "@nestjs/common";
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

@ApiTags("Admissions")
@ApiBearerAuth()
@Controller("admissions")
@UseGuards(JwtAuthGuard)
export class AdmissionController {
  constructor(private readonly admissionService: AdmissionService) {}

  @Get()
  @ApiOperation({ summary: "Lister tous les dossiers d'admission (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des dossiers." })
  findAll(@Query() query: PaginationQueryDto, @Request() req: any) {
    const isDirector = req.user?.roles?.includes("DIRECTEUR_PEDAGOGIQUE");
    const ecoleId = isDirector ? req.user?.ecole_id : query.ecoleId;
    const campusId = isDirector ? req.user?.campus_id : query.campusId;

    return this.admissionService.findAll(query.page, query.limit, ecoleId, campusId);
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
  async getMyDossierReceiptPdf(@Request() req: any, @Res() res: any) {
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
