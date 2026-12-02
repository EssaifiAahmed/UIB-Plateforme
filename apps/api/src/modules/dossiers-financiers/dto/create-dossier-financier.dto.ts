import { IsInt, IsNotEmpty, IsOptional, IsEnum, IsNumber } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum StatutFinancier {
  EN_ATTENTE = "EN_ATTENTE",
  PARTIELLEMENT_PAYE = "PARTIELLEMENT_PAYE",
  SOLDE = "SOLDE",
  EN_RETARD = "EN_RETARD",
}

export class CreateDossierFinancierDto {
  @ApiProperty({ description: "ID de l'étudiant", example: 1 })
  @IsInt()
  @IsNotEmpty()
  etudiant_id: number;

  @ApiProperty({ description: "ID de l'année universitaire", example: 1 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiPropertyOptional({ description: "ID de la bourse (le cas échéant)", example: 1 })
  @IsOptional()
  @IsInt()
  bourse_id?: number;

  @ApiProperty({ description: "Montant total de la scolarité", example: 50000.0 })
  @IsNumber()
  @IsNotEmpty()
  montant_total: number;

  @ApiPropertyOptional({ description: "Montant déduit de la bourse", example: 10000.0, default: 0 })
  @IsOptional()
  @IsNumber()
  montant_bourse?: number;

  @ApiProperty({ description: "Montant net à payer", example: 40000.0 })
  @IsNumber()
  @IsNotEmpty()
  montant_net: number;

  @ApiPropertyOptional({
    description: "Statut du dossier",
    enum: StatutFinancier,
    default: StatutFinancier.EN_ATTENTE,
  })
  @IsOptional()
  @IsEnum(StatutFinancier)
  statut?: StatutFinancier;
}
