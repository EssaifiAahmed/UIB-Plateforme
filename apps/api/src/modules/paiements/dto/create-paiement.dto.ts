import { IsInt, IsNotEmpty, IsOptional, IsEnum, IsNumber, IsString } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum ModePaiement {
  CASH = "CASH",
  VIREMENT = "VIREMENT",
  CHEQUE = "CHEQUE",
}

export class CreatePaiementDto {
  @ApiProperty({ description: "ID du dossier financier", example: 1 })
  @IsInt()
  @IsNotEmpty()
  dossier_id: number;

  @ApiProperty({ description: "ID de l'agent des finances ayant traité le paiement", example: 1 })
  @IsOptional()
  @IsInt()
  agent_finance_id?: number;

  @ApiProperty({ description: "Montant du paiement", example: 5000.0 })
  @IsNumber()
  @IsNotEmpty()
  montant: number;

  @ApiPropertyOptional({
    description: "Mode de paiement",
    enum: ModePaiement,
    default: ModePaiement.CASH,
  })
  @IsOptional()
  @IsEnum(ModePaiement)
  mode_paiement?: ModePaiement;

  @ApiPropertyOptional({ description: "Référence du paiement (n° de chèque, virement)", example: "CHQ-12345" })
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional({ description: "URL du reçu scanné" })
  @IsOptional()
  @IsString()
  recu_url?: string;
}
