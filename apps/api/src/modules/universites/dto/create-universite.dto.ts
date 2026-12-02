import { IsString, IsNotEmpty, IsOptional, IsEnum } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum StatutUniv {
  PUBLIC = "PUBLIC",
  PRIVE = "PRIVE",
  SEMI_PUBLIC = "SEMI_PUBLIC",
}

export class CreateUniversiteDto {
  @ApiProperty({ description: "Nom complet de l'université", example: "Université Ibn Tofail" })
  @IsString()
  @IsNotEmpty()
  nom_complet: string;

  @ApiProperty({ description: "Acronyme unique", example: "UIT" })
  @IsString()
  @IsNotEmpty()
  acronyme: string;

  @ApiPropertyOptional({
    description: "Statut de l'université",
    enum: StatutUniv,
    default: StatutUniv.SEMI_PUBLIC,
  })
  @IsOptional()
  @IsEnum(StatutUniv)
  statut?: StatutUniv;
}
