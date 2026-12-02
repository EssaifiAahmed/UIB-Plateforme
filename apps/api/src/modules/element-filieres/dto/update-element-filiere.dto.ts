import { IsInt, IsOptional, Max, Min } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class UpdateElementFiliereDto {
  @ApiPropertyOptional({ description: "Pondération de l'élément dans la filière, en pourcentage", minimum: 0, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  poids?: number;
}
