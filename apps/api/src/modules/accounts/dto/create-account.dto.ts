import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";
import { Type } from "class-transformer";

export enum ManagedAccountRole {
  SUPER_ADMIN = "SUPER_ADMIN",
  PRESIDENT = "PRESIDENT",
  AGENT_FINANCE = "AGENT_FINANCE",
  AGENT_SCOLARITE = "AGENT_SCOLARITE",
  PROFESSEUR = "PROFESSEUR",
  ETUDIANT = "ETUDIANT",
}

export class CreateAccountDto {
  @IsEnum(ManagedAccountRole)
  role: ManagedAccountRole;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsNotEmpty()
  nom: string;

  @IsString()
  @IsNotEmpty()
  prenom: string;

  @IsOptional()
  @IsString()
  cin?: string;

  @IsOptional()
  @IsString()
  telephone?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  universite_id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  campus_id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  ecole_id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  service_id?: number;

  @IsOptional()
  @IsString()
  code_apogee?: string;

  @IsOptional()
  @IsString()
  code_massar?: string;
}
