import { IsInt, IsNotEmpty, Min } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class UpdateNiveauCapaciteDto {
  @ApiProperty({ description: "ID de l'annee universitaire", example: 1 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiProperty({ description: "Capacite maximale du niveau dans la filiere", example: 100 })
  @IsInt()
  @Min(1)
  capacite_max: number;
}
