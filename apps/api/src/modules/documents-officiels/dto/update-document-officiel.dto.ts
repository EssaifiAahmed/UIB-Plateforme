import { PartialType } from "@nestjs/swagger";
import { CreateDocumentOfficielDto } from "./create-document-officiel.dto";

export class UpdateDocumentOfficielDto extends PartialType(CreateDocumentOfficielDto) {}
