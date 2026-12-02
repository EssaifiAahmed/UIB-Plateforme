import { IsInt, IsNotEmpty, IsOptional, IsBoolean, IsNumber, Min, Max } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateNoteDto {
  @ApiProperty({ description: "ID du contrôle", example: 1 })
  @IsInt()
  @IsNotEmpty()
  controle_id: number;

  @ApiProperty({ description: "ID de l'étudiant", example: 1 })
  @IsInt()
  @IsNotEmpty()
  etudiant_id: number;

  @ApiProperty({ description: "ID du professeur qui saisit la note", example: 1 })
  @IsInt()
  @IsNotEmpty()
  prof_id: number;

  @ApiPropertyOptional({ description: "Valeur de la note (sur 20)", example: 14.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0, { message: "La note doit être supérieure ou égale à 0." })
  @Max(20, { message: "La note doit être inférieure ou égale à 20." })
  valeur?: number;

  @ApiPropertyOptional({ description: "L'étudiant est absent", default: false })
  @IsOptional()
  @IsBoolean()
  est_absent?: boolean;

  @ApiPropertyOptional({ description: "Absence justifiée", default: false })
  @IsOptional()
  @IsBoolean()
  est_justifie?: boolean;

  @ApiPropertyOptional({ description: "Note validée par l'administration", default: false })
  @IsOptional()
  @IsBoolean()
  est_validee?: boolean;
}
