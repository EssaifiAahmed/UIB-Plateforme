import { IsInt, IsNotEmpty, IsOptional, IsBoolean } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateCalendrierAcademiqueDto {
  @ApiProperty({ description: "ID de l'année universitaire", example: 1 })
  @IsInt()
  @IsNotEmpty()
  annee_id: number;

  @ApiProperty({ description: "ID de la filière", example: 1 })
  @IsInt()
  @IsNotEmpty()
  filiere_id: number;

  @ApiProperty({ description: "ID du niveau d'étude", example: 1 })
  @IsInt()
  @IsNotEmpty()
  niveau_id: number;

  @ApiPropertyOptional({ description: "Indique si le calendrier est actif", default: true })
  @IsOptional()
  @IsBoolean()
  est_actif?: boolean;
}
