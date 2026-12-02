import { IsString, IsNotEmpty, IsOptional, IsInt, Min } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateNiveauEtudeDto {
  @ApiProperty({ description: "Code unique du niveau", example: "L1" })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    description: "Nom du niveau d'étude",
    example: "Licence 1ère année",
  })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiPropertyOptional({
    description: "Nombre de semestres",
    default: 2,
    example: 2,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  nb_semestres?: number;
}
