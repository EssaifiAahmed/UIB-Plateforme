import { PartialType, OmitType } from "@nestjs/swagger";
import { CreateProfesseurDto } from "./create-professeur.dto";

// Omit email and password — those are set once at creation and shouldn't be changed via this DTO
export class UpdateProfesseurDto extends PartialType(
  OmitType(CreateProfesseurDto, ["email", "password"] as const),
) {}
