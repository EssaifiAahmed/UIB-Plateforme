import { Module } from "@nestjs/common";
import { DossiersFinanciersService } from "./dossiers-financiers.service";
import { DossiersFinanciersController } from "./dossiers-financiers.controller";

@Module({
  controllers: [DossiersFinanciersController],
  providers: [DossiersFinanciersService],
  exports: [DossiersFinanciersService],
})
export class DossiersFinanciersModule {}
