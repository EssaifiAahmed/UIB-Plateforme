import { Module } from "@nestjs/common";
import { FinanceController } from "./finance.controller";
import { PrismaModule } from "../../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [FinanceController],
})
export class FinanceModule {}
