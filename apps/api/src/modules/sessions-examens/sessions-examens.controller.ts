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
import { SessionsExamensService } from "./sessions-examens.service";
import { CreateSessionExamenDto } from "./dto/create-session-examen.dto";
import { UpdateSessionExamenDto } from "./dto/update-session-examen.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Sessions d'Examens")
@ApiBearerAuth()
@Controller("sessions-examens")
export class SessionsExamensController {
  constructor(private readonly sessionsService: SessionsExamensService) {}

  @Post()
  @ApiOperation({ summary: "Créer une nouvelle session d'examen" })
  @ApiResponse({ status: 201, description: "Session créée." })
  @ApiResponse({ status: 409, description: "Session existante pour cette année et ce type." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateSessionExamenDto) {
    return this.sessionsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les sessions d'examens (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des sessions." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.sessionsService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une session par son ID (inclus les contrôles)" })
  @ApiResponse({ status: 200, description: "Session trouvée." })
  @ApiResponse({ status: 404, description: "Session introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.sessionsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour une session" })
  @ApiResponse({ status: 200, description: "Session mise à jour." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateSessionExamenDto,
  ) {
    return this.sessionsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une session" })
  @ApiResponse({ status: 200, description: "Session supprimée." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.sessionsService.remove(id);
  }
}
