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
import { GroupesService } from "./groupes.service";
import { CreateGroupeDto } from "./dto/create-groupe.dto";
import { UpdateGroupeDto } from "./dto/update-groupe.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Groupes")
@ApiBearerAuth()
@Controller("groupes")
export class GroupesController {
  constructor(private readonly groupesService: GroupesService) {}

  @Post()
  @ApiOperation({ summary: "Créer un nouveau groupe" })
  @ApiResponse({ status: 201, description: "Groupe créé." })
  @ApiResponse({ status: 400, description: "Section introuvable." })
  @ApiResponse({ status: 409, description: "Conflit d'unicité." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateGroupeDto) {
    return this.groupesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les groupes (paginé et filtré)" })
  @ApiResponse({ status: 200, description: "Liste des groupes." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.groupesService.findAll(query.page, query.limit, query.sectionId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un groupe par son ID" })
  @ApiResponse({ status: 200, description: "Groupe trouvé." })
  @ApiResponse({ status: 404, description: "Groupe introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.groupesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour un groupe" })
  @ApiResponse({ status: 200, description: "Groupe mis à jour." })
  @ApiResponse({ status: 404, description: "Groupe introuvable." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateGroupeDto,
  ) {
    return this.groupesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un groupe" })
  @ApiResponse({ status: 200, description: "Groupe supprimé." })
  @ApiResponse({ status: 404, description: "Groupe introuvable." })
  @Roles("SUPER_ADMIN", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.groupesService.remove(id);
  }
}
