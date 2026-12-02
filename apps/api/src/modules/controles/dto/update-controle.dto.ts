import { PartialType } from "@nestjs/swagger";
import { CreateControleDto } from "./create-controle.dto";

export class UpdateControleDto extends PartialType(CreateControleDto) {}
