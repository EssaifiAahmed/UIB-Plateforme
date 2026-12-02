import { Module } from "@nestjs/common";
import { DeliberationsService } from "./deliberations.service";
import { DeliberationsController } from "./deliberations.controller";

@Module({
  controllers: [DeliberationsController],
  providers: [DeliberationsService],
  exports: [DeliberationsService],
})
export class DeliberationsModule {}
