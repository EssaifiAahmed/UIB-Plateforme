import { IsInt, IsNotEmpty, IsEnum } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

enum Semestre {
  S1 = "S1",
  S2 = "S2",
  S3 = "S3",
  S4 = "S4",
  S5 = "S5",
  S6 = "S6",
}

export class CreatePlanEtudeDto {
  @ApiProperty({ description: "ID de la filière", example: 1 })
  @IsInt()
  @IsNotEmpty()
  filiere_id: number;

  @ApiProperty({ description: "ID du module", example: 1 })
  @IsInt()
  @IsNotEmpty()
  module_id: number;

  @ApiProperty({ description: "ID de l'année universitaire", example: 1 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiProperty({
    description: "Semestre d'enseignement",
    enum: Semestre,
    example: Semestre.S1,
  })
  @IsEnum(Semestre)
  @IsNotEmpty()
  semestre: Semestre;
}
