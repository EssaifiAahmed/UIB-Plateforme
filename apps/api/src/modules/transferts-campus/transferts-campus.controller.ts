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
import { TransfertsCampusService } from "./transferts-campus.service";
import { CreateTransfertCampusDto } from "./dto/create-transfert-campus.dto";
import { UpdateTransfertCampusDto } from "./dto/update-transfert-campus.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Transferts Inter-Campus")
@ApiBearerAuth()
@Controller("transferts-campus")
export class TransfertsCampusController {
  constructor(private readonly transfertsService: TransfertsCampusService) {}

  @Post()
  @ApiOperation({ summary: "Enregistrer un transfert de campus" })
  @ApiResponse({ status: 201, description: "Transfert enregistré." })
  @ApiResponse({ status: 400, description: "Campus origine et destination identiques." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateTransfertCampusDto) {
    return this.transfertsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister tous les transferts (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des transferts." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.transfertsService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un transfert par ID" })
  @ApiResponse({ status: 200, description: "Transfert trouvé." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.transfertsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifier un transfert" })
  @ApiResponse({ status: 200, description: "Transfert mis à jour." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateTransfertCampusDto,
  ) {
    return this.transfertsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un transfert" })
  @ApiResponse({ status: 200, description: "Transfert supprimé." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.transfertsService.remove(id);
  }
}
