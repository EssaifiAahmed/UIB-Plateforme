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
import { BoursesService } from "./bourses.service";
import { CreateBourseDto } from "./dto/create-bourse.dto";
import { UpdateBourseDto } from "./dto/update-bourse.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Bourses")
@ApiBearerAuth()
@Controller("bourses")
export class BoursesController {
  constructor(private readonly boursesService: BoursesService) {}

  @Post()
  @ApiOperation({ summary: "Enregistrer une demande de bourse" })
  @ApiResponse({ status: 201, description: "Demande enregistrée." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateBourseDto) {
    return this.boursesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister toutes les bourses (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des bourses." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.boursesService.findAll(query.page, query.limit);
  }

  @Get("etudiant/:etudiantId")
  @ApiOperation({ summary: "Historique des bourses d'un étudiant" })
  @ApiResponse({ status: 200, description: "Historique trouvé." })
  @UseGuards(JwtAuthGuard)
  findByEtudiant(@Param("etudiantId", ParseIntPipe) etudiantId: number) {
    return this.boursesService.findByEtudiant(etudiantId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir une bourse par ID" })
  @ApiResponse({ status: 200, description: "Bourse trouvée." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.boursesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier une bourse (ex: mettre à jour la décision)" })
  @ApiResponse({ status: 200, description: "Bourse mise à jour." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateBourseDto,
  ) {
    return this.boursesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer une bourse" })
  @ApiResponse({ status: 200, description: "Bourse supprimée." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.boursesService.remove(id);
  }
}
