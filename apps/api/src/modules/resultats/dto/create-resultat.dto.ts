import { IsInt, IsNotEmpty, IsOptional, IsEnum, IsBoolean, IsNumber } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum DecisionJury {
  VALIDE = "VALIDE",
  NON_VALIDE = "NON_VALIDE",
}

enum Mention {
  PASSABLE = "PASSABLE",
  ASSEZ_BIEN = "ASSEZ_BIEN",
  BIEN = "BIEN",
  TRES_BIEN = "TRES_BIEN",
}

export class CreateResultatDto {
  @ApiProperty({ description: "ID de l'étudiant", example: 1 })
  @IsInt()
  @IsNotEmpty()
  etudiant_id: number;

  @ApiProperty({ description: "ID de la délibération", example: 1 })
  @IsInt()
  @IsNotEmpty()
  deliberation_id: number;

  @ApiPropertyOptional({ description: "Moyenne du semestre 1", example: 12.5 })
  @IsOptional()
  @IsNumber()
  moyenne_s1?: number;

  @ApiPropertyOptional({ description: "Moyenne du semestre 2", example: 14.0 })
  @IsOptional()
  @IsNumber()
  moyenne_s2?: number;

  @ApiPropertyOptional({ description: "Moyenne annuelle", example: 13.25 })
  @IsOptional()
  @IsNumber()
  moyenne_annuelle?: number;

  @ApiProperty({
    description: "Décision du jury",
    enum: DecisionJury,
    example: DecisionJury.VALIDE,
  })
  @IsEnum(DecisionJury)
  @IsNotEmpty()
  decision: DecisionJury;

  @ApiPropertyOptional({
    description: "Mention obtenue",
    enum: Mention,
  })
  @IsOptional()
  @IsEnum(Mention)
  mention?: Mention;

  @ApiPropertyOptional({ description: "Résultat obtenu par compensation", default: false })
  @IsOptional()
  @IsBoolean()
  est_compense?: boolean;
}
