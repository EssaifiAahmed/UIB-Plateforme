import { Module } from "@nestjs/common";
import { PlanEtudesService } from "./plan-etudes.service";
import { PlanEtudesController } from "./plan-etudes.controller";

@Module({
  controllers: [PlanEtudesController],
  providers: [PlanEtudesService],
  exports: [PlanEtudesService],
})
export class PlanEtudesModule {}
