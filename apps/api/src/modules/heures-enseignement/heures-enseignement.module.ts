import { Module } from "@nestjs/common";
import { HeuresEnseignementService } from "./heures-enseignement.service";
import { HeuresEnseignementController } from "./heures-enseignement.controller";

@Module({
  controllers: [HeuresEnseignementController],
  providers: [HeuresEnseignementService],
  exports: [HeuresEnseignementService],
})
export class HeuresEnseignementModule {}
