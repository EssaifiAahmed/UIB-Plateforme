import { ArrayMaxSize, IsNotEmpty, IsOptional, IsString, IsBoolean, IsArray, ValidateNested, IsInt, IsNumber, Min } from "class-validator";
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

  @ApiPropertyOptional({ example: "AL123456", description: "Candidat étranger résidant au Maroc : N° du titre de séjour (facultatif, le passeport reste obligatoire)" })
  @IsString()
  @IsOptional()
  titre_sejour?: string;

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

  @ApiPropertyOptional({ example: "Célibataire", enum: ["Célibataire", "Marié(e)", "Divorcé(e)", "Veuf(ve)"] })
  @IsString()
  @IsOptional()
  situation_familiale?: string;

  @ApiPropertyOptional({ example: false, description: "Vrai si les parents sont séparés / divorcés" })
  @IsBoolean()
  @IsOptional()
  parents_separes?: boolean;

  @ApiPropertyOptional({ example: true, description: "Faux si le père est décédé" })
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

  @ApiPropertyOptional({ example: "Ingénieur" })
  @IsString()
  @IsOptional()
  profession_pere?: string;

  @ApiPropertyOptional({ example: 120000, description: "Revenu brut annuel du père (0 si néant)" })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  revenu_brut_pere?: number;

  @ApiPropertyOptional({ example: true, description: "Faux si la mère est décédée" })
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

  @ApiPropertyOptional({ example: "Enseignante" })
  @IsString()
  @IsOptional()
  profession_mere?: string;

  @ApiPropertyOptional({ example: 0, description: "Revenu brut annuel de la mère (0 si néant)" })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  revenu_brut_mere?: number;

  @ApiPropertyOptional({ example: "Rue 123, Casablanca" })
  @IsString()
  @IsOptional()
  adresse?: string;

  @ApiPropertyOptional({ example: "M" })
  @IsString()
  @IsOptional()
  sexe?: string;

  @ApiPropertyOptional({ example: "Marocaine" })
  @IsString()
  @IsOptional()
  nationalite?: string;

  // Informations exigées par le Ministère (contrôlées avec les nomenclatures officielles)
  @ApiPropertyOptional({ example: "رزوق" })
  @IsString()
  @IsOptional()
  nom_ar?: string;

  @ApiPropertyOptional({ example: "سلمى" })
  @IsString()
  @IsOptional()
  prenom_ar?: string;

  @ApiPropertyOptional({ example: 2024, description: "Candidat Bac+2/Bac+3 : année d'obtention du diplôme d'accès" })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  annee_diplome_acces?: number;

  @ApiPropertyOptional({ example: "EST Casablanca", description: "Candidat Bac+2/Bac+3 : établissement d'obtention" })
  @IsString()
  @IsOptional()
  etablissement_diplome_acces?: string;

  @ApiPropertyOptional({ example: "b", description: "Candidat Bac+2/Bac+3 : mention du bac" })
  @IsString()
  @IsOptional()
  bac_mention?: string;

  @ApiPropertyOptional({ example: "Préfecture: Rabat", description: "Candidat Bac+2/Bac+3 : province d'obtention du bac" })
  @IsString()
  @IsOptional()
  bac_province?: string;

  @ApiPropertyOptional({ example: "Maroc", description: "Pays d'origine (liste officielle)" })
  @IsString()
  @IsOptional()
  pays_origine?: string;

  @ApiPropertyOptional({ example: "Baccalauréat", description: "Diplôme d'accès (liste officielle)" })
  @IsString()
  @IsOptional()
  diplome_acces?: string;

  @ApiPropertyOptional({ example: "3F33000001", description: "Code officiel de la série du bac" })
  @IsString()
  @IsOptional()
  bac_serie?: string;

  @ApiPropertyOptional({ example: 2025 })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  bac_annee?: number;

  @ApiPropertyOptional({ example: "b", description: "Mention du diplôme d'accès : p, ab, b, tb, e, ns" })
  @IsString()
  @IsOptional()
  mention_diplome_acces?: string;

  @ApiPropertyOptional({ example: "Préfecture: Rabat", description: "Province d'obtention (liste officielle)" })
  @IsString()
  @IsOptional()
  lieu_obtention_diplome?: string;

  @ApiPropertyOptional({ example: "N", description: "Handicap : N, A, M, V, AM, AV, MV, T, XX" })
  @IsString()
  @IsOptional()
  handicap?: string;

  @ApiPropertyOptional({ example: false, description: "Le candidat est fonctionnaire" })
  @IsBoolean()
  @IsOptional()
  est_fonctionnaire?: boolean;

  // Cursus Académique
  @ApiProperty({ example: "bac" })
  @IsString()
  @IsNotEmpty()
  diplomaType: string;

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

  // Demande de bourse : statut, RSU, informations et pièces
  @ApiPropertyOptional({ example: "DEMANDE", description: "DEJA_ATTRIBUEE | DEMANDE | NON" })
  @IsString()
  @IsOptional()
  bourse_statut?: string;

  @ApiPropertyOptional({ example: "123456789", description: "Identifiant ou score RSU saisi par le candidat" })
  @IsString()
  @IsOptional()
  bourse_rsu?: string;

  @ApiPropertyOptional({ example: "SOCIALE", description: "EXCELLENCE | SOCIALE | AUTRE" })
  @IsString()
  @IsOptional()
  bourse_type?: string;

  @ApiPropertyOptional({ description: "Établissement / organisme qui accorde la bourse" })
  @IsString()
  @IsOptional()
  bourse_etablissement?: string;

  @ApiPropertyOptional({ example: "Préfecture: Rabat" })
  @IsString()
  @IsOptional()
  bourse_province?: string;

  @ApiPropertyOptional({ example: "Rabat-Salé-Kénitra" })
  @IsString()
  @IsOptional()
  bourse_region?: string;

  @ApiPropertyOptional({ description: "Attestation de travail et de salaire (ou de non-travail) des parents" })
  @IsString()
  @IsOptional()
  bourse_attestation_travail_url?: string;

  @ApiPropertyOptional({ description: "Relevé bancaire des 3 derniers mois des parents" })
  @IsString()
  @IsOptional()
  bourse_releve_bancaire_url?: string;

  @ApiPropertyOptional({ description: "Attestation de revenu (Trésorerie Générale / DGI)" })
  @IsString()
  @IsOptional()
  bourse_attestation_revenu_url?: string;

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
