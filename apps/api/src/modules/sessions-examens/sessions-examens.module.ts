import { Module } from "@nestjs/common";
import { SessionsExamensService } from "./sessions-examens.service";
import { SessionsExamensController } from "./sessions-examens.controller";

@Module({
  controllers: [SessionsExamensController],
  providers: [SessionsExamensService],
  exports: [SessionsExamensService],
})
export class SessionsExamensModule {}
