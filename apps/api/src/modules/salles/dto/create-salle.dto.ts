import { IsString, IsNotEmpty, IsInt, IsOptional, IsEnum, IsBoolean, Min } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum TypeSalle {
  COURS = "COURS",
  AMPHI = "AMPHI",
  LABO = "LABO",
  INFORMATIQUE = "INFORMATIQUE",
  BIBLIOTHEQUE = "BIBLIOTHEQUE",
  SALLE_REUNION = "SALLE_REUNION",
}

export class CreateSalleDto {
  @ApiProperty({ description: "ID du campus", example: 1 })
  @IsInt()
  @IsNotEmpty()
  campus_id: number;

  @ApiProperty({ description: "Nom ou numéro de la salle", example: "Salle 101" })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiProperty({
    description: "Type de salle",
    enum: TypeSalle,
    example: TypeSalle.COURS,
  })
  @IsEnum(TypeSalle)
  @IsNotEmpty()
  type: TypeSalle;

  @ApiPropertyOptional({ description: "Capacité de la salle", example: 40 })
  @IsOptional()
  @IsInt()
  @Min(1)
  capacite?: number;

  @ApiPropertyOptional({ description: "Nom du bâtiment", example: "Bâtiment A" })
  @IsOptional()
  @IsString()
  batiment?: string;

  @ApiPropertyOptional({ description: "Étage de la salle", example: 1 })
  @IsOptional()
  @IsInt()
  etage?: number;

  @ApiPropertyOptional({ description: "Indique si la salle est hors service", default: false })
  @IsOptional()
  @IsBoolean()
  est_hors_service?: boolean;
}
