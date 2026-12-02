import { PartialType } from "@nestjs/swagger";
import { CreateDeliberationDto } from "./create-deliberation.dto";

export class UpdateDeliberationDto extends PartialType(CreateDeliberationDto) {}
