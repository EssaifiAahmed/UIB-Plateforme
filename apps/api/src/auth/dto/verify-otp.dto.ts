import { IsEmail, IsNotEmpty, IsString, Length } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class VerifyOtpDto {
  @ApiProperty({ example: "jean.dupont@example.com" })
  @IsEmail({}, { message: "L'adresse email doit être valide" })
  @IsNotEmpty({ message: "L'adresse email est requise" })
  email: string;

  @ApiProperty({ example: "123456" })
  @IsString()
  @Length(6, 6, { message: "Le code OTP doit contenir 6 chiffres" })
  otp: string;
}
