import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsInt,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateCampusDto {
  @ApiProperty({ description: "ID de l'université parente", example: 1 })
  @IsInt()
  universite_id: number;

  @ApiProperty({ description: "Nom du campus", example: "Campus Central" })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiProperty({ description: "Ville du campus", example: "Kénitra" })
  @IsString()
  @IsNotEmpty()
  ville: string;

  @ApiPropertyOptional({
    description: "Adresse complète",
    example: "Avenue de l'Université, BP 133",
  })
  @IsOptional()
  @IsString()
  adresse?: string;

  @ApiPropertyOptional({
    description: "Est-ce le campus principal ?",
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  est_principal?: boolean;
}
