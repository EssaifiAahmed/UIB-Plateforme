import { IsArray, IsInt, IsObject, IsOptional, IsString, Max, Min, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class GradebookRecordDto {
  @IsInt()
  etudiant_id: number;

  @IsOptional()
  @IsObject()
  values?: Record<string, number | null | "">;
}

export class SaveGradebookDto {
  @IsInt()
  annee_id: number;

  @IsInt()
  filiere_id: number;

  @IsOptional()
  @IsInt()
  niveau_id?: number;

  @IsOptional()
  @IsInt()
  section_id?: number;

  @IsOptional()
  @IsInt()
  groupe_id?: number;

  @IsInt()
  element_id: number;

  @IsOptional()
  @IsInt()
  affectation_id?: number;

  @IsInt()
  prof_id: number;

  @IsOptional()
  @IsString()
  semestre?: string;

  @IsOptional()
  @IsObject()
  weights?: Record<string, number>;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GradebookRecordDto)
  records: GradebookRecordDto[];
}

export class SaveGradeWeightsDto {
  @IsInt()
  annee_id: number;

  @IsInt()
  filiere_id: number;

  @IsOptional()
  @IsInt()
  niveau_id?: number;

  @IsOptional()
  @IsString()
  semestre?: string;

  @IsInt()
  element_id: number;

  @IsOptional()
  @IsInt()
  prof_id?: number | null;

  @IsObject()
  weights: Record<string, number>;
}
