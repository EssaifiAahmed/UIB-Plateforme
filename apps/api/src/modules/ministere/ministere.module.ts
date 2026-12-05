import { Module } from "@nestjs/common";
import { MinistereController } from "./ministere.controller";
import { MinistereService } from "./ministere.service";

@Module({
  controllers: [MinistereController],
  providers: [MinistereService],
})
export class MinistereModule {}
