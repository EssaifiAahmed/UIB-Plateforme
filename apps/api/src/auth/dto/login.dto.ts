import { IsEmail, IsNotEmpty, IsString } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class LoginDto {
  @ApiProperty({
    example: "test@example.com",
    description: "The email of the user",
  })
  @IsEmail({}, { message: "L'adresse email doit être valide" })
  @IsNotEmpty({ message: "L'adresse email est requise" })
  email: string;

  @ApiProperty({
    example: "Password123!",
    description: "The password of the user",
  })
  @IsString()
  @IsNotEmpty({ message: "Le mot de passe est requis" })
  password: string;
}
