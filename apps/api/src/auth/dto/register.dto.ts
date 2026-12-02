import { IsEmail, IsNotEmpty, IsString, MinLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class RegisterDto {
  @ApiProperty({
    example: "Dupont",
    description: "The last name of the candidate",
  })
  @IsString()
  @IsNotEmpty({ message: "Le nom est requis" })
  nom: string;

  @ApiProperty({
    example: "Jean",
    description: "The first name of the candidate",
  })
  @IsString()
  @IsNotEmpty({ message: "Le prénom est requis" })
  prenom: string;

  @ApiProperty({
    example: "jean.dupont@example.com",
    description: "The email address of the candidate",
  })
  @IsEmail({}, { message: "L'adresse email doit être valide" })
  @IsNotEmpty({ message: "L'adresse email est requise" })
  email: string;

  @ApiProperty({
    example: "+212612345678",
    description: "The candidate phone number",
  })
  @IsString()
  @IsNotEmpty({ message: "Le numéro de téléphone est requis" })
  @MinLength(8, { message: "Le numéro de téléphone doit contenir au moins 8 caractères" })
  telephone: string;

  @ApiProperty({
    example: "Password123!",
    description: "The password for the account",
  })
  @IsString()
  @IsNotEmpty({ message: "Le mot de passe est requis" })
  @MinLength(6, { message: "Le mot de passe doit contenir au moins 6 caractères" })
  password: string;
}
