import { Module } from "@nestjs/common";
import { FilieresService } from "./filieres.service";
import { FilieresController } from "./filieres.controller";
import { PublicFormationsController } from "./public-formations.controller";

@Module({
  controllers: [FilieresController, PublicFormationsController],
  providers: [FilieresService],
  exports: [FilieresService],
})
export class FilieresModule {}
