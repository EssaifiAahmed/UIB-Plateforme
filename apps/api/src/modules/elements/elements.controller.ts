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
  Request,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { ElementsService } from "./elements.service";
import { CreateElementDto } from "./dto/create-element.dto";
import { UpdateElementDto } from "./dto/update-element.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Éléments de Module")
@ApiBearerAuth()
@Controller("elements")
export class ElementsController {
  constructor(private readonly elementsService: ElementsService) {}

  @Post()
  @ApiOperation({ summary: "Créer un nouvel élément de module" })
  @ApiResponse({ status: 201, description: "Élément créé avec succès." })
  @ApiResponse({ status: 400, description: "Module parent introuvable." })
  @ApiResponse({ status: 403, description: "Accès refusé." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateElementDto) {
    return this.elementsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les éléments (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des éléments." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto, @Request() req: any) {
    const queryEcoleId = (query as any).ecoleId ? Number((query as any).ecoleId) : undefined;
    const scopeEcoleId = req.user?.roles?.includes("DIRECTEUR_PEDAGOGIQUE")
      ? req.user.ecole_id
      : queryEcoleId;
    return this.elementsService.findAll(query.page, query.limit, scopeEcoleId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un élément par son ID" })
  @ApiResponse({ status: 200, description: "Élément trouvé." })
  @ApiResponse({ status: 404, description: "Élément introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.elementsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour un élément" })
  @ApiResponse({ status: 200, description: "Élément mis à jour." })
  @ApiResponse({ status: 400, description: "Module parent introuvable." })
  @ApiResponse({ status: 404, description: "Élément introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateElementDto,
  ) {
    return this.elementsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un élément" })
  @ApiResponse({ status: 200, description: "Élément supprimé." })
  @ApiResponse({ status: 404, description: "Élément introuvable." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.elementsService.remove(id);
  }
}
