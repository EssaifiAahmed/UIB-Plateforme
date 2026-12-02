import { IsInt, IsNotEmpty, IsOptional, IsEnum, IsString, IsBoolean } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

enum CanalNotif {
  EMAIL = "EMAIL",
  SMS = "SMS",
  PLATEFORME = "PLATEFORME",
}

export class CreateNotificationDto {
  @ApiPropertyOptional({ description: "ID de la personne destinataire", example: 1 })
  @IsOptional()
  @IsInt()
  destinataire_id?: number;

  @ApiProperty({
    description: "Canal de la notification",
    enum: CanalNotif,
  })
  @IsEnum(CanalNotif)
  @IsNotEmpty()
  canal: CanalNotif;

  @ApiProperty({ description: "Sujet de la notification", example: "Rappel de paiement" })
  @IsString()
  @IsNotEmpty()
  sujet: string;

  @ApiProperty({ description: "Contenu de la notification", example: "Votre dossier est en retard..." })
  @IsString()
  @IsNotEmpty()
  contenu: string;

  @ApiPropertyOptional({ description: "La notification a-t-elle été lue ?", default: false })
  @IsOptional()
  @IsBoolean()
  est_lue?: boolean;

  @ApiPropertyOptional({ description: "Type de cible de diffusion", example: "FILIERE" })
  @IsOptional()
  @IsString()
  cible?: string;

  @ApiPropertyOptional({ description: "ID de la filière cible", example: 1 })
  @IsOptional()
  @IsInt()
  filiere_id?: number;

  @ApiPropertyOptional({ description: "ID du groupe cible", example: 1 })
  @IsOptional()
  @IsInt()
  groupe_id?: number;

  @ApiPropertyOptional({ description: "ID de l'étudiant ciblé", example: 1 })
  @IsOptional()
  @IsInt()
  etudiant_id?: number;

  @ApiPropertyOptional({ description: "ID de l'école ciblée (par défaut celle de l'agent)", example: 4 })
  @IsOptional()
  @IsInt()
  ecole_id?: number;

  @ApiPropertyOptional({ description: "ID du campus ciblé", example: 2 })
  @IsOptional()
  @IsInt()
  campus_id?: number;
}
