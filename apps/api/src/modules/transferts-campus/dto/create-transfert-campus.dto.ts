import { IsInt, IsNotEmpty, IsOptional, IsBoolean, IsString, IsDate } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateTransfertCampusDto {
  @ApiProperty({ description: "ID de l'étudiant", example: 1 })
  @IsInt()
  @IsNotEmpty()
  etudiant_id: number;

  @ApiProperty({ description: "ID du campus d'origine", example: 1 })
  @IsInt()
  @IsNotEmpty()
  campus_origine_id: number;

  @ApiProperty({ description: "ID du campus de destination", example: 2 })
  @IsInt()
  @IsNotEmpty()
  campus_destination_id: number;

  @ApiPropertyOptional({ description: "ID de l'inscription d'origine", example: 1 })
  @IsOptional()
  @IsInt()
  inscription_origine_id?: number;

  @ApiPropertyOptional({ description: "ID de l'inscription de destination", example: 2 })
  @IsOptional()
  @IsInt()
  inscription_dest_id?: number;

  @ApiProperty({ description: "Date du transfert", example: "2026-09-01" })
  @Type(() => Date)
  @IsDate()
  @IsNotEmpty()
  date_transfert: Date;

  @ApiPropertyOptional({ description: "Historique académique conservé ?", default: true })
  @IsOptional()
  @IsBoolean()
  historique_conserve?: boolean;

  @ApiPropertyOptional({ description: "Motif du transfert", example: "Rapprochement familial" })
  @IsOptional()
  @IsString()
  motif?: string;

  @ApiPropertyOptional({ description: "ID de la personne ayant approuvé le transfert", example: 1 })
  @IsOptional()
  @IsInt()
  approuve_par?: number;
}
