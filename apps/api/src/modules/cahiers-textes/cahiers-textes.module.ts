import { Module } from "@nestjs/common";
import { PrismaModule } from "../../prisma/prisma.module";
import { CahiersTextesController } from "./cahiers-textes.controller";
import { CahiersTextesService } from "./cahiers-textes.service";

@Module({
  imports: [PrismaModule],
  controllers: [CahiersTextesController],
  providers: [CahiersTextesService],
})
export class CahiersTextesModule {}
