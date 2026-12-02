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
import { HeuresEnseignementService } from "./heures-enseignement.service";
import { CreateHeuresEnseignementDto } from "./dto/create-heures-enseignement.dto";
import { UpdateHeuresEnseignementDto } from "./dto/update-heures-enseignement.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Heures d'Enseignement")
@ApiBearerAuth()
@Controller("heures-enseignement")
export class HeuresEnseignementController {
  constructor(private readonly heuresService: HeuresEnseignementService) {}

  @Post()
  @ApiOperation({ summary: "Enregistrer les heures d'un professeur pour une année" })
  @ApiResponse({ status: 201, description: "Heures enregistrées." })
  @ApiResponse({ status: 409, description: "Enregistrement déjà existant." })
  @Roles("SUPER_ADMIN", "AGENT_RH")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateHeuresEnseignementDto) {
    return this.heuresService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister les heures d'enseignement (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des heures." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.heuresService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un enregistrement par ID" })
  @ApiResponse({ status: 200, description: "Enregistrement trouvé." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.heuresService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier un enregistrement d'heures" })
  @ApiResponse({ status: 200, description: "Heures mises à jour." })
  @Roles("SUPER_ADMIN", "AGENT_RH")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateHeuresEnseignementDto,
  ) {
    return this.heuresService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un enregistrement" })
  @ApiResponse({ status: 200, description: "Enregistrement supprimé." })
  @Roles("SUPER_ADMIN", "AGENT_RH")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.heuresService.remove(id);
  }
}
