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
import { DocumentsOfficielsService } from "./documents-officiels.service";
import { CreateDocumentOfficielDto } from "./dto/create-document-officiel.dto";
import { UpdateDocumentOfficielDto } from "./dto/update-document-officiel.dto";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";

@ApiTags("Documents Officiels")
@ApiBearerAuth()
@Controller("documents-officiels")
export class DocumentsOfficielsController {
  constructor(private readonly documentsService: DocumentsOfficielsService) {}

  @Post()
  @ApiOperation({ summary: "Générer/Enregistrer un document officiel" })
  @ApiResponse({ status: 201, description: "Document enregistré." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  create(@Body() dto: CreateDocumentOfficielDto) {
    return this.documentsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Lister les documents officiels (paginé)" })
  @ApiResponse({ status: 200, description: "Liste des documents." })
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationQueryDto) {
    return this.documentsService.findAll(query.page, query.limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtenir un document par ID" })
  @ApiResponse({ status: 200, description: "Document trouvé." })
  @UseGuards(JwtAuthGuard)
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.documentsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Mettre à jour un document officiel" })
  @ApiResponse({ status: 200, description: "Document mis à jour." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDocumentOfficielDto,
  ) {
    return this.documentsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Supprimer un document officiel" })
  @ApiResponse({ status: 200, description: "Document supprimé." })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE", "AGENT_SCOLARITE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.documentsService.remove(id);
  }
}
