import { PartialType } from "@nestjs/swagger";
import { CreateCalendrierAcademiqueDto } from "./create-calendrier.dto";

export class UpdateCalendrierAcademiqueDto extends PartialType(CreateCalendrierAcademiqueDto) {}
