import { PartialType, ApiPropertyOptional } from "@nestjs/swagger";
import { CreateDemandeDocumentDto } from "./create-demande-document.dto";
import { IsOptional, IsString } from "class-validator";

export class UpdateDemandeDocumentDto extends PartialType(CreateDemandeDocumentDto) {
  @ApiPropertyOptional({ description: "URL du fichier PDF délivré pour la demande" })
  @IsOptional()
  @IsString()
  fichier_url?: string;
}
