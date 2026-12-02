import { IsInt, IsNotEmpty, IsOptional, IsEnum, IsString } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum TypeDocument {
  ATTESTATION_INSCRIPTION = "ATTESTATION_INSCRIPTION",
  RELEVE_NOTES = "RELEVE_NOTES",
  CERTIFICAT_SCOLARITE = "CERTIFICAT_SCOLARITE",
  ATTESTATION_REUSSITE = "ATTESTATION_REUSSITE",
}

enum DureeConservation {
  VIE = "VIE",
  DIX_ANS = "DIX_ANS",
  UN_AN = "UN_AN",
}

export class CreateDocumentOfficielDto {
  @ApiPropertyOptional({ description: "ID de l'étudiant", example: 1 })
  @IsOptional()
  @IsInt()
  etudiant_id?: number;

  @ApiPropertyOptional({ description: "ID de l'année universitaire", example: 1 })
  @IsOptional()
  @IsInt()
  annee_id?: number;

  @ApiProperty({
    description: "Type de document",
    enum: TypeDocument,
  })
  @IsEnum(TypeDocument)
  @IsNotEmpty()
  type: TypeDocument;

  @ApiProperty({ description: "Numéro unique du document", example: "DOC-2026-001" })
  @IsString()
  @IsNotEmpty()
  numero_document: string;

  @ApiPropertyOptional({ description: "Langue du document", default: "fr" })
  @IsOptional()
  @IsString()
  langue?: string;

  @ApiPropertyOptional({
    description: "Durée de conservation",
    enum: DureeConservation,
    default: DureeConservation.VIE,
  })
  @IsOptional()
  @IsEnum(DureeConservation)
  duree_conservation?: DureeConservation;

  @ApiPropertyOptional({ description: "Signature numérique" })
  @IsOptional()
  @IsString()
  signature_numerique?: string;

  @ApiPropertyOptional({ description: "QR Code" })
  @IsOptional()
  @IsString()
  qr_code?: string;

  @ApiPropertyOptional({ description: "URL du fichier généré" })
  @IsOptional()
  @IsString()
  fichier_url?: string;

  @ApiPropertyOptional({ description: "ID de la personne (DP) ayant approuvé", example: 1 })
  @IsOptional()
  @IsInt()
  approuve_par?: number;
}
