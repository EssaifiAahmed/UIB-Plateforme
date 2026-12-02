import { Module } from "@nestjs/common";
import { AffectationsEnseignantsService } from "./affectations-enseignants.service";
import { AffectationsEnseignantsController } from "./affectations-enseignants.controller";

@Module({
  controllers: [AffectationsEnseignantsController],
  providers: [AffectationsEnseignantsService],
  exports: [AffectationsEnseignantsService],
})
export class AffectationsEnseignantsModule {}
