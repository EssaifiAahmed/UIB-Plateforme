import { IsInt, IsNotEmpty, IsOptional, IsString, IsBoolean } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateMessageDto {
  @ApiProperty({ description: "ID de l'expéditeur", example: 1 })
  @IsInt()
  @IsNotEmpty()
  expediteur_id: number;

  @ApiProperty({ description: "ID du destinataire", example: 2 })
  @IsInt()
  @IsNotEmpty()
  destinataire_id: number;

  @ApiPropertyOptional({ description: "Sujet du message", example: "Question sur le cours" })
  @IsOptional()
  @IsString()
  sujet?: string;

  @ApiProperty({ description: "Contenu du message", example: "Bonjour, j'aimerais savoir..." })
  @IsString()
  @IsNotEmpty()
  contenu: string;

  @ApiPropertyOptional({ description: "URL d'une pièce jointe éventuelle" })
  @IsOptional()
  @IsString()
  piece_jointe_url?: string;

  @ApiPropertyOptional({ description: "Le message a-t-il été lu ?", default: false })
  @IsOptional()
  @IsBoolean()
  est_lu?: boolean;
}
