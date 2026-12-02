import { PartialType } from "@nestjs/swagger";
import { CreateSessionExamenDto } from "./create-session-examen.dto";

export class UpdateSessionExamenDto extends PartialType(CreateSessionExamenDto) {}
