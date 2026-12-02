import { Module } from "@nestjs/common";
import { AnneesUniversitairesService } from "./annees-universitaires.service";
import { AnneesUniversitairesController } from "./annees-universitaires.controller";

@Module({
  controllers: [AnneesUniversitairesController],
  providers: [AnneesUniversitairesService],
  exports: [AnneesUniversitairesService],
})
export class AnneesUniversitairesModule {}
