import {
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum Semestre {
  S1 = "S1",
  S2 = "S2",
  S3 = "S3",
  S4 = "S4",
  S5 = "S5",
  S6 = "S6",
}

export class DeliberationModuleFinalOverrideDto {
  @ApiProperty({ description: "ID de l'étudiant", example: 12 })
  @IsInt()
  @IsNotEmpty()
  etudiant_id: number;

  @ApiProperty({ description: "ID du module", example: 5 })
  @IsInt()
  @IsNotEmpty()
  module_id: number;

  @ApiProperty({ description: "Moyenne finale décidée par le DP", minimum: 0, maximum: 20, example: 10 })
  @IsNumber()
  @Min(0)
  @Max(20)
  valeur: number;

  @ApiPropertyOptional({ description: "Motif de la modification" })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class CreateDeliberationDto {
  @ApiProperty({ description: "ID du campus", example: 1 })
  @IsInt()
  @IsNotEmpty()
  campus_id: number;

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

  @ApiProperty({
    description: "Semestre concerné",
    enum: Semestre,
    example: Semestre.S1,
  })
  @IsEnum(Semestre)
  @IsNotEmpty()
  semestre: Semestre;

  @ApiPropertyOptional({ description: "Date de la délibération", example: "2026-07-10" })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  date_deliberation?: Date;

  @ApiPropertyOptional({ description: "Contenu du PV de délibération" })
  @IsOptional()
  @IsString()
  pv_contenu?: string;

  @ApiPropertyOptional({ description: "Délibération validée", default: false })
  @IsOptional()
  @IsBoolean()
  est_validee?: boolean;

  @ApiPropertyOptional({ description: "ID du validateur (CompteUtilisateur)" })
  @IsOptional()
  @IsInt()
  validee_par?: number;

  @ApiPropertyOptional({
    description: "Corrections de moyennes finales de modules saisies pendant l'enregistrement",
    type: [DeliberationModuleFinalOverrideDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DeliberationModuleFinalOverrideDto)
  module_final_overrides?: DeliberationModuleFinalOverrideDto[];
}
