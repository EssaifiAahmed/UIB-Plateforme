import { PartialType } from "@nestjs/swagger";
import { CreateNiveauEtudeDto } from "./create-niveau-etude.dto";

export class UpdateNiveauEtudeDto extends PartialType(CreateNiveauEtudeDto) {}
