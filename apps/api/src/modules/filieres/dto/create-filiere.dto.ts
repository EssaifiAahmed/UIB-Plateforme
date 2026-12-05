import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsInt,
  IsEnum,
  Min,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum TypeFiliere {
  PREPA = "PREPA",
  LICENCE = "LICENCE",
  MASTER = "MASTER",
  CYCLE_INGENIEUR = "CYCLE_INGENIEUR",
  DOCTORAT = "DOCTORAT",
}

export class CreateFiliereDto {
  @ApiProperty({ description: "ID du département parent", example: 1 })
  @IsInt()
  departement_id: number;

  @ApiProperty({
    description: "Nom de la filière",
    example: "Génie Informatique",
  })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiProperty({ description: "Code unique de la filière", example: "GI" })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    description: "Type de la filière",
    enum: TypeFiliere,
    example: TypeFiliere.CYCLE_INGENIEUR,
  })
  @IsEnum(TypeFiliere)
  type: TypeFiliere;

  @ApiPropertyOptional({
    description: "Durée en années",
    default: 3,
    example: 3,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  duree_annees?: number;

  @ApiPropertyOptional({
    description: "Capacité maximale globale de la filière",
    example: 120,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  capacite_max?: number;

  @ApiPropertyOptional({
    description: "La filière est-elle suspendue ?",
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  est_suspendue?: boolean;
}
