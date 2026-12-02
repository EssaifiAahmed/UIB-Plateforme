import { PartialType } from "@nestjs/swagger";
import { CreateResultatDto } from "./create-resultat.dto";

export class UpdateResultatDto extends PartialType(CreateResultatDto) {}
