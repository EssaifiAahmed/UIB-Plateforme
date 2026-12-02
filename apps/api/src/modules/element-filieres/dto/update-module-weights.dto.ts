import { Type } from "class-transformer";
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

class ModuleElementWeightDto {
  @ApiProperty({ description: "ID de l'element", example: 1 })
  @IsInt()
  @IsNotEmpty()
  element_id: number;

  @ApiProperty({ description: "Ponderation en pourcentage", minimum: 0, maximum: 100, example: 40 })
  @IsInt()
  @Min(0)
  @Max(100)
  poids: number;
}

export class UpdateModuleWeightsDto {
  @ApiProperty({ description: "ID de la filiere", example: 1 })
  @IsInt()
  @IsNotEmpty()
  filiere_id: number;

  @ApiProperty({ description: "ID du module", example: 1 })
  @IsInt()
  @IsNotEmpty()
  module_id: number;

  @ApiProperty({ type: [ModuleElementWeightDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ModuleElementWeightDto)
  weights: ModuleElementWeightDto[];
}
