import { IsInt, IsNotEmpty, IsOptional, Min } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateSectionDto {
  @ApiProperty({ description: "ID de la filière", example: 1 })
  @IsInt()
  @IsNotEmpty()
  filiere_id: number;

  @ApiProperty({ description: "ID de l'année universitaire", example: 1 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiProperty({ description: "ID du niveau d'étude", example: 1 })
  @IsInt()
  @IsNotEmpty()
  niveau_id: number;

  @ApiProperty({ description: "Numéro de la section", example: 1 })
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  numero: number;

  @ApiPropertyOptional({ description: "Capacité maximale de la section" })
  @IsOptional()
  @IsInt()
  @Min(1)
  capacite_max?: number;
}
