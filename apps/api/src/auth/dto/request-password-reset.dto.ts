import { IsEmail, IsNotEmpty } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class RequestPasswordResetDto {
  @ApiProperty({ example: "jean.dupont@example.com" })
  @IsEmail({}, { message: "L'adresse email doit etre valide" })
  @IsNotEmpty({ message: "L'adresse email est requise" })
  email: string;
}
