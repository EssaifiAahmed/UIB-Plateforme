import { IsInt, IsNotEmpty, IsOptional, IsEnum, IsString, IsDate } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum StatutConge {
  SOUMISE = "SOUMISE",
  APPROUVE_DP = "APPROUVE_DP",
  REFUSE_DP = "REFUSE_DP",
  VALIDE_RH = "VALIDE_RH",
  REFUSE_RH = "REFUSE_RH",
}

export class CreateDemandeCongeDto {
  @ApiProperty({ description: "ID du professeur", example: 1 })
  @IsInt()
  @IsNotEmpty()
  prof_id: number;

  @ApiProperty({ description: "Date de début du congé", example: "2026-07-01" })
  @Type(() => Date)
  @IsDate()
  @IsNotEmpty()
  date_debut: Date;

  @ApiProperty({ description: "Date de fin du congé", example: "2026-07-15" })
  @Type(() => Date)
  @IsDate()
  @IsNotEmpty()
  date_fin: Date;

  @ApiProperty({ description: "Nombre de jours", example: 14 })
  @IsInt()
  @IsNotEmpty()
  nb_jours: number;

  @ApiPropertyOptional({ description: "Motif du congé", example: "Congé annuel" })
  @IsOptional()
  @IsString()
  motif?: string;

  @ApiPropertyOptional({
    description: "Statut de la demande",
    enum: StatutConge,
    default: StatutConge.SOUMISE,
  })
  @IsOptional()
  @IsEnum(StatutConge)
  statut?: StatutConge;
}
