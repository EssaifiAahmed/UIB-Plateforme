import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsArray, IsEnum, IsInt, IsNotEmpty, IsOptional } from "class-validator";

enum StatutProf {
  PERMANENT = "PERMANENT",
  VACATAIRE = "VACATAIRE",
}

export class UpdateProfesseurAccessDto {
  @ApiProperty({ description: "Ecole principale du professeur", example: 1 })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  ecole_id: number;

  @ApiPropertyOptional({ description: "Campus principal du professeur", example: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  campus_id?: number;

  @ApiPropertyOptional({
    description: "Statut dans l'ecole principale. Les autres ecoles sont traitees comme vacataires.",
    enum: StatutProf,
    default: StatutProf.PERMANENT,
  })
  @IsOptional()
  @IsEnum(StatutProf)
  statut?: StatutProf;

  @ApiPropertyOptional({
    description: "Filieres autorisees pour les interventions inter-ecoles",
    type: [Number],
    example: [1, 2, 3],
  })
  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  filiere_ids?: number[];
}
