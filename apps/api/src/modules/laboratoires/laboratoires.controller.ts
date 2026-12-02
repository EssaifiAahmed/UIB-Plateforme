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
import { LaboratoiresService } from "./laboratoires.service";
import { CreateLaboratoireDto } from "./dto/create-laboratoire.dto";
import { UpdateLaboratoireDto } from "./dto/update-laboratoire.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Laboratoires")
@ApiBearerAuth()
@Controller("laboratoires")
export class LaboratoiresController {
  constructor(private readonly laboratoiresService: LaboratoiresService) {}

  @Post()
  @ApiOperation({ summary: "Créer un nouveau laboratoire" })
  @ApiResponse({ status: 201, description: "Laboratoire créé avec succès." })
  @ApiResponse({
    status: 400,
    description: "Campus ou université introuvable.",
  })
  @ApiResponse({ status: 403, description: "Accès refusé." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateLaboratoireDto) {
    return this.laboratoiresService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les laboratoires (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des laboratoires." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.laboratoiresService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un laboratoire par son ID" })
  @ApiResponse({ status: 200, description: "Laboratoire trouvé." })
  @ApiResponse({ status: 404, description: "Laboratoire introuvable." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.laboratoiresService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour un laboratoire" })
  @ApiResponse({ status: 200, description: "Laboratoire mis à jour." })
  @ApiResponse({ status: 404, description: "Laboratoire introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateLaboratoireDto,
  ) {
    return this.laboratoiresService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un laboratoire" })
  @ApiResponse({ status: 200, description: "Laboratoire supprimé." })
  @ApiResponse({ status: 404, description: "Laboratoire introuvable." })
  @Roles("SUPER_ADMIN")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.laboratoiresService.remove(id);
  }
}
