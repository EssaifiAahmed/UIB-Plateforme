import { IsInt, IsNotEmpty, IsOptional, IsBoolean, IsString, IsDate } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateAbsenceDto {
  @ApiProperty({ description: "ID de l'étudiant", example: 1 })
  @IsInt()
  @IsNotEmpty()
  etudiant_id: number;

  @ApiPropertyOptional({ description: "ID de l'élément de module concerné", example: 1 })
  @IsOptional()
  @IsInt()
  element_id?: number;

  @ApiPropertyOptional({ description: "ID de la séance", example: 1 })
  @IsOptional()
  @IsInt()
  seance_id?: number;

  @ApiPropertyOptional({ description: "ID du groupe TD ou TP concerne", example: 1 })
  @IsOptional()
  @IsInt()
  groupe_id?: number;

  @ApiProperty({ description: "Date de l'absence", example: "2026-05-15" })
  @Type(() => Date)
  @IsDate()
  @IsNotEmpty()
  date_absence: Date;

  @ApiPropertyOptional({ description: "L'absence est-elle justifiée ?", default: false })
  @IsOptional()
  @IsBoolean()
  est_justifiee?: boolean;

  @ApiPropertyOptional({ description: "Motif de l'absence", example: "Maladie" })
  @IsOptional()
  @IsString()
  motif?: string;

  @ApiPropertyOptional({ description: "URL vers le document justificatif" })
  @IsOptional()
  @IsString()
  justificatif_url?: string;
}
