import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsInt, IsOptional, IsString } from "class-validator";
import { Type } from "class-transformer";
import { CahierSemestreDto } from "./create-cahier-texte.dto";

export class CahierTexteQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  ecoleId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  anneeId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  filiereId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  profId?: number;

  @ApiPropertyOptional({ enum: CahierSemestreDto })
  @IsOptional()
  @IsEnum(CahierSemestreDto)
  semestre?: CahierSemestreDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
}
