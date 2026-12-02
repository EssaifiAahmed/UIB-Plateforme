import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { ElementFilieresService } from "./element-filieres.service";
import { CreateElementFiliereDto } from "./dto/create-element-filiere.dto";
import { UpdateElementFiliereDto } from "./dto/update-element-filiere.dto";
import { UpdateModuleWeightsDto } from "./dto/update-module-weights.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Éléments de Filières (Poids)")
@ApiBearerAuth()
@Controller("element-filieres")
export class ElementFilieresController {
  constructor(private readonly elementFilieresService: ElementFilieresService) {}

  @Post()
  @ApiOperation({ summary: "Créer ou mettre à jour le poids d'un élément dans une filière" })
  @ApiResponse({ status: 201, description: "Poids enregistré." })
  @ApiResponse({ status: 400, description: "Entité parente introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateElementFiliereDto) {
    return this.elementFilieresService.createOrUpdate(dto);
  }

  @Patch("module-weights")
  @ApiOperation({ summary: "Enregistrer les ponderations des elements d'un module" })
  @ApiResponse({ status: 200, description: "Ponderations du module enregistrees." })
  @ApiResponse({ status: 400, description: "La somme doit etre exactement 100%." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateModuleWeights(@Body() dto: UpdateModuleWeightsDto) {
    return this.elementFilieresService.updateModuleWeights(dto);
  }

  @Get("filiere/:filiereId")
  @ApiOperation({ summary: "Récupérer les éléments et leurs poids pour une filière" })
  @ApiResponse({ status: 200, description: "Liste des éléments et poids." })
  @UseGuards(JwtAuthGuard)
  findByFiliere(@Param("filiereId", ParseIntPipe) filiereId: number) {
    return this.elementFilieresService.findByFiliere(filiereId);
  }

  @Patch("element/:elementId/filiere/:filiereId")
  @ApiOperation({ summary: "Mettre à jour le poids d'un élément" })
  @ApiResponse({ status: 200, description: "Poids mis à jour." })
  @ApiResponse({ status: 400, description: "Mapping introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("elementId", ParseIntPipe) elementId: number,
    @Param("filiereId", ParseIntPipe) filiereId: number,
    @Body() dto: UpdateElementFiliereDto,
  ) {
    return this.elementFilieresService.update(elementId, filiereId, dto);
  }

  @Delete("element/:elementId/filiere/:filiereId")
  @ApiOperation({ summary: "Supprimer le mapping entre un élément et une filière" })
  @ApiResponse({ status: 200, description: "Mapping supprimé." })
  @ApiResponse({ status: 400, description: "Mapping introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(
    @Param("elementId", ParseIntPipe) elementId: number,
    @Param("filiereId", ParseIntPipe) filiereId: number,
  ) {
    return this.elementFilieresService.remove(elementId, filiereId);
  }
}
