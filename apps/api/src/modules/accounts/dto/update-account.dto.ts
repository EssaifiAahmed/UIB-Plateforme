import { Type } from "class-transformer";
import { IsEmail, IsEnum, IsInt, IsOptional, IsString, MinLength } from "class-validator";

export enum ManagedAccountStatus {
  ACTIF = "ACTIF",
  INACTIF = "INACTIF",
  SUSPENDU = "SUSPENDU",
}

export class UpdateAccountDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;

  @IsOptional()
  @IsString()
  nom?: string;

  @IsOptional()
  @IsString()
  prenom?: string;

  @IsOptional()
  @IsString()
  telephone?: string;

  @IsOptional()
  @IsEnum(ManagedAccountStatus)
  status?: ManagedAccountStatus;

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
}
