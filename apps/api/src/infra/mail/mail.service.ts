import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import * as ejs from 'ejs';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;
  private readonly logger = new Logger(MailService.name);

  constructor(private configService: ConfigService) {
    const smtpPort = Number(this.configService.get('SMTP_PORT') || 587);
    const smtpSecure = this.configService.get<string>('SMTP_SECURE') === 'true';
    const smtpHost = this.configService.get<string>('SMTP_HOST') || 'smtp.gmail.com';
    const smtpUser = this.configService.get<string>('SMTP_USER') || 'contacter.uib@gmail.com';

    this.transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      ...(smtpUser
        ? {
            auth: {
              user: smtpUser,
              pass: this.configService.get('SMTP_PASS'),
            },
          }
        : {}),
    });
  }

  async sendMail(to: string, subject: string, template: string, context: any) {
    try {
      const templatePath = path.join(__dirname, 'templates', `${template}.ejs`);

      // Render EJS template if it exists, otherwise fall back to a plain stub
      let html: string;
      if (fs.existsSync(templatePath)) {
        html = await ejs.renderFile(templatePath, context);
      } else {
        html = `
          <h1>${subject}</h1>
          ${context?.otpCode ? `<p>Votre code de vérification est <strong>${context.otpCode}</strong>.</p>` : ''}
          ${context?.expiresIn ? `<p>Ce code expire dans ${context.expiresIn}.</p>` : ''}
        `;
        this.logger.warn(`Template "${template}.ejs" not found, using plain HTML fallback.`);
      }

      const mailOptions = {
        from: this.configService.get('SMTP_FROM') || 'UIB <contacter.uib@gmail.com>',
        to,
        subject,
        html,
      };

      const info = await this.transporter.sendMail(mailOptions);
      this.logger.log(`Message sent: ${info.messageId}`);
      return info;
    } catch (error) {
      this.logger.error(`Error sending email: ${error.message}`);
      throw error;
    }
  }
}
