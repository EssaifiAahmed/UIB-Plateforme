import { Module } from "@nestjs/common";
import { ProfesseursService } from "./professeurs.service";
import { ProfesseursController } from "./professeurs.controller";

@Module({
  controllers: [ProfesseursController],
  providers: [ProfesseursService],
  exports: [ProfesseursService],
})
export class ProfesseursModule {}
