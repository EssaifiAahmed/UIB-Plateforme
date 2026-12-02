import { IsEnum, IsNotEmpty } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

enum Semestre {
  S1 = "S1",
  S2 = "S2",
  S3 = "S3",
  S4 = "S4",
  S5 = "S5",
  S6 = "S6",
}

export class UpdatePlanEtudeSemesterDto {
  @ApiProperty({
    description: "Nouveau semestre d'enseignement",
    enum: Semestre,
    example: Semestre.S1,
  })
  @IsEnum(Semestre)
  @IsNotEmpty()
  semestre: Semestre;
}
