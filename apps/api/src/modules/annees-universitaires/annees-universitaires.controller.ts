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
import { AnneesUniversitairesService } from "./annees-universitaires.service";
import { CreateAnneeUniversitaireDto } from "./dto/create-annee-universitaire.dto";
import { UpdateAnneeUniversitaireDto } from "./dto/update-annee-universitaire.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Annees Universitaires")
@ApiBearerAuth()
@Controller("annees-universitaires")
export class AnneesUniversitairesController {
  constructor(private readonly anneesUniversitairesService: AnneesUniversitairesService) {}

  @Post()
  @ApiOperation({ summary: "Creer une nouvelle annee universitaire" })
  @ApiResponse({ status: 201, description: "Annee universitaire creee avec succes." })
  @ApiResponse({ status: 409, description: "Le libelle de l'annee est deja utilise." })
  @ApiResponse({ status: 403, description: "Acces refuse." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateAnneeUniversitaireDto) {
    return this.anneesUniversitairesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les annees universitaires" })
  @ApiResponse({ status: 200, description: "Liste des annees universitaires." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.anneesUniversitairesService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une annee universitaire par son ID" })
  @ApiResponse({ status: 200, description: "Annee universitaire trouvee." })
  @ApiResponse({ status: 404, description: "Annee universitaire introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.anneesUniversitairesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre a jour une annee universitaire" })
  @ApiResponse({ status: 200, description: "Annee universitaire mise a jour." })
  @ApiResponse({ status: 404, description: "Annee universitaire introuvable." })
  @ApiResponse({ status: 409, description: "Le libelle de l'annee est deja utilise." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateAnneeUniversitaireDto,
  ) {
    return this.anneesUniversitairesService.update(id, dto);
  }

  @Patch(":id/activate")
  @ApiOperation({ summary: "Activer une annee universitaire pour toute l'universite" })
  @ApiResponse({ status: 200, description: "Annee universitaire activee." })
  @ApiResponse({ status: 404, description: "Annee universitaire introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  activate(@Param("id", ParseIntPipe) id: number) {
    return this.anneesUniversitairesService.activate(id);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une annee universitaire" })
  @ApiResponse({ status: 200, description: "Annee universitaire supprimee." })
  @ApiResponse({ status: 404, description: "Annee universitaire introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.anneesUniversitairesService.remove(id);
  }
}
