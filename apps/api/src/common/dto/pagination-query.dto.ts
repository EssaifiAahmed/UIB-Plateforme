import { IsOptional, IsInt, IsString, Min } from "class-validator";
import { Type } from "class-transformer";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class PaginationQueryDto {
  @ApiPropertyOptional({ description: "Page number (1-indexed)", default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({
    description: "Number of items per page",
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 20;

  @ApiPropertyOptional({
    description: "Filter by ecole ID",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  ecoleId?: number;

  @ApiPropertyOptional({
    description: "Filter by campus ID",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  campusId?: number;

  @ApiPropertyOptional({
    description: "Filter by filiere ID",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  filiereId?: number;

  @ApiPropertyOptional({
    description: "Filter by etudiant ID",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  etudiantId?: number;

  @ApiPropertyOptional({
    description: "Filter by niveau ID",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  niveauId?: number;

  @ApiPropertyOptional({
    description: "Filter by annee universitaire ID",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  anneeId?: number;

  @ApiPropertyOptional({
    description: "Filter by section ID",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sectionId?: number;

  @ApiPropertyOptional({
    description: "Filter by groupe ID",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  groupeId?: number;

  @ApiPropertyOptional({
    description: "Filter by element ID",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  elementId?: number;

  @ApiPropertyOptional({
    description: "Filter by formation type",
  })
  @IsOptional()
  @IsString()
  formationType?: string;
}
