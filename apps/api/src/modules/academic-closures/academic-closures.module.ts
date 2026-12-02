import { Module } from "@nestjs/common";
import { AcademicClosuresController } from "./academic-closures.controller";
import { DeliberationsModule } from "../deliberations/deliberations.module";

@Module({
  imports: [DeliberationsModule],
  controllers: [AcademicClosuresController],
})
export class AcademicClosuresModule {}
