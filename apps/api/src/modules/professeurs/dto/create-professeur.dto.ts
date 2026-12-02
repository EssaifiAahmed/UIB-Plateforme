import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  IsEnum,
  IsInt,
  MinLength,
  Min,
  IsArray,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum StatutProf {
  PERMANENT = "PERMANENT",
  VACATAIRE = "VACATAIRE",
}

enum TypeContrat {
  CDI = "CDI",
  CDD_2_ANS = "CDD_2_ANS",
  CDD_4_ANS = "CDD_4_ANS",
}

export class CreateProfesseurDto {
  // ── Account fields ──────────────────────────────────────
  @ApiProperty({
    description: "Adresse email (sera utilisée pour la connexion)",
    example: "prof.alami@uib.ac.ma",
  })
  @IsEmail({}, { message: "L'adresse email doit être valide" })
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: "Mot de passe (min. 6 caractères)",
    example: "Password123!",
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6, { message: "Le mot de passe doit contenir au moins 6 caractères" })
  password: string;

  // ── Identity fields (Personne) ──────────────────────────
  @ApiProperty({ description: "Nom de famille", example: "Alami" })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiProperty({ description: "Prénom", example: "Mohammed" })
  @IsString()
  @IsNotEmpty()
  prenom: string;

  @ApiPropertyOptional({
    description: "Carte d'identité nationale",
    example: "AB123456",
  })
  @IsOptional()
  @IsString()
  cin?: string;

  @ApiPropertyOptional({
    description: "Numéro de téléphone",
    example: "+212612345678",
  })
  @IsOptional()
  @IsString()
  telephone?: string;

  // ── Professor fields ────────────────────────────────────
  @ApiProperty({
    description: "Statut du professeur",
    enum: StatutProf,
    example: StatutProf.PERMANENT,
  })
  @IsEnum(StatutProf)
  statut: StatutProf;

  @ApiPropertyOptional({
    description: "Type de contrat",
    enum: TypeContrat,
    default: TypeContrat.CDI,
  })
  @IsOptional()
  @IsEnum(TypeContrat)
  type_contrat?: TypeContrat;

  @ApiPropertyOptional({
    description: "Charge horaire minimale annuelle",
    example: 192,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  charge_horaire_min?: number;

  @ApiPropertyOptional({
    description: "Date de recrutement (format ISO)",
    example: "2024-09-01",
  })
  @IsOptional()
  @IsString()
  date_recrutement?: string;

  @ApiProperty({
    description: "ID de l'école associée",
    example: 1,
  })
  @IsInt()
  @IsNotEmpty()
  ecole_id: number;

  @ApiPropertyOptional({
    description: "ID du campus associé",
    example: 1,
  })
  @IsOptional()
  @IsInt()
  campus_id?: number;

  @ApiPropertyOptional({
    description: "IDs des filières où le professeur intervient",
    example: [1, 2],
    type: [Number],
  })
  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  filiere_ids?: number[];
}
