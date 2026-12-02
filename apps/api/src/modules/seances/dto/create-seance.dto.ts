import { IsInt, IsNotEmpty, IsOptional, IsEnum, IsBoolean, IsDate, IsString } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum JourSemaine {
  LUNDI = "LUNDI",
  MARDI = "MARDI",
  MERCREDI = "MERCREDI",
  JEUDI = "JEUDI",
  VENDREDI = "VENDREDI",
  SAMEDI = "SAMEDI",
  DIMANCHE = "DIMANCHE",
}

export class CreateSeanceDto {
  @ApiProperty({ description: "ID du calendrier (EDT) parent", example: 1 })
  @IsInt()
  @IsNotEmpty()
  edt_id: number;

  @ApiProperty({ description: "ID de l'affectation enseignant", example: 1 })
  @IsInt()
  @IsNotEmpty()
  affectation_id: number;

  @ApiPropertyOptional({ description: "ID de la salle", example: 1 })
  @IsOptional()
  @IsInt()
  salle_id?: number;

  @ApiProperty({
    description: "Jour de la semaine",
    enum: JourSemaine,
    example: JourSemaine.LUNDI,
  })
  @IsEnum(JourSemaine)
  @IsNotEmpty()
  jour: JourSemaine;

  @ApiProperty({ description: "Heure de début", example: "2025-01-01T08:30:00Z" })
  @Type(() => Date)
  @IsDate()
  @IsNotEmpty()
  heure_debut: Date;

  @ApiProperty({ description: "Heure de fin", example: "2025-01-01T10:30:00Z" })
  @Type(() => Date)
  @IsDate()
  @IsNotEmpty()
  heure_fin: Date;

  @ApiPropertyOptional({ description: "Conflit de salle détecté", default: false })
  @IsOptional()
  @IsBoolean()
  conflit_salle?: boolean;

  @ApiPropertyOptional({ description: "Conflit de professeur détecté", default: false })
  @IsOptional()
  @IsBoolean()
  conflit_prof?: boolean;

  @ApiPropertyOptional({ description: "Salle temporaire (si conflit)", example: "Amphi C" })
  @IsOptional()
  @IsString()
  salle_temp?: string;
}
