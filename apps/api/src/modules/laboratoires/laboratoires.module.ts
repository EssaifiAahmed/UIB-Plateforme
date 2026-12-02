import { Module } from "@nestjs/common";
import { LaboratoiresService } from "./laboratoires.service";
import { LaboratoiresController } from "./laboratoires.controller";

@Module({
  controllers: [LaboratoiresController],
  providers: [LaboratoiresService],
  exports: [LaboratoiresService],
})
export class LaboratoiresModule {}
