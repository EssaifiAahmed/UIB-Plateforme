import { PartialType } from "@nestjs/swagger";
import { CreateDossierFinancierDto } from "./create-dossier-financier.dto";

export class UpdateDossierFinancierDto extends PartialType(CreateDossierFinancierDto) {}
