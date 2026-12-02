import { IsString, IsNotEmpty, IsInt, IsEnum, IsDate } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty } from "@nestjs/swagger";

enum TypePeriode {
  S1 = "S1",
  S2 = "S2",
  VACANCES = "VACANCES",
  EXAMEN_NORMAL = "EXAMEN_NORMAL",
  EXAMEN_RATTRAPAGE = "EXAMEN_RATTRAPAGE",
}

export class CreatePeriodeDto {
  @ApiProperty({ description: "ID de l'année universitaire parente", example: 1 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiProperty({ description: "Nom de la période", example: "Semestre 1 Automne" })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiProperty({
    description: "Type de période",
    enum: TypePeriode,
    example: TypePeriode.S1,
  })
  @IsEnum(TypePeriode)
  @IsNotEmpty()
  type: TypePeriode;

  @ApiProperty({ description: "Date de début de la période", example: "2025-09-01" })
  @Type(() => Date)
  @IsDate()
  @IsNotEmpty()
  date_debut: Date;

  @ApiProperty({ description: "Date de fin de la période", example: "2026-01-15" })
  @Type(() => Date)
  @IsDate()
  @IsNotEmpty()
  date_fin: Date;
}
