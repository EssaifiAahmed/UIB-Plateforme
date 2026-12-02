import { IsInt, IsNotEmpty, IsOptional, IsEnum } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum TypeDocument {
  ATTESTATION_INSCRIPTION = "ATTESTATION_INSCRIPTION",
  RELEVE_NOTES = "RELEVE_NOTES",
  CERTIFICAT_SCOLARITE = "CERTIFICAT_SCOLARITE",
  ATTESTATION_REUSSITE = "ATTESTATION_REUSSITE",
  DIPLOME = "DIPLOME",
}

enum StatusDemandeDoc {
  EN_ATTENTE = "EN_ATTENTE",
  ACCEPTEE = "ACCEPTEE",
  REFUSEE = "REFUSEE",
  DELIVREE = "DELIVREE",
}

export class CreateDemandeDocumentDto {
  @ApiProperty({ description: "ID de l'étudiant demandeur", example: 1 })
  @IsInt()
  @IsNotEmpty()
  etudiant_id: number;

  @ApiProperty({
    description: "Type de document demandé",
    enum: TypeDocument,
  })
  @IsEnum(TypeDocument)
  @IsNotEmpty()
  type_document: TypeDocument;

  @ApiPropertyOptional({
    description: "Statut de la demande",
    enum: StatusDemandeDoc,
    default: StatusDemandeDoc.EN_ATTENTE,
  })
  @IsOptional()
  @IsEnum(StatusDemandeDoc)
  statut?: StatusDemandeDoc;

  @ApiPropertyOptional({ description: "ID de l'agent ayant traité la demande", example: 1 })
  @IsOptional()
  @IsInt()
  traitee_par?: number;
}
