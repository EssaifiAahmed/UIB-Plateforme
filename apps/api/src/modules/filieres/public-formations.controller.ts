import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from "@nestjs/swagger";
import { FilieresService } from "./filieres.service";

@ApiTags("Public formations")
@Controller("public/formations")
export class PublicFormationsController {
  constructor(private readonly filieresService: FilieresService) {}

  @Get()
  @ApiOperation({ summary: "Lister les formations publiques avec leur programme" })
  @ApiQuery({ name: "ecoleId", required: false })
  @ApiQuery({ name: "ecoleSlug", required: false })
  @ApiResponse({ status: 200, description: "Liste publique des formations." })
  findAll(
    @Query("ecoleId") ecoleId?: string,
    @Query("ecoleSlug") ecoleSlug?: string,
  ) {
    return this.filieresService.findPublicFormations({
      ecoleId: ecoleId ? Number(ecoleId) : undefined,
      ecoleSlug,
    });
  }

  @Get(":code")
  @ApiOperation({ summary: "Obtenir une formation publique par code" })
  @ApiResponse({ status: 200, description: "Formation trouvée." })
  @ApiResponse({ status: 404, description: "Formation introuvable." })
  findOne(@Param("code") code: string) {
    return this.filieresService.findPublicFormationByCode(code);
  }
}
