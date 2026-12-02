import { Module } from "@nestjs/common";
import { CalendriersAcademiquesService } from "./calendriers-academiques.service";
import { CalendriersAcademiquesController } from "./calendriers-academiques.controller";

@Module({
  controllers: [CalendriersAcademiquesController],
  providers: [CalendriersAcademiquesService],
  exports: [CalendriersAcademiquesService],
})
export class CalendriersAcademiquesModule {}
