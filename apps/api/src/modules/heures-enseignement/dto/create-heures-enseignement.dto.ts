import { IsInt, IsNotEmpty, IsOptional, IsBoolean } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateHeuresEnseignementDto {
  @ApiProperty({ description: "ID du professeur", example: 1 })
  @IsInt()
  @IsNotEmpty()
  prof_id: number;

  @ApiProperty({ description: "ID de l'année universitaire", example: 1 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiPropertyOptional({ description: "Total heures CM", example: 40, default: 0 })
  @IsOptional()
  @IsInt()
  total_cm?: number;

  @ApiPropertyOptional({ description: "Total heures TD", example: 20, default: 0 })
  @IsOptional()
  @IsInt()
  total_td?: number;

  @ApiPropertyOptional({ description: "Total heures TP", example: 10, default: 0 })
  @IsOptional()
  @IsInt()
  total_tp?: number;

  @ApiPropertyOptional({ description: "Total heures global", example: 70, default: 0 })
  @IsOptional()
  @IsInt()
  total_heures?: number;

  @ApiPropertyOptional({ description: "La charge minimale est-elle atteinte ?", default: false })
  @IsOptional()
  @IsBoolean()
  charge_min_atteinte?: boolean;
}
