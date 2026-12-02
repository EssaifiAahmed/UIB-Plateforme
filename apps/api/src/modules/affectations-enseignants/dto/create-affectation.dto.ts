import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsBoolean, Min } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum TypeSeanceAffectation {
  CM = "CM",
  TD = "TD",
  TP = "TP",
}

export class CreateAffectationEnseignantDto {
  @ApiProperty({ description: "ID du professeur", example: 1 })
  @IsInt()
  @IsNotEmpty()
  prof_id: number;

  @ApiProperty({ description: "ID de l'élément de module", example: 1 })
  @IsInt()
  @IsNotEmpty()
  element_id: number;

  @ApiProperty({ description: "ID de l'année universitaire", example: 1 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiPropertyOptional({ description: "ID de la filiere concernee" })
  @IsOptional()
  @IsInt()
  filiere_id?: number;

  @ApiPropertyOptional({ description: "ID du niveau concerne" })
  @IsOptional()
  @IsInt()
  niveau_id?: number;

  @ApiProperty({ description: "Type de seance affectee", enum: TypeSeanceAffectation, example: TypeSeanceAffectation.CM })
  @IsEnum(TypeSeanceAffectation)
  type_seance: TypeSeanceAffectation;

  @ApiPropertyOptional({ description: "ID de la section (optionnel)" })
  @IsOptional()
  @IsInt()
  section_id?: number;

  @ApiPropertyOptional({ description: "ID du groupe (optionnel)" })
  @IsOptional()
  @IsInt()
  groupe_id?: number;

  @ApiPropertyOptional({ description: "Volume horaire affecté", default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  volume_horaire?: number;

  @ApiPropertyOptional({ description: "Indique si l'affectation est validée", default: false })
  @IsOptional()
  @IsBoolean()
  est_validee?: boolean;
}
