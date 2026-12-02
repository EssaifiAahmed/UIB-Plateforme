import { IsInt, IsNotEmpty, IsOptional, IsBoolean, IsEnum } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum StatutInscription {
  EN_ATTENTE = "EN_ATTENTE",
  VALIDEE = "VALIDEE",
  ACTIVE = "ACTIVE",
  ABANDONNEE = "ABANDONNEE",
  SUSPENDUE = "SUSPENDUE",
  TARDIVE = "TARDIVE",
  REFUSEE = "REFUSEE",
}

export class CreateInscriptionDto {
  @ApiProperty({ description: "ID de l'étudiant", example: 1 })
  @IsInt()
  @IsNotEmpty()
  etudiant_id: number;

  @ApiProperty({ description: "ID de l'année universitaire", example: 1 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiProperty({ description: "ID de la filière", example: 1 })
  @IsInt()
  @IsNotEmpty()
  filiere_id: number;

  @ApiProperty({ description: "ID du niveau d'étude", example: 1 })
  @IsInt()
  @IsNotEmpty()
  niveau_id: number;

  @ApiPropertyOptional({ description: "ID du groupe affecté" })
  @IsOptional()
  @IsInt()
  groupe_id?: number;

  @ApiPropertyOptional({
    description: "Statut de l'inscription",
    enum: StatutInscription,
    default: StatutInscription.EN_ATTENTE,
  })
  @IsOptional()
  @IsEnum(StatutInscription)
  status?: StatutInscription;

  @ApiPropertyOptional({ description: "Indique si l'étudiant est redoublant", default: false })
  @IsOptional()
  @IsBoolean()
  est_redoublant?: boolean;

  @ApiPropertyOptional({ description: "Indique si l'inscription est tardive", default: false })
  @IsOptional()
  @IsBoolean()
  est_tardive?: boolean;
}
