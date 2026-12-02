import { IsString, IsNotEmpty, IsInt } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateDepartementDto {
  @ApiProperty({ description: "ID de l'école parente", example: 1 })
  @IsInt()
  ecole_id: number;

  @ApiProperty({
    description: "Nom du département",
    example: "Département Informatique",
  })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiProperty({ description: "Code unique du département", example: "INFO" })
  @IsString()
  @IsNotEmpty()
  code: string;
}
