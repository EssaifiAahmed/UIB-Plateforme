import { Module } from "@nestjs/common";
import { SeancesService } from "./seances.service";
import { SeancesController } from "./seances.controller";

@Module({
  controllers: [SeancesController],
  providers: [SeancesService],
  exports: [SeancesService],
})
export class SeancesModule {}
