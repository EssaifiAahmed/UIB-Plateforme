import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  Controller,
  ExceptionFilter,
  Post,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage, MulterError } from "multer";
import { existsSync, mkdirSync } from "fs";
import { extname, join } from "path";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { FilesService } from "./files.service";

const uploadDir = join(process.cwd(), "uploads", "finance");
const maxUploadSize = 5 * 1024 * 1024;
const allowedMimeTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

@Catch(MulterError)
class MulterExceptionFilter implements ExceptionFilter {
  catch(exception: MulterError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    const message =
      exception.code === "LIMIT_FILE_SIZE"
        ? "Le fichier ne doit pas dépasser 5 Mo."
        : "Erreur lors du téléversement du fichier.";

    response.status(400).json({
      statusCode: 400,
      message,
      error: "Bad Request",
    });
  }
}

const storage = diskStorage({
  destination: (_req, _file, callback) => {
    if (!existsSync(uploadDir)) {
      mkdirSync(uploadDir, { recursive: true });
    }
    callback(null, uploadDir);
  },
  filename: (_req, file, callback) => {
    const extension = extname(file.originalname);
    const baseName = file.originalname
      .replace(extension, "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 60);
    callback(null, `${Date.now()}-${baseName}${extension.toLowerCase()}`);
  },
});

const fileFilter = (_req: any, file: Express.Multer.File, callback: (error: Error | null, acceptFile: boolean) => void) => {
  if (!allowedMimeTypes.has(file.mimetype)) {
    callback(
      new BadRequestException("Type de fichier invalide. Seuls les PDF et images JPG, PNG ou WebP sont autorisés."),
      false,
    );
    return;
  }

  callback(null, true);
};

@ApiTags("Files")
@ApiBearerAuth()
@Controller("files")
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post("upload")
  @UseGuards(JwtAuthGuard)
  @UseFilters(MulterExceptionFilter)
  @UseInterceptors(FileInterceptor("file", { storage, fileFilter, limits: { fileSize: maxUploadSize } }))
  @ApiOperation({ summary: "Uploader un document PDF ou image" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        file: {
          type: "string",
          format: "binary",
        },
      },
    },
  })
  uploadFinanceProof(@UploadedFile() file: Express.Multer.File) {
    return this.filesService.validateAndUpload(file);
  }
}
