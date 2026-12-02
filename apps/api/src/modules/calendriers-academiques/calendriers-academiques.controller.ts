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
  Request,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { CalendriersAcademiquesService } from "./calendriers-academiques.service";
import { CreateCalendrierAcademiqueDto } from "./dto/create-calendrier.dto";
import { UpdateCalendrierAcademiqueDto } from "./dto/update-calendrier.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Calendriers Académiques (EDT)")
@ApiBearerAuth()
@Controller("calendriers-academiques")
export class CalendriersAcademiquesController {
  constructor(private readonly calendrierService: CalendriersAcademiquesService) {}

  @Post()
  @ApiOperation({ summary: "Créer un nouveau calendrier académique" })
  @ApiResponse({ status: 201, description: "Calendrier créé." })
  @ApiResponse({ status: 409, description: "Calendrier déjà existant." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateCalendrierAcademiqueDto) {
    return this.calendrierService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les calendriers (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des calendriers." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.calendrierService.findAll(query.page, query.limit);
  }

  @Get("publications")
  @ApiOperation({ summary: "Lister les emplois du temps PDF publiés" })
  @ApiResponse({ status: 200, description: "Liste des publications." })
  @UseGuards(JwtAuthGuard)
  findPublications(@Query() query: PaginationQueryDto) {
    return this.calendrierService.findPublications(query);
  }

  @Get("publications/me")
  @ApiOperation({ summary: "Récupérer le dernier emploi du temps publié pour l'étudiant connecté" })
  @ApiResponse({ status: 200, description: "Publication trouvée." })
  @UseGuards(JwtAuthGuard)
  findMyPublication(@Request() req: any) {
    return this.calendrierService.findMyPublication(req.user?.personne_id || req.user?.userId);
  }

  @Post("publications")
  @ApiOperation({ summary: "Publier et diffuser un emploi du temps PDF" })
  @ApiResponse({ status: 201, description: "Publication créée." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  createPublication(@Body() dto: any, @Request() req: any) {
    return this.calendrierService.createPublication(dto, req.user);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un calendrier par son ID (inclus les séances)" })
  @ApiResponse({ status: 200, description: "Calendrier trouvé." })
  @ApiResponse({ status: 404, description: "Calendrier introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.calendrierService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour un calendrier" })
  @ApiResponse({ status: 200, description: "Calendrier mis à jour." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateCalendrierAcademiqueDto,
  ) {
    return this.calendrierService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un calendrier" })
  @ApiResponse({ status: 200, description: "Calendrier supprimé." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.calendrierService.remove(id);
  }
}
