import { IsString, IsNotEmpty, IsOptional, IsInt } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateLaboratoireDto {
  @ApiProperty({ description: "ID du campus", example: 1 })
  @IsInt()
  campus_id: number;

  @ApiProperty({ description: "ID de l'université", example: 1 })
  @IsInt()
  universite_id: number;

  @ApiProperty({
    description: "Nom du laboratoire",
    example: "Laboratoire d'Intelligence Artificielle",
  })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiPropertyOptional({
    description: "Domaine de recherche",
    example: "Machine Learning & Data Science",
  })
  @IsOptional()
  @IsString()
  domaine_recherche?: string;
}
