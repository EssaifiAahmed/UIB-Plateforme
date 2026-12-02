import { PartialType } from "@nestjs/swagger";
import { CreateDemandeCongeDto } from "./create-demande-conge.dto";

export class UpdateDemandeCongeDto extends PartialType(CreateDemandeCongeDto) {}
