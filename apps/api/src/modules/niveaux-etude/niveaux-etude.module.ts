import { Module } from "@nestjs/common";
import { NiveauxEtudeService } from "./niveaux-etude.service";
import { NiveauxEtudeController } from "./niveaux-etude.controller";

@Module({
  controllers: [NiveauxEtudeController],
  providers: [NiveauxEtudeService],
  exports: [NiveauxEtudeService],
})
export class NiveauxEtudeModule {}
