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
import { NiveauxEtudeService } from "./niveaux-etude.service";
import { CreateNiveauEtudeDto } from "./dto/create-niveau-etude.dto";
import { UpdateNiveauEtudeDto } from "./dto/update-niveau-etude.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Niveaux d'Étude")
@ApiBearerAuth()
@Controller("niveaux-etude")
export class NiveauxEtudeController {
  constructor(private readonly niveauxEtudeService: NiveauxEtudeService) {}

  @Post()
  @ApiOperation({ summary: "Créer un nouveau niveau d'étude" })
  @ApiResponse({
    status: 201,
    description: "Niveau d'étude créé avec succès.",
  })
  @ApiResponse({ status: 403, description: "Accès refusé." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateNiveauEtudeDto) {
    return this.niveauxEtudeService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les niveaux d'étude (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des niveaux d'étude." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.niveauxEtudeService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un niveau d'étude par son ID" })
  @ApiResponse({ status: 200, description: "Niveau d'étude trouvé." })
  @ApiResponse({ status: 404, description: "Niveau d'étude introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.niveauxEtudeService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour un niveau d'étude" })
  @ApiResponse({ status: 200, description: "Niveau d'étude mis à jour." })
  @ApiResponse({ status: 404, description: "Niveau d'étude introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateNiveauEtudeDto,
  ) {
    return this.niveauxEtudeService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un niveau d'étude" })
  @ApiResponse({ status: 200, description: "Niveau d'étude supprimé." })
  @ApiResponse({ status: 404, description: "Niveau d'étude introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.niveauxEtudeService.remove(id);
  }
}
