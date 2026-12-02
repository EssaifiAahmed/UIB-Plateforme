import { Module } from "@nestjs/common";
import { DemandesDocumentsService } from "./demandes-documents.service";
import { DemandesDocumentsController } from "./demandes-documents.controller";

@Module({
  controllers: [DemandesDocumentsController],
  providers: [DemandesDocumentsService],
  exports: [DemandesDocumentsService],
})
export class DemandesDocumentsModule {}
