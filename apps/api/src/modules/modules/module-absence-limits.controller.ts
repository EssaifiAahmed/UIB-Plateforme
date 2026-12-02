import { Body, Controller, Get, Patch, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";
import { ModulesService } from "./modules.service";

@ApiTags("Module absence limits")
@ApiBearerAuth()
@Controller("module-absence-limits")
export class ModuleAbsenceLimitsController {
  constructor(private readonly modulesService: ModulesService) {}

  @Get()
  @ApiOperation({ summary: "Lister les seuils d'absence par module" })
  @ApiResponse({ status: 200, description: "Liste des seuils d'absence." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: any) {
    return this.modulesService.findAbsenceLimits(query);
  }

  @Patch()
  @ApiOperation({ summary: "Mettre a jour le seuil d'absence d'un module" })
  @ApiResponse({ status: 200, description: "Seuil d'absence mis a jour." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(@Body() dto: any) {
    return this.modulesService.updateAbsenceLimit(dto);
  }
}
