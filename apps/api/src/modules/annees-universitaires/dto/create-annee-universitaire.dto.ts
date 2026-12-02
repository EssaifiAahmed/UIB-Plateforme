import { IsString, IsNotEmpty, IsBoolean, IsOptional, IsDate } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateAnneeUniversitaireDto {
  @ApiProperty({ description: "Libellé de l'année", example: "2025-2026" })
  @IsString()
  @IsNotEmpty()
  libelle: string;

  @ApiProperty({ description: "Date de début de l'année", example: "2025-09-01" })
  @Type(() => Date)
  @IsDate()
  @IsNotEmpty()
  date_debut: Date;

  @ApiProperty({ description: "Date de fin de l'année", example: "2026-07-31" })
  @Type(() => Date)
  @IsDate()
  @IsNotEmpty()
  date_fin: Date;

  @ApiPropertyOptional({ description: "Est-ce l'année universitaire en cours ?", default: false })
  @IsOptional()
  @IsBoolean()
  est_active?: boolean;
}
