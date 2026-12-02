import { PartialType } from "@nestjs/swagger";
import { CreateHeuresEnseignementDto } from "./create-heures-enseignement.dto";

export class UpdateHeuresEnseignementDto extends PartialType(CreateHeuresEnseignementDto) {}
