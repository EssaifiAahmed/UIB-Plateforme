import {
  Injectable,
  ConflictException,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { UsersService } from "../users/users.service";
import { PrismaService } from "../prisma/prisma.service";
import { MailService } from "../infra/mail/mail.service";
import { RegisterDto } from "./dto/register.dto";
import { RequestOtpDto } from "./dto/request-otp.dto";
import { VerifyOtpDto } from "./dto/verify-otp.dto";
import { RequestPasswordResetDto } from "./dto/request-password-reset.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import * as bcrypt from "bcryptjs";

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private prisma: PrismaService,
    private mailService: MailService,
    private configService: ConfigService,
  ) {}

  /**
   * Valide les credentials de l'utilisateur
   */
  async validerUtilisateur(email: string, pass: string): Promise<any> {
    const emailLower = email.toLowerCase().trim();
    const user = await this.usersService.trouverParEmail(emailLower);

    if (!user) {
      throw new UnauthorizedException("Cette adresse email n'existe pas.");
    }

    // Si l'utilisateur existe et qu'il possède un mot de passe haché qui correspond
    if (
      user &&
      user.status === "ACTIF" &&
      user.mot_de_passe_hash &&
      (await bcrypt.compare(pass, user.mot_de_passe_hash))
    ) {
      // On retire le mot de passe avant de renvoyer l'objet
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { mot_de_passe_hash, ...result } = user;
      return result;
    }
    return null;
  }

  /**
   * Génère le token JWT une fois l'utilisateur validé
   */
  async login(user: any) {
    const roles: string[] = [];
    let ecole_id: number | null = null;
    let campus_id: number | null = null;
    let ecole: any = null;
    let agent_id: number | null = null;
    let prof_id: number | null = null;

    if (user.personne) {
      if (user.personne.super_admin) roles.push("SUPER_ADMIN");
      if (user.personne.etudiant) roles.push("ETUDIANT");
      if (user.personne.professeur) {
        roles.push("PROFESSEUR");
        prof_id = user.personne.professeur.id_prof;
        ecole_id = user.personne.professeur.ecole_id;
        campus_id = user.personne.professeur.campus_id;
        ecole = user.personne.professeur.ecole;
      }
      if (user.personne.president) roles.push("PRESIDENT");
      if (user.personne.directeur) {
        roles.push("DIRECTEUR_PEDAGOGIQUE");
        ecole_id = user.personne.directeur.ecole_id;
        campus_id = user.personne.directeur.campus_id;
        ecole = user.personne.directeur.ecole;
      }
      if (user.personne.agent_scolarite) {
        roles.push("AGENT_SCOLARITE");
        agent_id = user.personne.agent_scolarite.id_agent;
        if (user.personne.agent_scolarite.service) {
          ecole_id = user.personne.agent_scolarite.service.ecole_id;
          ecole = user.personne.agent_scolarite.service.ecole;
        }
        const [campusMapping] = await this.prisma.$queryRaw<Array<{ campus_id: number | null; campus_nom: string | null; campus_ville: string | null }>>`
          SELECT
            NULLIF(payload->>'campus_id', '')::integer AS campus_id,
            c.nom AS campus_nom,
            c.ville AS campus_ville
          FROM "AuditLog" al
          JOIN LATERAL (SELECT al.nouvelle_valeur::jsonb AS payload) mapping ON true
          LEFT JOIN "Campus" c ON c.id_campus = NULLIF(payload->>'campus_id', '')::integer
          WHERE al.entite = 'AgentScolariteCampus'
            AND al.action = 'UPSERT'
            AND al.entite_id = ${user.personne.agent_scolarite.id_agent}
          ORDER BY al.date_action DESC, al.id_audit DESC
          LIMIT 1
        `;
        campus_id = campusMapping?.campus_id ?? null;
        if (campusMapping?.campus_id) {
          ecole = {
            ...ecole,
            campus: {
              id_campus: campusMapping.campus_id,
              nom: campusMapping.campus_nom,
              ville: campusMapping.campus_ville,
            },
          };
        }
      }
      if (user.personne.agent_rh) roles.push("AGENT_RH");
      if (user.personne.agent_finance) roles.push("AGENT_FINANCE");
      if (user.personne.candidat) roles.push("CANDIDAT");
    }

    // Le "payload" contient les données encodées dans le token
    const payload = {
      email: user.email_connexion,
      sub: user.personne_id,
      compte_id: user.id_compte,
      personne_id: user.personne_id,
      nom: user.personne?.nom,
      prenom: user.personne?.prenom,
      telephone: user.personne?.telephone,
      roles: roles,
      role_principal: user.role_principal,
      status: user.status,
      ecole_id: ecole_id,
      campus_id: campus_id,
      ecole: ecole,
      agent_id: agent_id,
      prof_id: prof_id,
    };

    await this.prisma.compteUtilisateur.update({
      where: { id_compte: user.id_compte },
      data: { derniere_connexion: new Date() },
    });

    return {
      access_token: this.jwtService.sign(payload),
      user: payload,
    };
  }

  async requestRegistrationOtp(dto: RequestOtpDto) {
    const emailLower = dto.email.toLowerCase().trim();
    const telephone = dto.telephone.trim();
    const existingUser = await this.prisma.compteUtilisateur.findUnique({
      where: { email_connexion: emailLower },
      include: {
        personne: {
          include: {
            candidat: true,
            etudiant: {
              select: {
                id_etudiant: true,
                campus_id: true,
                code_apogee: true,
                code_massar: true,
              },
            },
            super_admin: true,
            professeur: true,
            directeur: true,
            agent_scolarite: true,
            agent_rh: true,
            agent_finance: true,
            president: true,
          },
        },
      },
    });

    if (existingUser?.email_verifie) {
      throw new ConflictException("Cette adresse email est déjà utilisée.");
    }

    if (existingUser && !existingUser.personne?.candidat) {
      throw new ConflictException("Cette adresse email est déjà associée à un autre type de compte.");
    }

    const existingPersonWithEmail = await this.prisma.personne.findFirst({
      where: {
        OR: [
          { email_personnel: emailLower },
          { email_academique: emailLower },
        ],
        ...(existingUser ? { id_personne: { not: existingUser.personne_id } } : {}),
      },
      select: { id_personne: true },
    });

    if (existingPersonWithEmail) {
      throw new ConflictException("Cette adresse email est déjà utilisée.");
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiration = new Date(Date.now() + 10 * 60 * 1000);
    const hashedPassword = await bcrypt.hash(dto.password, await bcrypt.genSalt(10));

    await this.prisma.$transaction(async (tx) => {
      if (existingUser) {
        await tx.personne.update({
          where: { id_personne: existingUser.personne_id },
          data: {
            nom: dto.nom,
            prenom: dto.prenom,
            email_personnel: emailLower,
            telephone,
          },
        });

        await tx.compteUtilisateur.update({
          where: { id_compte: existingUser.id_compte },
          data: {
            mot_de_passe_hash: hashedPassword,
            otp_code: otpCode,
            otp_expiration: otpExpiration,
            email_verifie: false,
            status: "ACTIF",
            role_principal: "CANDIDAT",
          },
        });
        return;
      }

      const personne = await tx.personne.create({
        data: {
          nom: dto.nom,
          prenom: dto.prenom,
          email_personnel: emailLower,
          telephone,
        },
      });

      await tx.compteUtilisateur.create({
        data: {
          personne_id: personne.id_personne,
          email_connexion: emailLower,
          mot_de_passe_hash: hashedPassword,
          otp_code: otpCode,
          otp_expiration: otpExpiration,
          email_verifie: false,
          role_principal: "CANDIDAT",
        },
      });

      await tx.candidat.create({
        data: {
          personne_id: personne.id_personne,
        },
      });
    });

    const configuredRecipient = this.configService.get<string>("OTP_DEV_RECIPIENT")?.trim();
    const recipient = configuredRecipient || emailLower;

    let emailSent = true;
    try {
      await this.mailService.sendMail(
        recipient,
        "Code de vérification UIB",
        "otp-verification",
        {
          nom: dto.nom,
          prenom: dto.prenom,
          email: emailLower,
          otpCode,
          expiresIn: "10 minutes",
        },
      );
    } catch (error) {
      emailSent = false;
      const isProduction = this.configService.get<string>("NODE_ENV") === "production";
      this.logger.warn(
        `OTP email could not be sent to ${recipient}. ${isProduction ? "Failing request." : "Continuing in development mode."}`,
      );
      if (isProduction) {
        throw error;
      }
    }

    return {
      message: emailSent
        ? "Code OTP envoyé avec succès."
        : "SMTP indisponible: code OTP généré en mode développement.",
      email: emailLower,
      sent_to: recipient,
      email_sent: emailSent,
      expires_at: otpExpiration,
      ...(emailSent ? {} : { dev_otp: otpCode }),
    };
  }

  async verifyRegistrationOtp(dto: VerifyOtpDto) {
    const emailLower = dto.email.toLowerCase().trim();
    const account = await this.prisma.compteUtilisateur.findUnique({
      where: { email_connexion: emailLower },
      include: {
        personne: {
          include: {
            candidat: true,
          },
        },
      },
    });

    if (!account) {
      throw new BadRequestException("Aucune demande de vérification n'a été trouvée pour cet email.");
    }

    if (!account.otp_code || !account.otp_expiration) {
      throw new BadRequestException("Aucun code OTP actif pour cet email.");
    }

    if (account.otp_expiration.getTime() < Date.now()) {
      throw new BadRequestException("Le code OTP a expiré. Veuillez demander un nouveau code.");
    }

    if (account.otp_code !== dto.otp) {
      throw new UnauthorizedException("Code OTP incorrect.");
    }

    await this.prisma.compteUtilisateur.update({
      where: { id_compte: account.id_compte },
      data: {
        email_verifie: true,
        otp_code: null,
        otp_expiration: null,
        derniere_connexion: new Date(),
      },
    });

    const verifiedUser = await this.usersService.trouverParEmail(emailLower);
    return this.login(verifiedUser);
  }

  async requestPasswordResetOtp(dto: RequestPasswordResetDto) {
    const emailLower = dto.email.toLowerCase().trim();
    const account = await this.usersService.trouverParEmail(emailLower);

    const genericResponse = {
      message: "Si un compte existe avec cette adresse, un code de reinitialisation a ete envoye.",
      email: emailLower,
    };

    if (!account || account.status !== "ACTIF" || !account.mot_de_passe_hash) {
      return genericResponse;
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiration = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.compteUtilisateur.update({
      where: { id_compte: account.id_compte },
      data: {
        otp_code: otpCode,
        otp_expiration: otpExpiration,
      },
    });

    const configuredRecipient = this.configService.get<string>("OTP_DEV_RECIPIENT")?.trim();
    const recipient = configuredRecipient || emailLower;

    let emailSent = true;
    try {
      await this.mailService.sendMail(
        recipient,
        "Code de reinitialisation UIB",
        "password-reset-otp",
        {
          nom: account.personne?.nom || "",
          prenom: account.personne?.prenom || "",
          email: emailLower,
          otpCode,
          expiresIn: "10 minutes",
        },
      );
    } catch (error) {
      emailSent = false;
      const isProduction = this.configService.get<string>("NODE_ENV") === "production";
      this.logger.warn(
        `Password reset OTP email could not be sent to ${recipient}. ${isProduction ? "Failing request." : "Continuing in development mode."}`,
      );
      if (isProduction) {
        throw error;
      }
    }

    return {
      message: emailSent
        ? "Code de reinitialisation envoye avec succes."
        : "SMTP indisponible: code de reinitialisation genere en mode developpement.",
      email: emailLower,
      sent_to: recipient,
      email_sent: emailSent,
      expires_at: otpExpiration,
      ...(emailSent ? {} : { dev_otp: otpCode }),
    };
  }

  async resetPasswordWithOtp(dto: ResetPasswordDto) {
    const emailLower = dto.email.toLowerCase().trim();
    const account = await this.usersService.trouverParEmail(emailLower);

    if (!account || account.status !== "ACTIF") {
      throw new BadRequestException("Aucune demande de reinitialisation active n'a ete trouvee pour cet email.");
    }

    if (!account.otp_code || !account.otp_expiration) {
      throw new BadRequestException("Aucun code OTP actif pour cet email.");
    }

    if (account.otp_expiration.getTime() < Date.now()) {
      throw new BadRequestException("Le code OTP a expire. Veuillez demander un nouveau code.");
    }

    if (account.otp_code !== dto.otp) {
      throw new UnauthorizedException("Code OTP incorrect.");
    }

    const hashedPassword = await bcrypt.hash(dto.password, await bcrypt.genSalt(10));

    await this.prisma.compteUtilisateur.update({
      where: { id_compte: account.id_compte },
      data: {
        mot_de_passe_hash: hashedPassword,
        email_verifie: true,
        otp_code: null,
        otp_expiration: null,
      },
    });

    return {
      message: "Mot de passe reinitialise avec succes.",
      email: emailLower,
    };
  }

  /**
   * Enregistre un nouveau candidat et retourne un token JWT
   */
  async registerCandidate(dto: RegisterDto) {
    const emailLower = dto.email.toLowerCase().trim();
    const telephone = dto.telephone.trim();

    // Vérifie si le compte existe déjà
    const existingUser = await this.prisma.compteUtilisateur.findUnique({
      where: { email_connexion: emailLower },
    });
    if (existingUser) {
      throw new ConflictException("Cette adresse email est déjà utilisée.");
    }

    const existingPersonWithEmail = await this.prisma.personne.findFirst({
      where: {
        OR: [
          { email_personnel: emailLower },
          { email_academique: emailLower },
        ],
      },
      select: { id_personne: true },
    });

    if (existingPersonWithEmail) {
      throw new ConflictException("Cette adresse email est déjà utilisée.");
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Hachage du mot de passe
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(dto.password, salt);

      // 2. Création de la Personne
      const personne = await tx.personne.create({
        data: {
          nom: dto.nom,
          prenom: dto.prenom,
          email_personnel: emailLower,
          telephone,
        },
      });

      // 3. Création du CompteUtilisateur
      await tx.compteUtilisateur.create({
        data: {
          personne_id: personne.id_personne,
          email_connexion: emailLower,
          mot_de_passe_hash: hashedPassword,
          email_verifie: true,
        },
      });

      // 4. Création du Candidat
      await tx.candidat.create({
        data: {
          personne_id: personne.id_personne,
        },
      });

      // Charger l'utilisateur complet pour générer le token JWT
      const user = await tx.compteUtilisateur.findUnique({
        where: { email_connexion: emailLower },
        include: {
          personne: {
            include: {
              candidat: true,
            },
          },
        },
      });

      return this.login(user);
    });
  }
}
