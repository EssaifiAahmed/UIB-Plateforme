import { IsString, IsNotEmpty } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateModuleDto {
  @ApiProperty({ description: "Code unique du module", example: "M-INFO-101" })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    description: "Nom du module",
    example: "Algorithmique et Programmation",
  })
  @IsString()
  @IsNotEmpty()
  nom: string;
}
