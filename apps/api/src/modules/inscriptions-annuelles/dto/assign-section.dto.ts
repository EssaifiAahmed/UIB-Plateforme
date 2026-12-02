import { IsInt, IsNotEmpty } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class AssignSectionDto {
  @ApiProperty({ description: "ID de la section cible", example: 1 })
  @IsInt()
  @IsNotEmpty()
  section_id: number;
}
