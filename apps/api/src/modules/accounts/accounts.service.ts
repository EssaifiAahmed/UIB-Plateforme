import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateAccountDto, ManagedAccountRole } from "./dto/create-account.dto";
import { UpdateAccountDto } from "./dto/update-account.dto";

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(page = 1, limit = 25, search?: string, role?: string) {
    const take = Math.min(Math.max(limit || 25, 1), 100);
    const skip = (Math.max(page || 1, 1) - 1) * take;
    const where: any = {};

    if (search) {
      where.OR = [
        { email_connexion: { contains: search, mode: "insensitive" as const } },
        { personne: { nom: { contains: search, mode: "insensitive" as const } } },
        { personne: { prenom: { contains: search, mode: "insensitive" as const } } },
        { personne: { telephone: { contains: search, mode: "insensitive" as const } } },
      ];
    }

    const roleWhere = this.roleWhere(role);
    if (roleWhere) {
      where.personne = {
        ...(where.personne || {}),
        ...roleWhere,
      };
    }

    const [accounts, total] = await Promise.all([
      this.prisma.compteUtilisateur.findMany({
        where,
        skip,
        take,
        orderBy: { date_creation: "desc" },
        include: this.accountInclude(),
      }),
      this.prisma.compteUtilisateur.count({ where }),
    ]);
    const scolariteCampusByAgent = await this.getScolariteCampusMappings(accounts);

    return {
      data: accounts.map((account) => this.serializeAccount(account, scolariteCampusByAgent)),
      meta: { total, page, limit: take, totalPages: Math.ceil(total / take) },
    };
  }

  async create(dto: CreateAccountDto) {
    return this.prisma.$transaction(async (tx) => {
      const email = dto.email.toLowerCase().trim();
      const existingEmail = await tx.compteUtilisateur.findUnique({
        where: { email_connexion: email },
      });
      if (existingEmail) {
        throw new ConflictException(`Un compte existe déjà avec l'email ${email}.`);
      }

      if (dto.cin) {
        const existingCin = await tx.personne.findUnique({ where: { cin: dto.cin } });
        if (existingCin) {
          throw new ConflictException(`Une personne existe déjà avec le CIN ${dto.cin}.`);
        }
      }

      const passwordHash = await bcrypt.hash(dto.password, await bcrypt.genSalt(10));
      const personne = await tx.personne.create({
        data: {
          nom: dto.nom,
          prenom: dto.prenom,
          cin: dto.cin || null,
          telephone: dto.telephone || null,
          email_academique: email,
        },
      });

      const compte = await tx.compteUtilisateur.create({
        data: {
          personne_id: personne.id_personne,
          email_connexion: email,
          mot_de_passe_hash: passwordHash,
          role_principal: this.getRolePrincipal(dto.role),
          email_verifie: true,
        },
      });

      await this.attachRole(tx, personne.id_personne, dto);

      const created = await tx.compteUtilisateur.findUniqueOrThrow({
        where: { id_compte: compte.id_compte },
        include: this.accountInclude(),
      });

      const scolariteCampusByAgent = await this.getScolariteCampusMappings([created], tx);
      return this.serializeAccount(created, scolariteCampusByAgent);
    });
  }

  async update(id: number, dto: UpdateAccountDto) {
    return this.prisma.$transaction(async (tx) => {
      const email = dto.email?.toLowerCase().trim();
      const existing = await tx.compteUtilisateur.findUnique({
        where: { id_compte: id },
        include: { personne: true },
      });
      if (!existing) throw new NotFoundException(`Compte #${id} introuvable.`);

      if (email && email !== existing.email_connexion) {
        const duplicate = await tx.compteUtilisateur.findUnique({
          where: { email_connexion: email },
        });
        if (duplicate) {
          throw new ConflictException(`Un compte existe déjà avec l'email ${email}.`);
        }
      }

      const compteData: any = {};
      if (email) compteData.email_connexion = email;
      if (dto.status) compteData.status = dto.status;
      if (dto.password) {
        compteData.mot_de_passe_hash = await bcrypt.hash(dto.password, await bcrypt.genSalt(10));
      }

      const personneData: any = {};
      if (email) personneData.email_academique = email;
      if (dto.nom) personneData.nom = dto.nom;
      if (dto.prenom) personneData.prenom = dto.prenom;
      if (dto.telephone !== undefined) personneData.telephone = dto.telephone || null;

      if (Object.keys(personneData).length > 0) {
        await tx.personne.update({
          where: { id_personne: existing.personne_id },
          data: personneData,
        });
      }

      if (Object.keys(compteData).length > 0) {
        await tx.compteUtilisateur.update({
          where: { id_compte: id },
          data: compteData,
        });
      }

      await this.updateRoleScope(tx, existing.personne_id, dto);

      const updated = await tx.compteUtilisateur.findUniqueOrThrow({
        where: { id_compte: id },
        include: this.accountInclude(),
      });

      const scolariteCampusByAgent = await this.getScolariteCampusMappings([updated], tx);
      return this.serializeAccount(updated, scolariteCampusByAgent);
    });
  }

  async remove(id: number, currentCompteId?: number) {
    if (currentCompteId && id === currentCompteId) {
      throw new BadRequestException("Vous ne pouvez pas supprimer votre propre accès.");
    }

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.compteUtilisateur.findUnique({
        where: { id_compte: id },
        include: { personne: true },
      });
      if (!existing) throw new NotFoundException(`Compte #${id} introuvable.`);

      await this.deletePersonGraph(tx, existing.personne_id, id);

      return { deleted: true, id_compte: id, id_personne: existing.personne_id };
    });
  }

  private async deletePersonGraph(tx: any, personneId: number, compteId: number) {
    const [etudiant, candidat, professeur, directeur, agentScolarite, agentFinance, agentRh] = await Promise.all([
      tx.etudiant.findUnique({ where: { personne_id: personneId }, select: { id_etudiant: true } }),
      tx.candidat.findUnique({ where: { personne_id: personneId }, select: { id_candidat: true } }),
      tx.professeur.findUnique({ where: { personne_id: personneId }, select: { id_prof: true } }),
      tx.directeurPedagogique.findUnique({ where: { personne_id: personneId }, select: { id_dp: true } }),
      tx.agentScolarite.findUnique({ where: { personne_id: personneId }, select: { id_agent: true } }),
      tx.agentFinance.findUnique({ where: { personne_id: personneId }, select: { id_agent_fin: true } }),
      tx.agentRH.findUnique({ where: { personne_id: personneId }, select: { id_rh: true } }),
    ]);

    await tx.auditLog.updateMany({ where: { compte_id: compteId }, data: { compte_id: null } });
    await tx.notification.deleteMany({ where: { destinataire_id: personneId } });
    await tx.message.deleteMany({
      where: { OR: [{ expediteur_id: personneId }, { destinataire_id: personneId }] },
    });

    if (etudiant?.id_etudiant) {
      await this.deleteStudentGraph(tx, etudiant.id_etudiant);
    }

    if (candidat?.id_candidat) {
      await this.deleteCandidateGraph(tx, candidat.id_candidat);
    }

    if (professeur?.id_prof) {
      await this.deleteProfessorGraph(tx, professeur.id_prof);
    }

    if (directeur?.id_dp) {
      await this.deleteDirectorGraph(tx, directeur.id_dp);
    }

    if (agentScolarite?.id_agent) {
      await tx.demandeDocument.updateMany({ where: { traitee_par: agentScolarite.id_agent }, data: { traitee_par: null } });
      await tx.agentScolarite.deleteMany({ where: { id_agent: agentScolarite.id_agent } });
    }

    if (agentFinance?.id_agent_fin) {
      await tx.paiement.deleteMany({ where: { agent_finance_id: agentFinance.id_agent_fin } });
      await tx.agentFinance.deleteMany({ where: { id_agent_fin: agentFinance.id_agent_fin } });
    }

    if (agentRh?.id_rh) {
      await tx.demandeConge.updateMany({ where: { valide_par_rh: agentRh.id_rh }, data: { valide_par_rh: null } });
      await tx.agentRH.deleteMany({ where: { id_rh: agentRh.id_rh } });
    }

    await tx.superAdmin.deleteMany({ where: { personne_id: personneId } });
    await tx.president.deleteMany({ where: { personne_id: personneId } });
    await tx.doyen.deleteMany({ where: { personne_id: personneId } });
    await tx.admissionDraft.deleteMany({ where: { personne_id: personneId } });
    await tx.compteUtilisateur.deleteMany({ where: { id_compte: compteId } });
    await tx.personne.delete({ where: { id_personne: personneId } });
  }

  private async deleteStudentGraph(tx: any, etudiantId: number) {
    await tx.paiement.deleteMany({ where: { dossier: { etudiant_id: etudiantId } } });
    await tx.dossierFinancier.deleteMany({ where: { etudiant_id: etudiantId } });
    await tx.bourse.deleteMany({ where: { etudiant_id: etudiantId } });
    await tx.note.deleteMany({ where: { etudiant_id: etudiantId } });
    await tx.resultat.deleteMany({ where: { etudiant_id: etudiantId } });
    await tx.absence.deleteMany({ where: { etudiant_id: etudiantId } });
    await tx.demandeDocument.deleteMany({ where: { etudiant_id: etudiantId } });
    await tx.documentOfficiel.deleteMany({ where: { etudiant_id: etudiantId } });
    await tx.transfertCampus.deleteMany({ where: { etudiant_id: etudiantId } });
    await tx.inscriptionAnnuelle.deleteMany({ where: { etudiant_id: etudiantId } });
    await tx.etudiant.deleteMany({ where: { id_etudiant: etudiantId } });
  }

  private async deleteCandidateGraph(tx: any, candidatId: number) {
    const dossiers = await tx.dossierCandidature.findMany({
      where: { candidat_id: candidatId },
      select: { id_dossier: true },
    });
    const dossierIds = dossiers.map((dossier: any) => dossier.id_dossier);

    if (dossierIds.length) {
      await tx.voeuCandidature.deleteMany({ where: { dossier_id: { in: dossierIds } } });
      await tx.dossierCandidature.deleteMany({ where: { id_dossier: { in: dossierIds } } });
    }

    await tx.candidat.deleteMany({ where: { id_candidat: candidatId } });
  }

  private async deleteProfessorGraph(tx: any, profId: number) {
    const affectations = await tx.affectationEnseignant.findMany({
      where: { prof_id: profId },
      select: { id_affectation: true },
    });
    const affectationIds = affectations.map((affectation: any) => affectation.id_affectation);

    if (affectationIds.length) {
      const seances = await tx.seance.findMany({
        where: { affectation_id: { in: affectationIds } },
        select: { id_seance: true },
      });
      const seanceIds = seances.map((seance: any) => seance.id_seance);
      if (seanceIds.length) {
        await tx.absence.deleteMany({ where: { seance_id: { in: seanceIds } } });
        await tx.absenceProf.deleteMany({ where: { seance_id: { in: seanceIds } } });
      }

      await tx.note.deleteMany({ where: { controle: { affectation_id: { in: affectationIds } } } });
      await tx.controle.deleteMany({ where: { affectation_id: { in: affectationIds } } });
      await tx.seance.deleteMany({ where: { affectation_id: { in: affectationIds } } });
      await tx.affectationEnseignant.deleteMany({ where: { id_affectation: { in: affectationIds } } });
    }

    await tx.note.deleteMany({ where: { prof_id: profId } });
    await tx.absenceProf.deleteMany({ where: { prof_id: profId } });
    await tx.demandeConge.deleteMany({ where: { prof_id: profId } });
    await tx.heuresEnseignement.deleteMany({ where: { prof_id: profId } });
    await tx.membreJury.deleteMany({ where: { prof_id: profId } });
    await tx.titreProf.deleteMany({ where: { prof_id: profId } });
    await tx.profDepartement.deleteMany({ where: { prof_id: profId } });
    await tx.profFiliere.deleteMany({ where: { prof_id: profId } });
    await tx.directionDepartement.deleteMany({ where: { prof_id: profId } });
    await tx.chefFiliere.deleteMany({ where: { prof_id: profId } });
    await tx.coordinateurFiliere.deleteMany({ where: { prof_id: profId } });
    await tx.professeur.deleteMany({ where: { id_prof: profId } });
  }

  private async deleteDirectorGraph(tx: any, directeurId: number) {
    await tx.deliberation.updateMany({ where: { validee_par: directeurId }, data: { validee_par: null } });
    await tx.documentOfficiel.updateMany({ where: { approuve_par: directeurId }, data: { approuve_par: null } });
    await tx.demandeConge.updateMany({ where: { approuve_par_dp: directeurId }, data: { approuve_par_dp: null } });
    await tx.membreJury.deleteMany({ where: { dp_id: directeurId } });
    await tx.directeurPedagogique.deleteMany({ where: { id_dp: directeurId } });
  }

  private async attachRole(tx: any, personneId: number, dto: CreateAccountDto) {
    if (dto.role === ManagedAccountRole.SUPER_ADMIN) {
      await tx.superAdmin.create({ data: { personne_id: personneId } });
      return;
    }

    if (dto.role === ManagedAccountRole.PRESIDENT) {
      const universiteId = dto.universite_id ?? (await tx.universite.findFirst())?.id_univ;
      if (!universiteId) throw new BadRequestException("Aucune université n'est configurée.");
      await tx.president.create({ data: { personne_id: personneId, universite_id: universiteId } });
      return;
    }

    if (dto.role === ManagedAccountRole.AGENT_FINANCE) {
      const campusId = dto.campus_id ?? (await tx.campus.findFirst())?.id_campus;
      if (!campusId) throw new BadRequestException("Aucun campus n'est configuré.");
      await tx.agentFinance.create({ data: { personne_id: personneId, campus_id: campusId } });
      return;
    }

    if (dto.role === ManagedAccountRole.AGENT_SCOLARITE) {
      const serviceId = await this.resolveServiceScolariteId(tx, dto.service_id, dto.ecole_id);
      if (!serviceId) throw new BadRequestException("Aucun service scolarité n'est configuré.");
      const agent = await tx.agentScolarite.create({ data: { personne_id: personneId, service_id: serviceId } });
      await this.writeAgentScolariteCampusMapping(tx, agent.id_agent, dto.campus_id);
      return;
    }

    if (dto.role === ManagedAccountRole.PROFESSEUR) {
      const ecoleId = dto.ecole_id ?? (await tx.ecole.findFirst())?.id_ecole;
      if (!ecoleId) throw new BadRequestException("Aucune école n'est configurée.");
      const campusId =
        dto.campus_id ??
        (await tx.ecoleCampus.findFirst({ where: { ecole_id: ecoleId } }))?.campus_id ??
        null;
      await tx.professeur.create({
        data: {
          personne_id: personneId,
          statut: "PERMANENT",
          type_contrat: "CDI",
          ecole_id: ecoleId,
          campus_id: campusId,
        },
      });
      return;
    }

    if (dto.role === ManagedAccountRole.ETUDIANT) {
      const campusId = dto.campus_id ?? (await tx.campus.findFirst())?.id_campus;
      if (!campusId) throw new BadRequestException("Aucun campus n'est configuré.");
      const codeApogee = dto.code_apogee || `UIB-${Date.now()}`;
      await tx.etudiant.create({
        data: {
          personne_id: personneId,
          campus_id: campusId,
          code_apogee: codeApogee,
          code_massar: dto.code_massar || null,
        },
      });
    }
  }

  private getRolePrincipal(role: ManagedAccountRole) {
    if (role === ManagedAccountRole.ETUDIANT) return "ETUDIANT";
    if (role === ManagedAccountRole.PROFESSEUR) return "PROFESSEUR";
    return "PERSONNEL";
  }

  private async resolveServiceScolariteId(tx: any, serviceId?: number, ecoleId?: number) {
    if (serviceId) {
      const service = await tx.serviceScolarite.findUnique({ where: { id_service: serviceId } });
      if (!service) throw new BadRequestException(`Service scolarité #${serviceId} introuvable.`);
      return service.id_service;
    }

    if (ecoleId) {
      const ecole = await tx.ecole.findUnique({ where: { id_ecole: ecoleId } });
      if (!ecole) throw new BadRequestException(`École #${ecoleId} introuvable.`);

      const service = await tx.serviceScolarite.findFirst({
        where: { ecole_id: ecoleId },
        orderBy: { id_service: "asc" },
      });
      if (service) return service.id_service;

      const created = await tx.serviceScolarite.create({
        data: { ecole_id: ecoleId, nom: "Service Scolarité" },
      });
      return created.id_service;
    }

    return (await tx.serviceScolarite.findFirst({ orderBy: { id_service: "asc" } }))?.id_service;
  }

  private async writeAgentScolariteCampusMapping(tx: any, agentId: number, campusId?: number) {
    if (!campusId) return;

    const campus = await tx.campus.findUnique({ where: { id_campus: campusId } });
    if (!campus) throw new BadRequestException(`Campus #${campusId} introuvable.`);

    await tx.auditLog.create({
      data: {
        action: "UPSERT",
        entite: "AgentScolariteCampus",
        entite_id: agentId,
        nouvelle_valeur: JSON.stringify({ campus_id: campusId }),
      },
    });
  }

  private async updateRoleScope(tx: any, personneId: number, dto: UpdateAccountDto) {
    if (!dto.campus_id && !dto.ecole_id && !dto.service_id && !dto.universite_id) return;

    const personne = await tx.personne.findUnique({
      where: { id_personne: personneId },
      include: {
        president: true,
        agent_finance: true,
        agent_scolarite: true,
        professeur: true,
      },
    });

    if (personne?.president && dto.universite_id) {
      await tx.president.update({
        where: { personne_id: personneId },
        data: { universite_id: dto.universite_id },
      });
    }

    if (personne?.agent_finance && dto.campus_id) {
      await tx.agentFinance.update({
        where: { personne_id: personneId },
        data: { campus_id: dto.campus_id },
      });
    }

    if (personne?.agent_scolarite) {
      if (dto.service_id || dto.ecole_id) {
        const serviceId = await this.resolveServiceScolariteId(tx, dto.service_id, dto.ecole_id);
        await tx.agentScolarite.update({
          where: { personne_id: personneId },
          data: { service_id: serviceId },
        });
      }
      if (dto.campus_id) {
        await this.writeAgentScolariteCampusMapping(tx, personne.agent_scolarite.id_agent, dto.campus_id);
      }
    }

    if (personne?.professeur) {
      await tx.professeur.update({
        where: { personne_id: personneId },
        data: {
          ...(dto.ecole_id ? { ecole_id: dto.ecole_id } : {}),
          ...(dto.campus_id ? { campus_id: dto.campus_id } : {}),
        },
      });
    }
  }

  private accountInclude() {
    return {
      personne: {
        include: {
          super_admin: true,
          president: { include: { universite: true } },
          agent_finance: { include: { Campus: true } },
          agent_scolarite: { include: { service: { include: { ecole: true } } } },
          professeur: { include: { ecole: true, campus: true } },
          etudiant: {
            select: {
              id_etudiant: true,
              campus_id: true,
              code_apogee: true,
              code_massar: true,
              campus: true,
            },
          },
          directeur: { include: { ecole: true, campus: true } },
          candidat: {
            include: {
              dossiers: {
                orderBy: { date_soumission: "desc" as const },
                take: 1,
                include: {
                  campus: true,
                  ecole: true,
                  voeux: {
                    orderBy: { ordre: "asc" as const },
                    include: { filiere: true },
                  },
                },
              },
            },
          },
          admission_draft: true,
        },
      },
    };
  }

  private async getScolariteCampusMappings(accounts: any[], db: any = this.prisma) {
    const agentIds = accounts
      .map((account) => account.personne?.agent_scolarite?.id_agent)
      .filter(Boolean);

    if (agentIds.length === 0) return new Map<number, number>();

    const logs = await db.auditLog.findMany({
      where: {
        entite: "AgentScolariteCampus",
        action: "UPSERT",
        entite_id: { in: agentIds },
      },
      orderBy: [{ date_action: "desc" }, { id_audit: "desc" }],
    });

    const mappings = new Map<number, number>();
    for (const log of logs) {
      if (!log.entite_id || mappings.has(log.entite_id)) continue;
      try {
        const payload = JSON.parse(log.nouvelle_valeur || "{}");
        if (payload.campus_id) mappings.set(log.entite_id, Number(payload.campus_id));
      } catch {
        // Ignore malformed legacy audit payloads.
      }
    }
    return mappings;
  }

  private serializeAccount(account: any, scolariteCampusByAgent = new Map<number, number>()) {
    const personne = account.personne;
    return {
      id_compte: account.id_compte,
      email: account.email_connexion,
      status: account.status,
      role_principal: account.role_principal,
      date_creation: account.date_creation,
      derniere_connexion: account.derniere_connexion,
      personne: {
        id_personne: personne.id_personne,
        nom: personne.nom,
        prenom: personne.prenom,
        telephone: personne.telephone,
        cin: personne.cin,
        email_personnel: personne.email_personnel,
        email_academique: personne.email_academique,
        date_naissance: personne.date_naissance,
        nationalite: personne.nationalite,
        sexe: personne.sexe,
        adresse: personne.adresse,
        photo_url: personne.photo_url,
      },
      roles: this.getRoles(personne),
      scope: this.getScope(personne),
      scope_ids: this.getScopeIds(personne, scolariteCampusByAgent),
      candidat: personne.candidat
        ? {
            id_candidat: personne.candidat.id_candidat,
            code_candidat: personne.candidat.code_candidat,
            latest_dossier: personne.candidat.dossiers?.[0] || null,
          }
        : null,
      admission_draft: personne.admission_draft
        ? {
            id_draft: personne.admission_draft.id_draft,
            currentStep: personne.admission_draft.current_step,
            pendingSubmission: personne.admission_draft.pending_submission,
            formData: personne.admission_draft.form_data || {},
            createdAt: personne.admission_draft.created_at,
            updatedAt: personne.admission_draft.updated_at,
          }
        : null,
    };
  }

  private getRoles(personne: any) {
    const roles: string[] = [];
    if (personne.candidat) roles.push("CANDIDAT");
    if (personne.super_admin) roles.push("SUPER_ADMIN");
    if (personne.president) roles.push("PRESIDENT");
    if (personne.agent_finance) roles.push("AGENT_FINANCE");
    if (personne.agent_scolarite) roles.push("AGENT_SCOLARITE");
    if (personne.professeur) roles.push("PROFESSEUR");
    if (personne.etudiant) roles.push("ETUDIANT");
    if (personne.directeur) roles.push("DIRECTEUR_PEDAGOGIQUE");
    return roles;
  }

  private roleWhere(role?: string) {
    switch (role) {
      case "CANDIDAT":
        return { candidat: { isNot: null } };
      case "ETUDIANT":
        return { etudiant: { isNot: null } };
      case "PROFESSEUR":
        return { professeur: { isNot: null } };
      case "AGENT_FINANCE":
        return { agent_finance: { isNot: null } };
      case "AGENT_SCOLARITE":
        return { agent_scolarite: { isNot: null } };
      case "DIRECTEUR_PEDAGOGIQUE":
        return { directeur: { isNot: null } };
      case "PRESIDENT":
        return { president: { isNot: null } };
      case "SUPER_ADMIN":
        return { super_admin: { isNot: null } };
      default:
        return null;
    }
  }

  private getScope(personne: any) {
    if (personne.president?.universite) return personne.president.universite.nom_complet;
    if (personne.agent_finance?.Campus) return personne.agent_finance.Campus.nom;
    if (personne.agent_scolarite?.service) return personne.agent_scolarite.service.ecole?.nom;
    if (personne.professeur?.ecole) return personne.professeur.ecole.nom;
    if (personne.etudiant?.campus) return personne.etudiant.campus.nom;
    if (personne.directeur?.ecole) return personne.directeur.ecole.nom;
    return "Global";
  }

  private getScopeIds(personne: any, scolariteCampusByAgent: Map<number, number>) {
    return {
      universite_id: personne.president?.universite_id ?? null,
      campus_id:
        scolariteCampusByAgent.get(personne.agent_scolarite?.id_agent) ??
        personne.agent_finance?.campus_id ??
        personne.professeur?.campus_id ??
        personne.etudiant?.campus_id ??
        personne.directeur?.campus_id ??
        null,
      ecole_id:
        personne.agent_scolarite?.service?.ecole_id ??
        personne.professeur?.ecole_id ??
        personne.directeur?.ecole_id ??
        null,
      service_id: personne.agent_scolarite?.service_id ?? null,
    };
  }
}
