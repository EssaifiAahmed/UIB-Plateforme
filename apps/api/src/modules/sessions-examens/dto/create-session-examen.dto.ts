import { IsInt, IsNotEmpty, IsOptional, IsString, IsEnum, IsDate } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum TypeSession {
  NORMALE = "NORMALE",
  RATTRAPAGE = "RATTRAPAGE",
}

export class CreateSessionExamenDto {
  @ApiProperty({ description: "ID de l'année universitaire", example: 1 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiProperty({
    description: "Type de session",
    enum: TypeSession,
    example: TypeSession.NORMALE,
  })
  @IsEnum(TypeSession)
  @IsNotEmpty()
  type: TypeSession;

  @ApiProperty({ description: "Libellé de la session", example: "Session Normale Janvier 2026" })
  @IsString()
  @IsNotEmpty()
  libelle: string;

  @ApiPropertyOptional({ description: "Date de début de la session", example: "2026-01-15" })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  date_debut?: Date;

  @ApiPropertyOptional({ description: "Date de fin de la session", example: "2026-01-30" })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  date_fin?: Date;
}
