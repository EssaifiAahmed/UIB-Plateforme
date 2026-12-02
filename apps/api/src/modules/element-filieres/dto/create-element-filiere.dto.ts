import { IsInt, IsNotEmpty, IsOptional, Max, Min } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateElementFiliereDto {
  @ApiProperty({ description: "ID de l'élément de module", example: 1 })
  @IsInt()
  @IsNotEmpty()
  element_id: number;

  @ApiProperty({ description: "ID de la filière", example: 1 })
  @IsInt()
  @IsNotEmpty()
  filiere_id: number;

  @ApiPropertyOptional({ description: "Pondération de l'élément dans la filière, en pourcentage", default: 100, minimum: 0, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  poids?: number;
}
