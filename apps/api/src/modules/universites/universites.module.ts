import { Module } from "@nestjs/common";
import { UniversitesService } from "./universites.service";
import { UniversitesController } from "./universites.controller";

@Module({
  controllers: [UniversitesController],
  providers: [UniversitesService],
  exports: [UniversitesService],
})
export class UniversitesModule {}
