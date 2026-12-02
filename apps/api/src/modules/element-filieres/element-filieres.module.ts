import { Module } from "@nestjs/common";
import { ElementFilieresService } from "./element-filieres.service";
import { ElementFilieresController } from "./element-filieres.controller";

@Module({
  controllers: [ElementFilieresController],
  providers: [ElementFilieresService],
  exports: [ElementFilieresService],
})
export class ElementFilieresModule {}
