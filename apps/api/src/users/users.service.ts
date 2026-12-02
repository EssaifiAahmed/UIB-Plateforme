import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  private emailLookupWhere(email: string) {
    const normalizedEmail = email.toLowerCase().trim();

    return {
      OR: [
        {
          email_connexion: {
            equals: normalizedEmail,
            mode: "insensitive" as const,
          },
        },
        {
          personne: {
            is: {
              OR: [
                {
                  email_personnel: {
                    equals: normalizedEmail,
                    mode: "insensitive" as const,
                  },
                },
                {
                  email_academique: {
                    equals: normalizedEmail,
                    mode: "insensitive" as const,
                  },
                },
              ],
            },
          },
        },
      ],
    };
  }

  async trouverParEmail(email: string) {
    return this.prisma.compteUtilisateur.findFirst({
      where: this.emailLookupWhere(email),
      include: {
        personne: {
          include: {
            super_admin: true,
            etudiant: {
              select: {
                id_etudiant: true,
                campus_id: true,
                code_apogee: true,
                code_massar: true,
              },
            },
            professeur: true,
            president: true,
            directeur: {
              include: {
                campus: true,
                ecole: true,
              },
            },
            agent_scolarite: {
              include: {
                service: {
                  include: {
                    ecole: true,
                  },
                },
              },
            },
            agent_rh: true,
            agent_finance: true,
            candidat: true,
          },
        },
      },
    });
  }
}
