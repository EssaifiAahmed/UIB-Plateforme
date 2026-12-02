import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsInt,
  IsEnum,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum TypeEcole {
  FACULTE = "FACULTE",
  ECOLE = "ECOLE",
}

export class CreateEcoleDto {
  @ApiProperty({ description: "ID de l'université parente", example: 1 })
  @IsInt()
  universite_id: number;

  @ApiProperty({
    description: "Nom de l'école / faculté",
    example: "Faculté des Sciences",
  })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiProperty({
    description: "Type d'établissement",
    enum: TypeEcole,
    example: TypeEcole.FACULTE,
  })
  @IsEnum(TypeEcole)
  type: TypeEcole;

  @ApiPropertyOptional({
    description: "L'école est-elle suspendue ?",
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  est_suspendue?: boolean;
}
