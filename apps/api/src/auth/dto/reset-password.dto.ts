import { IsEmail, IsNotEmpty, IsString, Length, MinLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ResetPasswordDto {
  @ApiProperty({ example: "jean.dupont@example.com" })
  @IsEmail({}, { message: "L'adresse email doit etre valide" })
  @IsNotEmpty({ message: "L'adresse email est requise" })
  email: string;

  @ApiProperty({ example: "123456" })
  @IsString()
  @Length(6, 6, { message: "Le code OTP doit contenir 6 chiffres" })
  otp: string;

  @ApiProperty({ example: "Password123!" })
  @IsString()
  @IsNotEmpty({ message: "Le nouveau mot de passe est requis" })
  @MinLength(6, { message: "Le mot de passe doit contenir au moins 6 caracteres" })
  password: string;
}
