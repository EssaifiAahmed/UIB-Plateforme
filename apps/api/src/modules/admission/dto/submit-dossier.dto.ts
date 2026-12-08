import { ArrayMaxSize, IsNotEmpty, IsOptional, IsString, IsBoolean, IsArray, ValidateNested, IsInt, Min } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

class ProgramChoiceDto {
  @ApiPropertyOptional({ example: "LICENCE" })
  @IsString()
  @IsOptional()
  programType?: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  campusId: number;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  schoolId: number;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  formationId: number;
}

export class SubmitDossierDto {
  // Informations Personnelles (qui mettent à jour Personne)
  @ApiPropertyOptional({ example: "ALAMI" })
  @IsString()
  @IsOptional()
  nom?: string;

  @ApiPropertyOptional({ example: "Salma" })
  @IsString()
  @IsOptional()
  prenom?: string;

  @ApiPropertyOptional({ example: "العلمي" })
  @IsString()
  @IsOptional()
  nom_arabe?: string;

  @ApiPropertyOptional({ example: "سلمى" })
  @IsString()
  @IsOptional()
  prenom_arabe?: string;

  @ApiPropertyOptional({ example: "AB123456" })
  @IsString()
  @IsOptional()
  cin?: string;

  @ApiPropertyOptional({ example: "CNI" })
  @IsString()
  @IsOptional()
  documentType?: string;

  @ApiPropertyOptional({ example: "AB1234567" })
  @IsString()
  @IsOptional()
  passeport?: string;

  @ApiPropertyOptional({ example: "K123456789" })
  @IsString()
  @IsOptional()
  cne?: string;

  @ApiPropertyOptional({ example: "/uploads/photo.jpg" })
  @IsString()
  @IsOptional()
  photo_url?: string;

  @ApiPropertyOptional({ example: "0612345678" })
  @IsString()
  @IsOptional()
  telephone?: string;

  @ApiPropertyOptional({ example: "2000-01-01" })
  @IsString()
  @IsOptional()
  date_naissance?: string;

  @ApiPropertyOptional({ example: "Casablanca" })
  @IsString()
  @IsOptional()
  lieu_naissance?: string;

  @ApiPropertyOptional({ example: "Rue 123, Casablanca" })
  @IsString()
  @IsOptional()
  adresse?: string;

  @ApiPropertyOptional({ example: "F" })
  @IsString()
  @IsOptional()
  sexe?: string;

  @ApiPropertyOptional({ example: "Maroc" })
  @IsString()
  @IsOptional()
  nationalite?: string;

  @ApiPropertyOptional({ example: "N" })
  @IsString()
  @IsOptional()
  handicap?: string;

  @ApiPropertyOptional({ example: "N" })
  @IsString()
  @IsOptional()
  fonctionnaire?: string;

  @ApiPropertyOptional({ example: "Célibataire" })
  @IsString()
  @IsOptional()
  situation_familiale?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  pere_vivant?: boolean;

  @ApiPropertyOptional({ example: "Ahmed El Amrani" })
  @IsString()
  @IsOptional()
  nom_pere?: string;

  @ApiPropertyOptional({ example: "AB123456" })
  @IsString()
  @IsOptional()
  cin_pere?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  mere_vivante?: boolean;

  @ApiPropertyOptional({ example: "Fatima Benali" })
  @IsString()
  @IsOptional()
  nom_mere?: string;

  @ApiPropertyOptional({ example: "CD654321" })
  @IsString()
  @IsOptional()
  cin_mere?: string;

  // Cursus Académique
  @ApiProperty({ example: "bac" })
  @IsString()
  @IsNotEmpty()
  diplomaType: string;

  @ApiPropertyOptional({ example: "Baccalauréat" })
  @IsString()
  @IsOptional()
  diplome_acces?: string;

  @ApiPropertyOptional({ example: "3A33122010" })
  @IsString()
  @IsOptional()
  bac_serie?: string;

  @ApiPropertyOptional({ example: "2025/2026" })
  @IsString()
  @IsOptional()
  bac_annee?: string;

  @ApiPropertyOptional({ example: "tb" })
  @IsString()
  @IsOptional()
  bac_mention?: string;

  @ApiPropertyOptional({ example: "Préfecture: Mohammedia" })
  @IsString()
  @IsOptional()
  bac_province?: string;

  @ApiPropertyOptional({ example: "tb" })
  @IsString()
  @IsOptional()
  mention_acces?: string;

  @ApiPropertyOptional({ example: "Préfecture: Mohammedia" })
  @IsString()
  @IsOptional()
  lieu_obtention_diplome?: string;

  @ApiPropertyOptional({ example: "2025/2026" })
  @IsString()
  @IsOptional()
  annee_dernier_diplome?: string;

  @ApiPropertyOptional({ example: "EST Casablanca" })
  @IsString()
  @IsOptional()
  ecole_dernier_diplome?: string;

  @ApiPropertyOptional({ example: "Sciences Physiques" })
  @IsString()
  @IsOptional()
  bacType?: string;

  @ApiPropertyOptional({ example: "High School Diploma" })
  @IsString()
  @IsOptional()
  bacTypeOther?: string;

  @ApiPropertyOptional({ example: "DUT" })
  @IsString()
  @IsOptional()
  bac2DiplomaType?: string;

  @ApiPropertyOptional({ example: "Génie informatique" })
  @IsString()
  @IsOptional()
  bac2Field?: string;

  @ApiPropertyOptional({ example: "Licence" })
  @IsString()
  @IsOptional()
  bac3DiplomaType?: string;

  @ApiPropertyOptional({ example: "Biologie" })
  @IsString()
  @IsOptional()
  bac3Field?: string;

  @ApiPropertyOptional({ example: 14.5 })
  @IsOptional()
  noteRegionale?: number;

  @ApiPropertyOptional({ example: 16.0 })
  @IsOptional()
  noteNationale?: number;

  @ApiPropertyOptional({ example: 15.62 })
  @IsOptional()
  noteBacTotal?: number;

  @ApiPropertyOptional({ example: 13.5 })
  @IsOptional()
  notesS1?: number;

  @ApiPropertyOptional({ example: 14.2 })
  @IsOptional()
  notesS2?: number;

  @ApiPropertyOptional({ example: 12.8 })
  @IsOptional()
  notesS3?: number;

  @ApiPropertyOptional({ example: 15.0 })
  @IsOptional()
  notesS4?: number;

  @ApiPropertyOptional({ example: 14.0 })
  @IsOptional()
  notesS5?: number;

  @ApiPropertyOptional({ example: 13.9 })
  @IsOptional()
  notesS6?: number;

  // Bourse
  @ApiProperty({ example: false })
  @IsBoolean()
  demande_bourse: boolean;

  @ApiPropertyOptional({ description: "URL du document RSU téléversé pour la demande de bourse" })
  @IsString()
  @IsOptional()
  fich_rsu?: string;

  // URLs des documents uploadés
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  cin_url?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  bac_url?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  releve_notes_url?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  justificatif_bourse_url?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  diplome_bac_url?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  releve_notes_bac_url?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  diplome_bac2_url?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  releve_notes_bac2_url?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  diplome_bac3_url?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  releve_notes_bac3_url?: string;

  // Choix des parcours (Vœux)
  @ApiProperty({ type: [ProgramChoiceDto] })
  @IsArray()
  @ArrayMaxSize(5, { message: "Maximum 5 choix de formation" })
  @ValidateNested({ each: true })
  @Type(() => ProgramChoiceDto)
  programChoices: ProgramChoiceDto[];
}
