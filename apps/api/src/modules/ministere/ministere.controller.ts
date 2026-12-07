import {
  BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req, Res,
  UploadedFile, UseGuards, UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";
import { ImportQueryDto, MinistereQueryDto, SetCodeFiliereDto, UpdateDossierMinistereDto } from "./dto/ministere.dto";
import { MinistereService, Perimetre } from "./ministere.service";

const LECTURE = ["SUPER_ADMIN", "AGENT_SCOLARITE", "DIRECTEUR_PEDAGOGIQUE", "PRESIDENT"];
const ECRITURE = ["SUPER_ADMIN", "AGENT_SCOLARITE"];
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/**
 * Seul le super admin / président choisit librement école et campus ;
 * les autres rôles sont restreints au périmètre porté par leur jeton.
 */
function perimetre(req: { user?: { roles?: string[]; ecole_id?: number; campus_id?: number } }, q: MinistereQueryDto): Perimetre {
  const roles = req.user?.roles || [];
  if (roles.includes("SUPER_ADMIN") || roles.includes("PRESIDENT")) return { ecoleId: q.ecoleId, campusId: q.campusId };
  return { ecoleId: req.user?.ecole_id || undefined, campusId: req.user?.campus_id || undefined };
}

@ApiTags("Déclaration Ministère")
@ApiBearerAuth()
@Controller("ministere")
export class MinistereController {
  constructor(private readonly service: MinistereService) {}

  @Get("referentiels")
  @ApiOperation({ summary: "Nomenclatures officielles (pays, provinces, séries du bac, diplômes, filières accréditées)" })
  referentiels() {
    return this.service.referentiels();
  }

  @Get("filieres")
  @ApiOperation({ summary: "Filières locales et leur rattachement aux codes accrédités (avec suggestions)" })
  @Roles(...LECTURE)
  @UseGuards(JwtAuthGuard, RolesGuard)
  filieres(@Req() req: any, @Query() q: MinistereQueryDto) {
    return this.service.filieres(perimetre(req, q));
  }

  @Patch("filieres/:id")
  @ApiOperation({ summary: "Rattacher une filière à un code filière accrédité" })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  setCodeFiliere(@Param("id", ParseIntPipe) id: number, @Body() dto: SetCodeFiliereDto, @Req() req: any) {
    return this.service.setCodeFiliere(id, dto.code_ministere, perimetre(req, {}));
  }

  @Delete("filieres/:id/codes/:code")
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: "Retirer un code accrédité d'une filière (ex. accréditation d'un campus expirée)" })
  retirerCodeFiliere(@Param("id", ParseIntPipe) id: number, @Param("code") code: string, @Req() req: any) {
    return this.service.retirerCodeFiliere(id, code, perimetre(req, {}));
  }

  @Get("etudiants")
  @ApiOperation({ summary: "Contrôle de conformité de la liste des étudiants inscrits" })
  @Roles(...LECTURE)
  @UseGuards(JwtAuthGuard, RolesGuard)
  etudiants(@Req() req: any, @Query() q: MinistereQueryDto) {
    return this.service.controleEtudiants(q.anneeId, perimetre(req, q));
  }

  @Get("diplomes")
  @ApiOperation({ summary: "Contrôle de conformité de la liste des diplômés" })
  @Roles(...LECTURE)
  @UseGuards(JwtAuthGuard, RolesGuard)
  diplomes(@Req() req: any, @Query() q: MinistereQueryDto) {
    return this.service.controleDiplomes(q.anneeId, perimetre(req, q));
  }

  @Get("etudiants/export")
  @ApiOperation({ summary: "Fichier Excel « Liste des étudiants » au format du Ministère" })
  @Roles(...LECTURE)
  @UseGuards(JwtAuthGuard, RolesGuard)
  exportEtudiants(@Req() req: any, @Query() q: MinistereQueryDto, @Res() res: Response) {
    return this.envoyer(res, this.service.exportExcel("etudiants", q.anneeId, perimetre(req, q)));
  }

  @Get("diplomes/export")
  @ApiOperation({ summary: "Fichier Excel « Liste des diplômés » au format du Ministère" })
  @Roles(...LECTURE)
  @UseGuards(JwtAuthGuard, RolesGuard)
  exportDiplomes(@Req() req: any, @Query() q: MinistereQueryDto, @Res() res: Response) {
    return this.envoyer(res, this.service.exportExcel("diplomes", q.anneeId, perimetre(req, q)));
  }

  @Get("etudiants/:id/dossier")
  @ApiOperation({ summary: "Dossier Ministère d'un étudiant" })
  @Roles(...LECTURE)
  @UseGuards(JwtAuthGuard, RolesGuard)
  dossier(@Param("id", ParseIntPipe) id: number, @Req() req: any) {
    return this.service.dossier(id, perimetre(req, {}));
  }

  @Patch("etudiants/:id/dossier")
  @ApiOperation({ summary: "Compléter / corriger le dossier Ministère d'un étudiant" })
  @Roles(...ECRITURE)
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateDossier(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateDossierMinistereDto, @Req() req: any) {
    return this.service.updateDossier(id, dto, perimetre(req, {}));
  }

  @Post("etudiants/import")
  @ApiOperation({ summary: "Importer un fichier « Liste des étudiants » (dryRun=true : contrôle seul)" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ schema: { type: "object", properties: { file: { type: "string", format: "binary" } } } })
  @Roles(...ECRITURE)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 5 * 1024 * 1024 } }))
  importer(@UploadedFile() file: Express.Multer.File | undefined, @Query() q: ImportQueryDto, @Req() req: any) {
    if (!file) throw new BadRequestException("Fichier manquant (champ « file »).");
    if (!/\.xlsx$/i.test(file.originalname)) throw new BadRequestException("Seuls les fichiers .xlsx sont acceptés.");
    const p = perimetre(req, q);
    return this.service.importer(file.buffer, {
      anneeId: q.anneeId,
      ecoleId: p.ecoleId,
      campusId: p.campusId ?? q.campusId,
      perimetreCampusId: p.campusId,
      dryRun: q.dryRun !== false,
    });
  }

  private async envoyer(res: Response, fichier: ReturnType<MinistereService["exportExcel"]>) {
    const { buffer, nom, total, nonConformes } = await fichier;
    res.set({
      "Content-Type": XLSX,
      "Content-Disposition": `attachment; filename="${nom}"`,
      "Access-Control-Expose-Headers": "Content-Disposition, X-Total, X-Non-Conformes",
      "X-Total": String(total),
      "X-Non-Conformes": String(nonConformes),
    });
    res.send(buffer);
  }
}
