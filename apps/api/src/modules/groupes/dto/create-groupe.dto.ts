import { IsInt, IsNotEmpty, IsOptional, Min, IsEnum } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum TypeGroupe {
  CM = "CM",
  TD = "TD",
  TP = "TP",
  TD_TP = "TD_TP",
}

export class CreateGroupeDto {
  @ApiProperty({ description: "ID de la section parente", example: 1 })
  @IsInt()
  @IsNotEmpty()
  section_id: number;

  @ApiProperty({ description: "Numéro du groupe", example: 1 })
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  numero: number;

  @ApiPropertyOptional({
    description: "Type de groupe",
    enum: TypeGroupe,
    default: TypeGroupe.TD,
  })
  @IsOptional()
  @IsEnum(TypeGroupe)
  type?: TypeGroupe;
}
