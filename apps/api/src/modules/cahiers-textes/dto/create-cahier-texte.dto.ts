import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from "class-validator";

export enum CahierSemestreDto {
  S1 = "S1",
  S2 = "S2",
  S3 = "S3",
  S4 = "S4",
  S5 = "S5",
  S6 = "S6",
}

export class CreateCahierTexteDto {
  @ApiProperty()
  @IsInt()
  prof_id: number;

  @ApiProperty()
  @IsInt()
  annee_id: number;

  @ApiProperty()
  @IsInt()
  filiere_id: number;

  @ApiProperty()
  @IsInt()
  element_id: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  affectation_id?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  niveau_id?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  section_id?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  groupe_id?: number;

  @ApiProperty({ enum: CahierSemestreDto })
  @IsEnum(CahierSemestreDto)
  semestre: CahierSemestreDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  cycle?: string;

  @ApiProperty()
  @IsDateString()
  date_seance: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  heure_debut: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  heure_fin: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  activites: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  objectifs: string;
}
