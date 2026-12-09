import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, Matches, MaxLength, Min, ValidateIf,
} from "class-validator";
import { HANDICAPS, MENTIONS } from "../ministere.rules";

const vide = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() || null : value);

export class MinistereQueryDto {
  @ApiPropertyOptional({ description: "Année universitaire (défaut : année active)" })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  anneeId?: number;

  @ApiPropertyOptional({ description: "Filtre école (super admin uniquement)" })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  ecoleId?: number;

  @ApiPropertyOptional({ description: "Filtre campus (super admin uniquement)" })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  campusId?: number;
}

export class ImportQueryDto extends MinistereQueryDto {
  @ApiPropertyOptional({ description: "true = contrôle seul, rien n'est écrit", default: true })
  @IsOptional() @Transform(({ value }) => value !== "false" && value !== false)
  @IsBoolean()
  dryRun?: boolean = true;
}

export class SetCodeFiliereDto {
  @ApiPropertyOptional({ description: "Code filière accrédité, null pour détacher", example: "303358P" })
  @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(30)
  code_ministere!: string | null;
}

/** Champs Ministère modifiables par la scolarité. Absent = inchangé, "" = effacé. */
export class UpdateDossierMinistereDto {
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(100) nom_ar?: string | null;
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(100) prenom_ar?: string | null;
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(20) cin?: string | null;
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(30) passeport?: string | null;
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(20) code_massar?: string | null;
  @IsOptional() @IsIn(["M", "F"]) sexe?: "M" | "F";
  @IsOptional() @IsDateString() date_naissance?: string;

  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() pays_origine?: string | null;
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() diplome_acces?: string | null;
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(150) specialite_diplome_acces?: string | null;
  @IsOptional() @IsIn(Object.keys(MENTIONS)) mention_diplome_acces?: string;
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() lieu_obtention_diplome?: string | null;
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @Matches(/^\d{4}\/\d{4}$/, { message: "Format AAAA/AAAA+1" }) premiere_annee_inscription?: string | null;
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() bac_serie?: string | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1950) bac_annee?: number;
  @IsOptional() @IsIn(Object.keys(HANDICAPS)) handicap?: string;
  @IsOptional() @IsBoolean() est_resident?: boolean;
  @IsOptional() @IsBoolean() est_fonctionnaire?: boolean;
  @IsOptional() @IsBoolean() est_en_mobilite?: boolean;
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(150) annexe_affectation?: string | null;
  @IsOptional() @Transform(vide) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(500) documents_fournis?: string | null;
}
