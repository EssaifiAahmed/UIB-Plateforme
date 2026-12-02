import { Module } from "@nestjs/common";
import { BoursesService } from "./bourses.service";
import { BoursesController } from "./bourses.controller";

@Module({
  controllers: [BoursesController],
  providers: [BoursesService],
  exports: [BoursesService],
})
export class BoursesModule {}
