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
import { ModulesService } from "./modules.service";
import { CreateModuleDto } from "./dto/create-module.dto";
import { UpdateModuleDto } from "./dto/update-module.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Modules")
@ApiBearerAuth()
@Controller("modules")
export class ModulesController {
  constructor(private readonly modulesService: ModulesService) {}

  @Post()
  @ApiOperation({ summary: "Créer un nouveau module" })
  @ApiResponse({ status: 201, description: "Module créé avec succès." })
  @ApiResponse({ status: 409, description: "Code module déjà utilisé." })
  @ApiResponse({ status: 403, description: "Accès refusé." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateModuleDto) {
    return this.modulesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les modules (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des modules." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.modulesService.findAll(query.page, query.limit, query.ecoleId);
  }

  @Get("absence-limits")
  @ApiOperation({ summary: "Lister les seuils d'absence par module" })
  @ApiResponse({ status: 200, description: "Liste des seuils d'absence." })
  @UseGuards(JwtAuthGuard)
  findAbsenceLimits(@Query() query: any) {
    return this.modulesService.findAbsenceLimits(query);
  }

  @Patch("absence-limits")
  @ApiOperation({ summary: "Mettre a jour le seuil d'absence d'un module" })
  @ApiResponse({ status: 200, description: "Seuil d'absence mis a jour." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateAbsenceLimit(@Body() dto: any) {
    return this.modulesService.updateAbsenceLimit(dto);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un module par son ID" })
  @ApiResponse({ status: 200, description: "Module trouvé." })
  @ApiResponse({ status: 404, description: "Module introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.modulesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour un module" })
  @ApiResponse({ status: 200, description: "Module mis à jour." })
  @ApiResponse({ status: 404, description: "Module introuvable." })
  @ApiResponse({ status: 409, description: "Code module déjà utilisé." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateModuleDto,
  ) {
    return this.modulesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un module" })
  @ApiResponse({ status: 200, description: "Module supprimé." })
  @ApiResponse({ status: 404, description: "Module introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.modulesService.remove(id);
  }
}
