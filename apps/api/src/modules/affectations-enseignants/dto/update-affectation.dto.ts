import { PartialType } from "@nestjs/swagger";
import { CreateAffectationEnseignantDto } from "./create-affectation.dto";

export class UpdateAffectationEnseignantDto extends PartialType(CreateAffectationEnseignantDto) {}
