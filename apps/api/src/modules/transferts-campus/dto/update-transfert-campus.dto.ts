import { PartialType } from "@nestjs/swagger";
import { CreateTransfertCampusDto } from "./create-transfert-campus.dto";

export class UpdateTransfertCampusDto extends PartialType(CreateTransfertCampusDto) {}
