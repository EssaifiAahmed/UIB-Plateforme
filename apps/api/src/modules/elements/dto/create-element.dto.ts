import {
  IsString,
  IsNotEmpty,
  IsInt,
  IsOptional,
  IsNumber,
  Min,
  Max,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateElementDto {
  @ApiProperty({ description: "ID du module parent", example: 1 })
  @IsInt()
  module_id: number;

  @ApiProperty({
    description: "Nom de l'élément de module",
    example: "Algorithmique 1",
  })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiProperty({ description: "Code unique de l'élément", example: "EL-ALGO-1" })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ description: "Heures de cours magistral", default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  heures_cm?: number;

  @ApiPropertyOptional({ description: "Heures de travaux dirigés", default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  heures_td?: number;

  @ApiPropertyOptional({ description: "Heures de travaux pratiques", default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  heures_tp?: number;

  @ApiPropertyOptional({ description: "Taux horaire spécifique pour cet élément" })
  @IsOptional()
  @IsInt()
  @Min(0)
  taux_horaire?: number;

  @ApiPropertyOptional({
    description: "Note éliminatoire (ex: 5.00)",
    example: 5.0,
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(20)
  note_eliminatoire?: number;

  @ApiPropertyOptional({ description: "Nombre maximum de contrôles continus", default: 3 })
  @IsOptional()
  @IsInt()
  @Min(0)
  max_cc?: number;

  @ApiPropertyOptional({ description: "Nombre maximum de travaux pratiques", default: 5 })
  @IsOptional()
  @IsInt()
  @Min(0)
  max_tp?: number;
}
