import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  IsInt,
  MinLength,
  IsBoolean,
  IsNumber,
  Min,
  Max,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateEtudiantDto {
  // ── Account fields ──────────────────────────────────────
  @ApiProperty({
    description: "Adresse email (sera utilisée pour la connexion)",
    example: "etudiant@uib.ac.ma",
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
  @ApiProperty({ description: "Nom de famille", example: "Bennani" })
  @IsString()
  @IsNotEmpty()
  nom: string;

  @ApiProperty({ description: "Prénom", example: "Yassine" })
  @IsString()
  @IsNotEmpty()
  prenom: string;

  @ApiPropertyOptional({
    description: "Carte d'identité nationale",
    example: "BK123456",
  })
  @IsOptional()
  @IsString()
  cin?: string;

  @ApiPropertyOptional({
    description: "Numéro de passeport si le document d'identification est un passeport",
    example: "P1234567",
  })
  @IsOptional()
  @IsString()
  passeport?: string;

  @ApiPropertyOptional({
    description: "Type de document d'identification",
    example: "CNI",
  })
  @IsOptional()
  @IsString()
  document_type?: string;

  @ApiPropertyOptional({
    description: "Date de naissance (format ISO)",
    example: "2002-05-15",
  })
  @IsOptional()
  @IsString()
  date_naissance?: string;

  @ApiPropertyOptional({
    description: "Nationalité de l'étudiant",
    example: "Marocaine",
  })
  @IsOptional()
  @IsString()
  nationalite?: string;

  // ── Student fields (Etudiant) ───────────────────────────
  @ApiProperty({ description: "ID du campus d'affectation", example: 1 })
  @IsInt()
  campus_id: number;

  @ApiProperty({
    description: "Code Apogée (unique)",
    example: "APG-2026-0001",
  })
  @IsString()
  @IsNotEmpty()
  code_apogee: string;

  @ApiPropertyOptional({
    description: "Code Massar (unique, optionnel)",
    example: "M123456789",
  })
  @IsOptional()
  @IsString()
  code_massar?: string;

  @ApiPropertyOptional({
    description: "ID de la filière pour l'inscription",
    example: 1,
  })
  @IsOptional()
  @IsInt()
  filiere_id?: number;

  @ApiPropertyOptional({
    description: "ID du niveau d'étude pour l'inscription",
    example: 1,
  })
  @IsOptional()
  @IsInt()
  niveau_id?: number;

  @ApiPropertyOptional({
    description: "Numéro de téléphone de l'étudiant",
    example: "+212600000000",
  })
  @IsOptional()
  @IsString()
  telephone?: string;

  @ApiPropertyOptional({
    description: "Adresse physique de l'étudiant",
    example: "Casablanca, Maroc",
  })
  @IsOptional()
  @IsString()
  adresse?: string;

  @ApiPropertyOptional({
    description: "Sexe de l'étudiant (M ou F)",
    example: "M",
  })
  @IsOptional()
  @IsString()
  sexe?: string;

  @ApiPropertyOptional({
    description: "Type de filière choisi pour filtrer l'inscription",
    example: "LICENCE",
  })
  @IsOptional()
  @IsString()
  filiere_type?: string;

  @ApiPropertyOptional({
    description: "Dernier diplôme obtenu",
    example: "bac",
  })
  @IsOptional()
  @IsString()
  dernier_diplome?: string;

  @ApiPropertyOptional({
    description: "Type du diplome Bac+2",
    example: "DUT",
  })
  @IsOptional()
  @IsString()
  bac2_diploma_type?: string;

  @ApiPropertyOptional({
    description: "Filiere du diplome Bac+2",
    example: "Genie informatique",
  })
  @IsOptional()
  @IsString()
  bac2_field?: string;

  @ApiPropertyOptional({
    description: "Type du diplome Bac+3",
    example: "Licence",
  })
  @IsOptional()
  @IsString()
  bac3_diploma_type?: string;

  @ApiPropertyOptional({
    description: "Filiere du diplome Bac+3",
    example: "Biologie",
  })
  @IsOptional()
  @IsString()
  bac3_field?: string;

  @ApiPropertyOptional({ description: "Note semestre 1", example: 13.5 })
  @IsOptional()
  notes_s1?: number;

  @ApiPropertyOptional({ description: "Note semestre 2", example: 14 })
  @IsOptional()
  notes_s2?: number;

  @ApiPropertyOptional({ description: "Note semestre 3", example: 12.75 })
  @IsOptional()
  notes_s3?: number;

  @ApiPropertyOptional({ description: "Note semestre 4", example: 15 })
  @IsOptional()
  notes_s4?: number;

  @ApiPropertyOptional({ description: "Note semestre 5", example: 13 })
  @IsOptional()
  notes_s5?: number;

  @ApiPropertyOptional({ description: "Note semestre 6", example: 14.25 })
  @IsOptional()
  notes_s6?: number;

  @ApiPropertyOptional({
    description: "Série ou type du baccalauréat",
    example: "Sciences Physiques",
  })
  @IsOptional()
  @IsString()
  bac_serie?: string;

  @ApiPropertyOptional({
    description: "Année d'obtention du baccalauréat",
    example: 2026,
  })
  @IsOptional()
  @IsInt()
  bac_annee?: number;

  @ApiPropertyOptional({
    description: "Mention du baccalauréat",
    example: "Bien",
  })
  @IsOptional()
  @IsString()
  bac_mention?: string;

  @ApiPropertyOptional({
    description: "Note totale du baccalauréat",
    example: 15.25,
  })
  @IsOptional()
  bac_note?: number;

  @ApiPropertyOptional({
    description: "Indique si une bourse est attribuée pendant l'inscription manuelle",
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  demande_bourse?: boolean;

  @ApiPropertyOptional({
    description: "Décision de bourse synchronisée avec la finance",
    example: "ATTRIBUEE",
  })
  @IsOptional()
  @IsString()
  decision_bourse?: string;

  @ApiPropertyOptional({
    description: "Taux de bourse attribué en pourcentage",
    example: 50,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  taux_bourse?: number;
}
