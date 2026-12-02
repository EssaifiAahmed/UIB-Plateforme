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
import { ResultatsService } from "./resultats.service";
import { CreateResultatDto } from "./dto/create-resultat.dto";
import { UpdateResultatDto } from "./dto/update-resultat.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Résultats Finaux")
@ApiBearerAuth()
@Controller("resultats")
export class ResultatsController {
  constructor(private readonly resultatsService: ResultatsService) {}

  @Post()
  @ApiOperation({ summary: "Enregistrer un résultat de délibération" })
  @ApiResponse({ status: 201, description: "Résultat enregistré." })
  @ApiResponse({ status: 409, description: "Résultat déjà existant pour cet étudiant." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateResultatDto) {
    return this.resultatsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les résultats (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des résultats." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.resultatsService.findAll(query.page, query.limit);
  }

  @Get("etudiant/:etudiantId")
  @ApiOperation({ summary: "Récupérer l'historique des résultats d'un étudiant" })
  @ApiResponse({ status: 200, description: "Historique des résultats." })
  @UseGuards(JwtAuthGuard)
  findByEtudiant(@Param("etudiantId", ParseIntPipe) etudiantId: number) {
    return this.resultatsService.findByEtudiant(etudiantId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un résultat par son ID" })
  @ApiResponse({ status: 200, description: "Résultat trouvé." })
  @ApiResponse({ status: 404, description: "Résultat introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.resultatsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier un résultat" })
  @ApiResponse({ status: 200, description: "Résultat mis à jour." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateResultatDto,
  ) {
    return this.resultatsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un résultat" })
  @ApiResponse({ status: 200, description: "Résultat supprimé." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.resultatsService.remove(id);
  }
}
