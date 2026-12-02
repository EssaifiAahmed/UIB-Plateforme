import { IsInt, IsNotEmpty, IsOptional } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CloneSectionsDto {
  @ApiProperty({ description: "ID de la filiere cible", example: 1 })
  @IsInt()
  @IsNotEmpty()
  filiere_id: number;

  @ApiProperty({ description: "ID de l'annee universitaire cible", example: 2 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiProperty({ description: "ID du niveau cible", example: 1 })
  @IsInt()
  @IsNotEmpty()
  niveau_id: number;

  @ApiPropertyOptional({ description: "ID de l'annee source. Si absent, l'annee precedente est utilisee." })
  @IsOptional()
  @IsInt()
  source_annee_id?: number;
}
