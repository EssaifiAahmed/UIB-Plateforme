import { Module } from "@nestjs/common";
import { EcolesService } from "./ecoles.service";
import { EcolesController } from "./ecoles.controller";

@Module({
  controllers: [EcolesController],
  providers: [EcolesService],
  exports: [EcolesService],
})
export class EcolesModule {}
