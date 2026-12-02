import { Module } from "@nestjs/common";
import { DemandesCongesService } from "./demandes-conges.service";
import { DemandesCongesController } from "./demandes-conges.controller";

@Module({
  controllers: [DemandesCongesController],
  providers: [DemandesCongesService],
  exports: [DemandesCongesService],
})
export class DemandesCongesModule {}
