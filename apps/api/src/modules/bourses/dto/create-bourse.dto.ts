import { IsInt, IsNotEmpty, IsOptional, IsEnum, IsNumber } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum TypeSelection {
  CONCOURS = "CONCOURS",
  ETUDE_DOSSIER = "ETUDE_DOSSIER",
}

enum DecisionBourse {
  EN_ATTENTE = "EN_ATTENTE",
  ATTRIBUEE = "ATTRIBUEE",
  REFUSEE = "REFUSEE",
}

export class CreateBourseDto {
  @ApiProperty({ description: "ID de l'étudiant", example: 1 })
  @IsInt()
  @IsNotEmpty()
  etudiant_id: number;

  @ApiProperty({ description: "ID de l'année universitaire", example: 1 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiProperty({
    description: "Type de sélection",
    enum: TypeSelection,
    example: TypeSelection.ETUDE_DOSSIER,
  })
  @IsEnum(TypeSelection)
  @IsNotEmpty()
  type_selection: TypeSelection;

  @ApiPropertyOptional({ description: "Taux de la bourse (ex: 50.00)", example: 50.0 })
  @IsOptional()
  @IsNumber()
  taux?: number;

  @ApiPropertyOptional({
    description: "Décision concernant la bourse",
    enum: DecisionBourse,
    default: DecisionBourse.EN_ATTENTE,
  })
  @IsOptional()
  @IsEnum(DecisionBourse)
  decision?: DecisionBourse;
}
