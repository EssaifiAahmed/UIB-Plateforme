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
import { PaiementsService } from "./paiements.service";
import { CreatePaiementDto } from "./dto/create-paiement.dto";
import { UpdatePaiementDto } from "./dto/update-paiement.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Paiements")
@ApiBearerAuth()
@Controller("paiements")
export class PaiementsController {
  constructor(private readonly paiementsService: PaiementsService) {}

  @Post()
  @ApiOperation({ summary: "Enregistrer un paiement" })
  @ApiResponse({ status: 201, description: "Paiement enregistré." })
  @ApiResponse({ status: 409, description: "La référence de paiement existe déjà." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreatePaiementDto, @Request() req: any) {
    return this.paiementsService.create(dto, req.user?.userId);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les paiements (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des paiements." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.paiementsService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un paiement par ID" })
  @ApiResponse({ status: 200, description: "Paiement trouvé." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.paiementsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier un paiement" })
  @ApiResponse({ status: 200, description: "Paiement mis à jour." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdatePaiementDto,
  ) {
    return this.paiementsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un paiement" })
  @ApiResponse({ status: 200, description: "Paiement supprimé." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.paiementsService.remove(id);
  }
}
