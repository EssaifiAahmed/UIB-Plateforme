import { Module } from "@nestjs/common";
import { InscriptionsAnnuellesService } from "./inscriptions-annuelles.service";
import { InscriptionsAnnuellesController } from "./inscriptions-annuelles.controller";

@Module({
  controllers: [InscriptionsAnnuellesController],
  providers: [InscriptionsAnnuellesService],
  exports: [InscriptionsAnnuellesService],
})
export class InscriptionsAnnuellesModule {}
