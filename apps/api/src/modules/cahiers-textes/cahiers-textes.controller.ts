import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";
import { CahiersTextesService } from "./cahiers-textes.service";
import { CreateCahierTexteDto } from "./dto/create-cahier-texte.dto";
import { CahierTexteQueryDto } from "./dto/cahier-texte-query.dto";

@ApiTags("Cahiers de textes")
@ApiBearerAuth()
@Controller("cahiers-textes")
@UseGuards(JwtAuthGuard, RolesGuard)
export class CahiersTextesController {
  constructor(private readonly cahiersTextesService: CahiersTextesService) {}

  @Post()
  @ApiOperation({ summary: "Enregistrer une seance dans le cahier de textes" })
  @Roles("SUPER_ADMIN", "PROFESSEUR")
  create(@Body() dto: CreateCahierTexteDto) {
    return this.cahiersTextesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Consulter les cahiers de textes filtres" })
  @Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE", "AGENT_SCOLARITE", "PROFESSEUR")
  findAll(@Query() query: CahierTexteQueryDto) {
    return this.cahiersTextesService.findAll(query);
  }
}
