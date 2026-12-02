import { IsInt, IsNotEmpty, IsOptional, IsString, IsEnum, IsBoolean, IsNumber, IsDate } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum TypeControle {
  EXAMEN = "EXAMEN",
  DS = "DS",
  CC = "CC",
  TP_NOTE = "TP_NOTE",
  ORAL = "ORAL",
  PROJET = "PROJET",
  STAGE = "STAGE",
}

export class CreateControleDto {
  @ApiProperty({ description: "ID de l'élément de module", example: 1 })
  @IsInt()
  @IsNotEmpty()
  element_id: number;

  @ApiProperty({ description: "ID de la session d'examen", example: 1 })
  @IsInt()
  @IsNotEmpty()
  session_id: number;

  @ApiPropertyOptional({ description: "ID de l'affectation enseignant" })
  @IsOptional()
  @IsInt()
  affectation_id?: number;

  @ApiProperty({
    description: "Type de contrôle",
    enum: TypeControle,
    example: TypeControle.EXAMEN,
  })
  @IsEnum(TypeControle)
  @IsNotEmpty()
  type: TypeControle;

  @ApiProperty({ description: "Libellé du contrôle", example: "Examen Final - Mathématiques" })
  @IsString()
  @IsNotEmpty()
  libelle: string;

  @ApiPropertyOptional({ description: "Date de passage", example: "2026-01-20" })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  date_passage?: Date;

  @ApiPropertyOptional({ description: "Coefficient du contrôle", default: 1.0, example: 1.5 })
  @IsOptional()
  @IsNumber()
  coefficient?: number;

  @ApiPropertyOptional({ description: "Est éliminatoire ?", default: false })
  @IsOptional()
  @IsBoolean()
  est_eliminatoire?: boolean;
}
