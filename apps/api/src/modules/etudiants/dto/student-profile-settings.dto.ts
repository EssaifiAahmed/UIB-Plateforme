import { IsBoolean, IsDateString, IsEmail, IsOptional, IsString, MaxLength } from "class-validator";

export class UpdateStudentProfileSettingDto {
  @IsBoolean()
  enabled: boolean;
}

export class UpdateOwnStudentProfileDto {
  @IsOptional()
  @IsEmail()
  email_personnel?: string;

  @IsOptional()
  @IsDateString()
  date_naissance?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  nationalite?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  sexe?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telephone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  adresse?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  photo_url?: string;
}
