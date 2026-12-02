import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(private readonly configService: ConfigService) {}

  private getPublicOrigin() {
    const configuredOrigin = this.configService.get<string>("API_PUBLIC_ORIGIN") || this.configService.get<string>("PUBLIC_API_URL");
    if (configuredOrigin) return configuredOrigin.replace(/\/$/, "");

    const websiteHostname = this.configService.get<string>("WEBSITE_HOSTNAME");
    if (websiteHostname) return `https://${websiteHostname}`;

    const port = this.configService.get<number>("PORT") || 3000;
    return `http://localhost:${port}`;
  }

  async validateAndUpload(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException("No file uploaded.");
    }

    // 1. MIME Type Validation
    const allowedMimeTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException("Type de fichier invalide. Seuls les PDF et images JPG, PNG ou WebP sont autorisés.");
    }

    // 2. Size Validation (e.g., 5MB)
    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException("Le fichier ne doit pas dépasser 5 Mo.");
    }

    // 3. Virus Scan Stub (ClamAV)
    const isSafe = await this.scanForVirus(file);
    if (!isSafe) {
      throw new BadRequestException("File security check failed (Virus detected).");
    }

    this.logger.log(`File ${file.originalname} uploaded successfully.`);
    const publicOrigin = this.getPublicOrigin();
    const url = `${publicOrigin}/uploads/finance/${file.filename}`;
    return {
      filename: file.originalname,
      stored_filename: file.filename,
      url,
      file_url: url,
      path: `/uploads/finance/${file.filename}`,
    };
  }

  private async scanForVirus(file: Express.Multer.File): Promise<boolean> {
    // STUB: Integration with clamscan would go here
    this.logger.log(`Scanning file ${file.originalname} for viruses...`);
    return true; // Assume safe for demo
  }
}
