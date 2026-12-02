import { PartialType } from "@nestjs/swagger";
import { CreateLaboratoireDto } from "./create-laboratoire.dto";

export class UpdateLaboratoireDto extends PartialType(CreateLaboratoireDto) {}
