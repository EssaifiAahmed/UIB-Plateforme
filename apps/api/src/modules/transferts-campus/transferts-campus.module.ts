import { Module } from "@nestjs/common";
import { TransfertsCampusService } from "./transferts-campus.service";
import { TransfertsCampusController } from "./transferts-campus.controller";

@Module({
  controllers: [TransfertsCampusController],
  providers: [TransfertsCampusService],
  exports: [TransfertsCampusService],
})
export class TransfertsCampusModule {}
