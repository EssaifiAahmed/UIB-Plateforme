import {
  Body,
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";
import { PrismaService } from "../../prisma/prisma.service";

@ApiTags("Finance")
@ApiBearerAuth()
@Controller("finance")
export class FinanceController {
  constructor(private readonly prisma: PrismaService) {}

  private readonly servicePeriodMonths: Record<string, number> = {
    "1_MOIS": 1,
    "3_MOIS": 3,
    "6_MOIS": 6,
    "ANNEE": 12,
  };

  private normalizeServicePaymentPeriod(value: any) {
    return Object.prototype.hasOwnProperty.call(this.servicePeriodMonths, value) ? value : "1_MOIS";
  }

  private normalizeLogementType(value: any) {
    return value === "INDIVIDUELLE" ? "INDIVIDUELLE" : "DOUBLE";
  }

  private getLogementTarif(type: any, tarifs: { internat: number; logement_double?: number; logement_individuelle?: number }) {
    const normalized = this.normalizeLogementType(type);
    return normalized === "INDIVIDUELLE"
      ? Number(tarifs.logement_individuelle ?? 18000)
      : Number(tarifs.logement_double ?? tarifs.internat ?? 9000);
  }

  private computeStudentServiceAmount(row: any, tarifs: { transport: number; internat: number; logement_double?: number; logement_individuelle?: number }) {
    const months = this.servicePeriodMonths[this.normalizeServicePaymentPeriod(row?.periode_paiement_services)] || 1;
    const total =
      (row?.transport_actif ? Number(tarifs.transport || 0) : 0) +
      (row?.internat_actif ? this.getLogementTarif(row?.type_logement, tarifs) : 0);
    return (total * months) / 12;
  }

  private normalizeServiceStartDate(value: any) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  private computeNextServicePaymentDate(row: any) {
    const startDate = this.normalizeServiceStartDate(row?.date_debut_service || row?.date_attribution);
    if (!startDate) return null;
    const months = this.servicePeriodMonths[this.normalizeServicePaymentPeriod(row?.periode_paiement_services)] || 1;
    const nextDate = new Date(startDate);
    nextDate.setMonth(nextDate.getMonth() + months);
    return nextDate.toISOString();
  }

  private computeServicePaymentEndDate(row: any) {
    const startDate = this.normalizeServiceStartDate(row?.date_debut_service || row?.date_attribution);
    if (!startDate) return null;
    const months = this.servicePeriodMonths[this.normalizeServicePaymentPeriod(row?.periode_paiement_services)] || 1;
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + (12 - months));
    return endDate.toISOString();
  }

  @Get("dossiers")
  @ApiOperation({ summary: "Récupérer tous les dossiers financiers" })
  @ApiResponse({ status: 200, description: "Liste des dossiers avec étudiants et paiements." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async getDossiers() {
    await this.ensurePaymentValidationColumns();
    try {
      await this.ensureFinancialDossiers();
    } catch (error: any) {
      console.error("Erreur initialisation dossiers financiers:", error?.message || error);
    }

    const currentYear = await this.getCurrentAcademicYear();
    const dossierInclude = {
      annee: { select: { libelle: true } },
      bourse: true,
      etudiant: {
        include: {
          personne: { select: { nom: true, prenom: true, cin: true } },
          campus: { select: { id_campus: true, nom: true, ville: true } },
          inscriptions: {
            where: currentYear ? { annee_id: currentYear.id_annee } : undefined,
            orderBy: { date_inscription: "desc" as const },
            take: 1,
            include: {
              niveau: true,
              filiere: {
                include: {
                  departement: {
                    include: {
                      ecole: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      paiements: { orderBy: { date_paiement: "desc" } },
    } as const;

    let data: any[] = await this.prisma.dossierFinancier.findMany({
      where: currentYear ? { annee_id: currentYear.id_annee } : undefined,
      orderBy: { id_dossier: "desc" },
      include: dossierInclude,
    });
    data = await Promise.all(data.map(async (dossier) => {
      try {
        return await this.ensureDossierHasAmounts(dossier, dossier.etudiant, dossierInclude);
      } catch (error: any) {
        console.error(`Erreur recalcul dossier financier #${dossier.id_dossier}:`, error?.message || error);
        return dossier;
      }
    }));

    const paymentIds = data.flatMap((d) => d.paiements.map((p: any) => Number(p.id_paiement))).filter(Boolean);
    let paymentExtras: any[] = [];
    if (paymentIds.length) {
      try {
        paymentExtras = await this.prisma.$queryRaw<any[]>`
          SELECT id_paiement, statut_validation, motif_validation, type_paiement
          FROM "Paiement"
          WHERE id_paiement = ANY(${paymentIds})
        `;
      } catch (error: any) {
        console.error("Erreur chargement statuts paiements:", error?.message || error);
      }
    }
    const extrasByPayment = new Map(paymentExtras.map((row) => [row.id_paiement, row]));
    let serviceAmountsByStudent = new Map<number, number>();
    try {
      serviceAmountsByStudent = await this.getStudentServiceAmountsMap(data.map((dossier) => Number(dossier.etudiant_id)));
    } catch (error: any) {
      console.error("Erreur chargement montants services etudiants:", error?.message || error);
    }

    return {
      data: data.map((dossier) => {
        const montantServices = serviceAmountsByStudent.get(dossier.etudiant_id) || 0;
        const montantNetScolarite = Number(dossier.montant_net || dossier.montant_total || 0);

        return {
          ...dossier,
          montant_scolarite_total: Number(dossier.montant_total || 0),
          montant_scolarite_net: montantNetScolarite,
          montant_services: montantServices,
          montant_services_a_payer: montantServices,
          montant_total_a_payer: montantNetScolarite,
          montant_total_general: montantNetScolarite + montantServices,
          paiements: dossier.paiements.map((p: any) => ({
            ...p,
            statut_validation: extrasByPayment.get(p.id_paiement)?.statut_validation || "VALIDE",
            motif_validation: extrasByPayment.get(p.id_paiement)?.motif_validation || null,
            type_paiement: extrasByPayment.get(p.id_paiement)?.type_paiement || "SCOLARITE",
          })),
        };
      }),
    };
  }

  @Get("dossiers/me")
  @ApiOperation({ summary: "Recuperer le dossier financier de l'etudiant connecte" })
  @ApiResponse({ status: 200, description: "Dossier financier courant de l'etudiant." })
  @Roles("SUPER_ADMIN", "ETUDIANT")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async getMyDossier(@Request() req: any) {
    await this.ensurePaymentValidationColumns();

    const etudiant = await this.prisma.etudiant.findFirst({
      where: this.buildCurrentStudentWhere(req.user),
      include: this.getStudentFinanceInclude(),
    });
    if (!etudiant) {
      return { data: null };
    }

    const dossierInclude = this.getStudentDossierInclude();
    const currentYear = await this.getCurrentAcademicYear();
    let dossier = await this.prisma.dossierFinancier.findFirst({
      where: {
        etudiant_id: etudiant.id_etudiant,
        ...(currentYear ? { annee_id: currentYear.id_annee } : {}),
      },
      orderBy: { id_dossier: "desc" },
      include: dossierInclude,
    });

    if (!dossier) {
      const createdDossier = await this.resolveCurrentFinancialDossierForStudent(etudiant);
      if (!createdDossier) return { data: null };

      dossier = await this.prisma.dossierFinancier.findFirst({
        where: { id_dossier: createdDossier.id_dossier },
        include: dossierInclude,
      });
    }
    if (!dossier) return { data: null };

    dossier = await this.ensureDossierHasAmounts(dossier, etudiant, dossierInclude);
    if (!dossier) return { data: null };

    const serviceAmountsByStudent = await this.getStudentServiceAmountsMap([dossier.etudiant_id]);
    const montantServices = serviceAmountsByStudent.get(dossier.etudiant_id) || 0;
    const montantNetScolarite = Number(dossier.montant_net || dossier.montant_total || 0);
    const paymentIds = dossier.paiements.map((p) => p.id_paiement);
    const paymentExtras = paymentIds.length
      ? await this.prisma.$queryRaw<any[]>`
          SELECT id_paiement, statut_validation, motif_validation, type_paiement
          FROM "Paiement"
          WHERE id_paiement = ANY(${paymentIds})
        `
      : [];
    const extrasByPayment = new Map(paymentExtras.map((row) => [row.id_paiement, row]));

    return {
      data: {
        ...dossier,
        montant_scolarite_total: Number(dossier.montant_total || 0),
        montant_scolarite_net: montantNetScolarite,
        montant_services: montantServices,
        montant_services_a_payer: montantServices,
        montant_total_a_payer: montantNetScolarite,
        montant_total_general: montantNetScolarite + montantServices,
        paiements: dossier.paiements.map((p) => ({
          ...p,
          statut_validation: extrasByPayment.get(p.id_paiement)?.statut_validation || "VALIDE",
          motif_validation: extrasByPayment.get(p.id_paiement)?.motif_validation || null,
          type_paiement: extrasByPayment.get(p.id_paiement)?.type_paiement || "SCOLARITE",
        })),
      },
    };
  }

  @Post("paiements-virement")
  @ApiOperation({ summary: "Soumettre un reçu de virement depuis l'espace étudiant" })
  @ApiResponse({ status: 201, description: "Paiement soumis pour validation finance." })
  @Roles("SUPER_ADMIN", "ETUDIANT")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async submitStudentTransfer(@Request() req: any, @Body() body: any) {
    await this.ensurePaymentValidationColumns();
    const montant = Number(body.montant);
    if (!montant || montant <= 0 || !body.recu_url) {
      throw new BadRequestException("Montant et reçu PDF requis.");
    }

    const etudiant = await this.prisma.etudiant.findFirst({
      where: this.buildCurrentStudentWhere(req.user),
      include: this.getStudentFinanceInclude(),
    });
    if (!etudiant) {
      throw new BadRequestException("Profil étudiant introuvable.");
    }

    const dossier = await this.resolveCurrentFinancialDossierForStudent(etudiant);
    if (!dossier) {
      throw new BadRequestException("Dossier financier introuvable. Rechargez la page des paiements puis réessayez.");
    }

    const agent = await this.prisma.agentFinance.findFirst({ select: { id_agent_fin: true } });
    if (!agent) {
      throw new BadRequestException("Aucun agent finance configuré.");
    }

    const reference = body.reference || `VIR-${Date.now()}`;
    const requestedPaymentType = String(body.type_paiement || "SCOLARITE").toUpperCase();
    const typePaiement = ["SCOLARITE", "INTERNAT", "TRANSPORT", "INTERNAT_TRANSPORT"].includes(requestedPaymentType)
      ? requestedPaymentType
      : "SCOLARITE";
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('Paiement:id_paiement'))`;
        await tx.$executeRaw`
          SELECT setval(
            pg_get_serial_sequence('"Paiement"', 'id_paiement'),
            COALESCE((SELECT MAX(id_paiement) FROM "Paiement"), 0) + 1,
            false
          )
        `;
        const [created] = await tx.$queryRaw<any[]>`
          INSERT INTO "Paiement"
            (dossier_id, agent_finance_id, montant, mode_paiement, reference, recu_url, statut_validation, type_paiement)
          VALUES
            (${dossier.id_dossier}, ${agent.id_agent_fin}, ${montant}, 'VIREMENT', ${reference}, ${body.recu_url}, 'EN_ATTENTE', ${typePaiement})
          RETURNING *
        `;
        return created;
      });
    } catch (error: any) {
      console.error("Erreur soumission virement étudiant:", error?.message || error);
      throw new BadRequestException("Impossible d'enregistrer le virement. Vérifiez le dossier financier et réessayez.");
    }
  }

  @Patch("paiements/:id/validation")
  @ApiOperation({ summary: "Valider ou refuser un paiement soumis avec preuve" })
  @ApiResponse({ status: 200, description: "Validation du paiement mise à jour." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async validatePayment(@Param("id", ParseIntPipe) id: number, @Body() body: any) {
    await this.ensurePaymentValidationColumns();
    const statut = body.statut === "REFUSE" ? "REFUSE" : "VALIDE";
    const montant = body.montant !== undefined ? Number(body.montant) : null;
    if (montant !== null && (!montant || montant <= 0)) {
      throw new BadRequestException("Montant valide requis.");
    }

    const [current] = await this.prisma.$queryRaw<any[]>`
      SELECT p.reference, p.type_paiement, df.etudiant_id
      FROM "Paiement" p
      JOIN "DossierFinancier" df ON df.id_dossier = p.dossier_id
      WHERE p.id_paiement = ${id}
    `;
    if (!current) throw new BadRequestException(`Paiement #${id} introuvable.`);

    let typePaiement = String(current.type_paiement || "SCOLARITE").toUpperCase();
    if (String(current.reference || "").toUpperCase().startsWith("SERVICE-") && typePaiement === "SCOLARITE") {
      typePaiement = await this.resolveStudentServicePaymentType(Number(current.etudiant_id));
    }

    const [updated] = await this.prisma.$queryRaw<any[]>`
      UPDATE "Paiement"
      SET
        statut_validation = ${statut},
        motif_validation = ${body.motif || null},
        montant = COALESCE(${montant}, montant),
        type_paiement = ${typePaiement}
      WHERE id_paiement = ${id}
      RETURNING *
    `;

    if (statut === "VALIDE" && typePaiement !== "SCOLARITE") {
      await this.markStudentServicesPaid(Number(current.etudiant_id));
    }
    await this.refreshDossierStatus(updated.dossier_id);
    return updated;
  }

  @Get("factures")
  @ApiOperation({ summary: "Lister les factures finance" })
  @ApiResponse({ status: 200, description: "Liste des factures." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async getFactures() {
    const hasDedicatedTable = await this.ensureFinanceInvoicesTable();

    const rows = hasDedicatedTable
      ? await this.prisma.$queryRaw<any[]>`
        SELECT
          f.id_facture, f.numero_facture, f.reference, f.dossier_id, f.paiement_id,
          f.montant, f.type_paiement, f.mode_reglement, f.date_facture, f.statut,
          e.id_etudiant, e.code_apogee, p.nom, p.prenom, p.cin,
          c.id_campus, c.nom AS campus, c.ville AS campus_ville,
          ec.id_ecole, ec.nom AS ecole,
          fil.id_filiere, fil.nom AS filiere, fil.type AS type_formation,
          niv.code AS niveau,
          b.taux AS taux_bourse
        FROM "FactureFinance" f
        JOIN "DossierFinancier" df ON df.id_dossier = f.dossier_id
        JOIN "Etudiant" e ON e.id_etudiant = df.etudiant_id
        JOIN "Personne" p ON p.id_personne = e.personne_id
        LEFT JOIN "Campus" c ON c.id_campus = e.campus_id
        LEFT JOIN "Bourse" b ON b.id_bourse = df.bourse_id
        LEFT JOIN LATERAL (
          SELECT ia.filiere_id, ia.niveau_id
          FROM "InscriptionAnnuelle" ia
          WHERE ia.etudiant_id = e.id_etudiant
          ORDER BY ia.date_inscription DESC
          LIMIT 1
        ) ia ON true
        LEFT JOIN "Filiere" fil ON fil.id_filiere = ia.filiere_id
        LEFT JOIN "Departement" dep ON dep.id_departement = fil.departement_id
        LEFT JOIN "Ecole" ec ON ec.id_ecole = dep.ecole_id
        LEFT JOIN "NiveauEtude" niv ON niv.id_niveau = ia.niveau_id
        ORDER BY f.date_facture DESC, f.id_facture DESC
      `
      : await this.prisma.$queryRaw<any[]>`
        SELECT
          al.id_audit AS id_facture,
          payload->>'numero_facture' AS numero_facture,
          payload->>'reference' AS reference,
          al.entite_id AS dossier_id,
          NULLIF(payload->>'paiement_id', '')::integer AS paiement_id,
          COALESCE((payload->>'montant')::numeric, 0) AS montant,
          COALESCE(payload->>'type_paiement', 'Scolarité') AS type_paiement,
          COALESCE(payload->>'mode_reglement', 'CASH') AS mode_reglement,
          al.date_action AS date_facture,
          COALESCE(payload->>'statut', 'EMISE') AS statut,
          e.id_etudiant, e.code_apogee, p.nom, p.prenom, p.cin,
          c.id_campus, c.nom AS campus, c.ville AS campus_ville,
          ec.id_ecole, ec.nom AS ecole,
          fil.id_filiere, fil.nom AS filiere, fil.type AS type_formation,
          niv.code AS niveau,
          b.taux AS taux_bourse
        FROM "AuditLog" al
        JOIN LATERAL (SELECT al.nouvelle_valeur::jsonb AS payload) invoice ON true
        JOIN "DossierFinancier" df ON df.id_dossier = al.entite_id
        JOIN "Etudiant" e ON e.id_etudiant = df.etudiant_id
        JOIN "Personne" p ON p.id_personne = e.personne_id
        LEFT JOIN "Campus" c ON c.id_campus = e.campus_id
        LEFT JOIN "Bourse" b ON b.id_bourse = df.bourse_id
        LEFT JOIN LATERAL (
          SELECT ia.filiere_id, ia.niveau_id
          FROM "InscriptionAnnuelle" ia
          WHERE ia.etudiant_id = e.id_etudiant
          ORDER BY ia.date_inscription DESC
          LIMIT 1
        ) ia ON true
        LEFT JOIN "Filiere" fil ON fil.id_filiere = ia.filiere_id
        LEFT JOIN "Departement" dep ON dep.id_departement = fil.departement_id
        LEFT JOIN "Ecole" ec ON ec.id_ecole = dep.ecole_id
        LEFT JOIN "NiveauEtude" niv ON niv.id_niveau = ia.niveau_id
        WHERE al.entite = 'FactureFinance'
          AND al.action = 'CREATE'
        ORDER BY al.date_action DESC, al.id_audit DESC
      `;
    return { data: rows.map((row) => ({ ...row, montant: Number(row.montant), taux_bourse: row.taux_bourse === null ? null : Number(row.taux_bourse) })) };
  }

  @Post("factures")
  @ApiOperation({ summary: "Créer une facture finance" })
  @ApiResponse({ status: 201, description: "Facture créée." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async createFacture(@Body() body: any) {
    const dossierId = Number(body.dossier_id);
    const montant = Number(body.montant);
    if (!dossierId || !montant || montant <= 0) {
      throw new BadRequestException("Dossier et montant valides requis.");
    }

    const hasDedicatedTable = await this.ensureFinanceInvoicesTable();
    const numero = `FAC-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
    const reference = body.reference || `REC-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
    const payload = {
      numero_facture: numero,
      reference,
      dossier_id: dossierId,
      paiement_id: body.paiement_id ? Number(body.paiement_id) : null,
      montant,
      type_paiement: body.type_paiement || "Scolarité",
      mode_reglement: body.mode_reglement || "CASH",
      statut: body.statut || "EMISE",
    };
    const [created] = hasDedicatedTable
      ? await this.prisma.$queryRaw<any[]>`
        INSERT INTO "FactureFinance"
          (numero_facture, reference, dossier_id, paiement_id, montant, type_paiement, mode_reglement, statut)
        VALUES
          (${numero}, ${reference}, ${dossierId}, ${body.paiement_id ? Number(body.paiement_id) : null},
          ${montant}, ${body.type_paiement || "Scolarité"}, ${body.mode_reglement || "CASH"}, ${body.statut || "EMISE"})
        RETURNING *
      `
      : await this.prisma.$queryRaw<any[]>`
        INSERT INTO "AuditLog" (compte_id, action, entite, entite_id, ancienne_valeur, nouvelle_valeur, date_action, adresse_ip)
        VALUES (null, 'CREATE', 'FactureFinance', ${dossierId}, null, ${JSON.stringify(payload)}, now(), null)
        RETURNING
          id_audit AS id_facture,
          ${numero}::text AS numero_facture,
          ${reference}::text AS reference,
          ${dossierId}::integer AS dossier_id,
          ${payload.paiement_id}::integer AS paiement_id,
          ${montant}::numeric AS montant,
          ${payload.type_paiement}::text AS type_paiement,
          ${payload.mode_reglement}::text AS mode_reglement,
          date_action AS date_facture,
          ${payload.statut}::text AS statut
      `;
    return { ...created, montant: Number(created.montant) };
  }

  @Patch("factures/:id")
  @ApiOperation({ summary: "Modifier une facture finance" })
  @ApiResponse({ status: 400, description: "Une facture generee est verrouillee." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async updateFacture(@Param("id", ParseIntPipe) id: number) {
    throw new BadRequestException(
      `Facture #${id} deja generee: modification interdite. Telechargement uniquement.`,
    );
  }

  @Delete("factures/:id")
  @ApiOperation({ summary: "Supprimer une facture finance" })
  @ApiResponse({ status: 400, description: "Une facture generee est verrouillee." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async deleteFacture(@Param("id", ParseIntPipe) id: number) {
    throw new BadRequestException(
      `Facture #${id} deja generee: suppression interdite. Telechargement uniquement.`,
    );
  }

  @Get("services-etudiants")
  @ApiOperation({ summary: "Lister les services étudiants attribués par la finance" })
  @ApiResponse({ status: 200, description: "Liste des étudiants avec service transport/internat." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async getServicesEtudiants() {
    const hasDedicatedTable = await this.ensureStudentServicesTable();
    const tarifs = await this.getStudentServiceTarifs();

    const rows = hasDedicatedTable
      ? await this.prisma.$queryRaw<any[]>`
        SELECT
          e.id_etudiant, e.code_apogee, p.nom, p.prenom, p.email_academique, p.telephone,
          fil.nom AS filiere, niv.code AS niveau,
          COALESCE(s.service, 'AUCUN') AS service,
          COALESCE(s.transport_actif, false) AS transport_actif,
          COALESCE(s.internat_actif, false) AS internat_actif,
          COALESCE(s.montant_transport, ${tarifs.transport}) AS montant_transport,
          COALESCE(s.montant_internat, ${tarifs.internat}) AS montant_internat,
          COALESCE(s.type_logement, 'DOUBLE') AS type_logement,
          COALESCE(s.periode_paiement_services, '1_MOIS') AS periode_paiement_services,
          COALESCE(s.statut_paiement, 'A_PAYER') AS statut_paiement,
          COALESCE(s.date_debut_service, s.date_attribution) AS date_debut_service,
          s.date_attribution, s.updated_at
        FROM "Etudiant" e
        JOIN "Personne" p ON p.id_personne = e.personne_id
        LEFT JOIN "ServiceEtudiantFinance" s ON s.etudiant_id = e.id_etudiant
        LEFT JOIN LATERAL (
          SELECT ia.filiere_id, ia.niveau_id
          FROM "InscriptionAnnuelle" ia
          WHERE ia.etudiant_id = e.id_etudiant
          ORDER BY ia.date_inscription DESC
          LIMIT 1
        ) ia ON true
        LEFT JOIN "Filiere" fil ON fil.id_filiere = ia.filiere_id
        LEFT JOIN "NiveauEtude" niv ON niv.id_niveau = ia.niveau_id
        ORDER BY p.nom ASC, p.prenom ASC
      `
      : await this.prisma.$queryRaw<any[]>`
        SELECT
          e.id_etudiant, e.code_apogee, p.nom, p.prenom, p.email_academique, p.telephone,
          fil.nom AS filiere, niv.code AS niveau,
          COALESCE(svc.payload->>'service', 'AUCUN') AS service,
          COALESCE((svc.payload->>'transport_actif')::boolean, false) AS transport_actif,
          COALESCE((svc.payload->>'internat_actif')::boolean, false) AS internat_actif,
          COALESCE((svc.payload->>'montant_transport')::numeric, ${tarifs.transport}) AS montant_transport,
          COALESCE((svc.payload->>'montant_internat')::numeric, ${tarifs.internat}) AS montant_internat,
          COALESCE(svc.payload->>'type_logement', 'DOUBLE') AS type_logement,
          COALESCE(svc.payload->>'periode_paiement_services', '1_MOIS') AS periode_paiement_services,
          COALESCE(svc.payload->>'statut_paiement', 'A_PAYER') AS statut_paiement,
          COALESCE(NULLIF(svc.payload->>'date_debut_service', ''), svc.date_action::text) AS date_debut_service,
          svc.date_action AS date_attribution,
          svc.date_action AS updated_at
        FROM "Etudiant" e
        JOIN "Personne" p ON p.id_personne = e.personne_id
        LEFT JOIN LATERAL (
          SELECT ia.filiere_id, ia.niveau_id
          FROM "InscriptionAnnuelle" ia
          WHERE ia.etudiant_id = e.id_etudiant
          ORDER BY ia.date_inscription DESC
          LIMIT 1
        ) ia ON true
        LEFT JOIN LATERAL (
          SELECT al.nouvelle_valeur::jsonb AS payload, al.date_action
          FROM "AuditLog" al
          WHERE al.entite = 'ServiceEtudiantFinance'
            AND al.action = 'UPSERT'
            AND al.entite_id = e.id_etudiant
          ORDER BY al.date_action DESC, al.id_audit DESC
          LIMIT 1
        ) svc ON true
        LEFT JOIN "Filiere" fil ON fil.id_filiere = ia.filiere_id
        LEFT JOIN "NiveauEtude" niv ON niv.id_niveau = ia.niveau_id
        ORDER BY p.nom ASC, p.prenom ASC
      `;
    return {
      tarifs,
      data: rows.map((row) => ({
        ...row,
        montant_transport: Number(tarifs.transport || 0),
        type_logement: this.normalizeLogementType(row.type_logement),
        montant_internat: this.getLogementTarif(row.type_logement, tarifs),
        periode_paiement_services: this.normalizeServicePaymentPeriod(row.periode_paiement_services),
        montant_total_services: this.computeStudentServiceAmount(row, tarifs),
        date_debut_service: row.date_debut_service || null,
        date_prochain_paiement_service: this.computeNextServicePaymentDate(row),
        date_fin_paiement_service: this.computeServicePaymentEndDate(row),
      })),
    };
  }

  @Get("services-etudiants/me")
  @ApiOperation({ summary: "Récupérer les services payants de l'étudiant connecté" })
  @ApiResponse({ status: 200, description: "Services transport/internat attribués à l'étudiant." })
  @Roles("SUPER_ADMIN", "ETUDIANT")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async getMyServicesEtudiants(@Request() req: any) {
    const etudiant = await this.prisma.etudiant.findFirst({
      where: this.buildCurrentStudentWhere(req.user),
      include: this.getStudentFinanceInclude(),
    });
    if (!etudiant) return { data: null };

    const tarifs = await this.getStudentServiceTarifs();
    const hasDedicatedTable = await this.ensureStudentServicesTable();
    const [row] = hasDedicatedTable
      ? await this.prisma.$queryRaw<any[]>`
        SELECT
          e.id_etudiant, e.code_apogee, p.nom, p.prenom,
          fil.nom AS filiere, niv.code AS niveau,
          COALESCE(s.service, 'AUCUN') AS service,
          COALESCE(s.transport_actif, false) AS transport_actif,
          COALESCE(s.internat_actif, false) AS internat_actif,
          COALESCE(s.montant_transport, ${tarifs.transport}) AS montant_transport,
          COALESCE(s.montant_internat, ${tarifs.internat}) AS montant_internat,
          COALESCE(s.type_logement, 'DOUBLE') AS type_logement,
          COALESCE(s.periode_paiement_services, '1_MOIS') AS periode_paiement_services,
          COALESCE(s.statut_paiement, 'A_PAYER') AS statut_paiement,
          COALESCE(s.date_debut_service, s.date_attribution) AS date_debut_service,
          s.date_attribution, s.updated_at
        FROM "Etudiant" e
        JOIN "Personne" p ON p.id_personne = e.personne_id
        LEFT JOIN "ServiceEtudiantFinance" s ON s.etudiant_id = e.id_etudiant
        LEFT JOIN LATERAL (
          SELECT ia.filiere_id, ia.niveau_id
          FROM "InscriptionAnnuelle" ia
          WHERE ia.etudiant_id = e.id_etudiant
          ORDER BY ia.date_inscription DESC
          LIMIT 1
        ) ia ON true
        LEFT JOIN "Filiere" fil ON fil.id_filiere = ia.filiere_id
        LEFT JOIN "NiveauEtude" niv ON niv.id_niveau = ia.niveau_id
        WHERE e.id_etudiant = ${etudiant.id_etudiant}
      `
      : await this.prisma.$queryRaw<any[]>`
        SELECT
          e.id_etudiant, e.code_apogee, p.nom, p.prenom,
          fil.nom AS filiere, niv.code AS niveau,
          COALESCE(svc.payload->>'service', 'AUCUN') AS service,
          COALESCE((svc.payload->>'transport_actif')::boolean, false) AS transport_actif,
          COALESCE((svc.payload->>'internat_actif')::boolean, false) AS internat_actif,
          COALESCE((svc.payload->>'montant_transport')::numeric, ${tarifs.transport}) AS montant_transport,
          COALESCE((svc.payload->>'montant_internat')::numeric, ${tarifs.internat}) AS montant_internat,
          COALESCE(svc.payload->>'type_logement', 'DOUBLE') AS type_logement,
          COALESCE(svc.payload->>'periode_paiement_services', '1_MOIS') AS periode_paiement_services,
          COALESCE(svc.payload->>'statut_paiement', 'A_PAYER') AS statut_paiement,
          COALESCE(NULLIF(svc.payload->>'date_debut_service', ''), svc.date_action::text) AS date_debut_service,
          svc.date_action AS date_attribution,
          svc.date_action AS updated_at
        FROM "Etudiant" e
        JOIN "Personne" p ON p.id_personne = e.personne_id
        LEFT JOIN LATERAL (
          SELECT ia.filiere_id, ia.niveau_id
          FROM "InscriptionAnnuelle" ia
          WHERE ia.etudiant_id = e.id_etudiant
          ORDER BY ia.date_inscription DESC
          LIMIT 1
        ) ia ON true
        LEFT JOIN LATERAL (
          SELECT al.nouvelle_valeur::jsonb AS payload, al.date_action
          FROM "AuditLog" al
          WHERE al.entite = 'ServiceEtudiantFinance'
            AND al.action = 'UPSERT'
            AND al.entite_id = e.id_etudiant
          ORDER BY al.date_action DESC, al.id_audit DESC
          LIMIT 1
        ) svc ON true
        LEFT JOIN "Filiere" fil ON fil.id_filiere = ia.filiere_id
        LEFT JOIN "NiveauEtude" niv ON niv.id_niveau = ia.niveau_id
        WHERE e.id_etudiant = ${etudiant.id_etudiant}
      `;

    const serviceRow = row || {
      id_etudiant: etudiant.id_etudiant,
      service: "AUCUN",
      transport_actif: false,
      internat_actif: false,
      montant_transport: tarifs.transport,
      montant_internat: tarifs.internat,
      type_logement: "DOUBLE",
      periode_paiement_services: "1_MOIS",
      date_debut_service: null,
      statut_paiement: "PAYE",
    };

    return {
      tarifs,
      data: {
        ...serviceRow,
        montant_transport: Number(tarifs.transport || 0),
        type_logement: this.normalizeLogementType(serviceRow.type_logement),
        montant_internat: this.getLogementTarif(serviceRow.type_logement, tarifs),
        periode_paiement_services: this.normalizeServicePaymentPeriod(serviceRow.periode_paiement_services),
        montant_total_services: this.computeStudentServiceAmount(serviceRow, tarifs),
        date_debut_service: serviceRow.date_debut_service || null,
        date_prochain_paiement_service: this.computeNextServicePaymentDate(serviceRow),
        date_fin_paiement_service: this.computeServicePaymentEndDate(serviceRow),
      },
    };
  }

  @Get("services-etudiants/tarifs")
  @ApiOperation({ summary: "Récupérer les tarifs globaux des services étudiants" })
  @ApiResponse({ status: 200, description: "Tarifs transport et internat." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async getServiceTarifs() {
    return { data: await this.getStudentServiceTarifs() };
  }

  @Patch("services-etudiants/tarifs")
  @ApiOperation({ summary: "Modifier les tarifs globaux transport/internat" })
  @ApiResponse({ status: 200, description: "Tarifs modifiés et propagés aux services actifs." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async updateServiceTarifs(@Body() body: any) {
    const montantTransport = Math.max(0, Number(body.montant_transport ?? 3000));
    const montantLogementDouble = Math.max(0, Number(body.montant_logement_double ?? body.montant_internat ?? 750) * 12);
    const montantLogementIndividuelle = Math.max(0, Number(body.montant_logement_individuelle ?? 1500) * 12);
    const hasTarifTable = await this.ensureStudentServiceTarifsTable();

    if (hasTarifTable) {
      await this.prisma.$executeRaw`
        INSERT INTO "ServiceEtudiantTarif" (service, montant, updated_at)
        VALUES
          ('TRANSPORT', ${montantTransport}, now()),
          ('INTERNAT', ${montantLogementDouble}, now()),
          ('LOGEMENT_DOUBLE', ${montantLogementDouble}, now()),
          ('LOGEMENT_INDIVIDUELLE', ${montantLogementIndividuelle}, now())
        ON CONFLICT (service)
        DO UPDATE SET montant = EXCLUDED.montant, updated_at = now()
      `;
    } else {
      await this.prisma.$executeRaw`
        INSERT INTO "AuditLog" (compte_id, action, entite, entite_id, ancienne_valeur, nouvelle_valeur, date_action, adresse_ip)
        VALUES (
          null,
          'UPSERT',
          'ServiceEtudiantTarif',
          1,
          null,
          ${JSON.stringify({
            transport: montantTransport,
            internat: montantLogementDouble,
            logement_double: montantLogementDouble,
            logement_individuelle: montantLogementIndividuelle,
          })},
          now(),
          null
        )
      `;
    }

    if (await this.ensureStudentServicesTable()) {
      await this.prisma.$executeRaw`
        UPDATE "ServiceEtudiantFinance"
        SET
          montant_transport = CASE WHEN transport_actif THEN ${montantTransport} ELSE montant_transport END,
          montant_internat = CASE
            WHEN internat_actif AND COALESCE(type_logement, 'DOUBLE') = 'INDIVIDUELLE' THEN ${montantLogementIndividuelle}
            WHEN internat_actif THEN ${montantLogementDouble}
            ELSE montant_internat
          END,
          updated_at = now()
      `;
    }

    await this.refreshAllDossierStatuses();

    return {
      data: {
        transport: montantTransport,
        internat: montantLogementDouble,
        logement_double: montantLogementDouble,
        logement_individuelle: montantLogementIndividuelle,
      },
    };
  }

  @Patch("services-etudiants/:etudiantId")
  @ApiOperation({ summary: "Attribuer transport et/ou internat payants à un étudiant" })
  @ApiResponse({ status: 200, description: "Service étudiant mis à jour." })
  @Roles("SUPER_ADMIN", "AGENT_FINANCE")
  @UseGuards(JwtAuthGuard, RolesGuard)
  async updateServiceEtudiant(@Param("etudiantId", ParseIntPipe) etudiantId: number, @Body() body: any) {
    const hasDedicatedTable = await this.ensureStudentServicesTable();
    const tarifs = await this.getStudentServiceTarifs();

    const legacyService = ["TRANSPORT", "INTERNAT"].includes(body.service) ? body.service : null;
    const transportActif = body.transport_actif !== undefined ? Boolean(body.transport_actif) : legacyService === "TRANSPORT";
    const internatActif = body.internat_actif !== undefined ? Boolean(body.internat_actif) : legacyService === "INTERNAT";
    const typeLogement = this.normalizeLogementType(body.type_logement);
    const montantTransport = transportActif ? tarifs.transport : 0;
    const montantInternat = internatActif ? this.getLogementTarif(typeLogement, tarifs) : 0;
    const service = transportActif && internatActif ? "TRANSPORT_INTERNAT" : transportActif ? "TRANSPORT" : internatActif ? "INTERNAT" : "AUCUN";
    const periodePaiementServices = this.normalizeServicePaymentPeriod(body.periode_paiement_services);
    const dateDebutService = service === "AUCUN" ? null : (this.normalizeServiceStartDate(body.date_debut_service) || new Date());
    const statutPaiement = ["PAYE", "A_PAYER"].includes(body.statut_paiement) ? body.statut_paiement : montantTransport + montantInternat > 0 ? "A_PAYER" : "PAYE";

    const payload = {
      etudiant_id: etudiantId,
      service,
      transport_actif: transportActif,
      internat_actif: internatActif,
      montant_transport: montantTransport,
      montant_internat: montantInternat,
      type_logement: typeLogement,
      periode_paiement_services: periodePaiementServices,
      date_debut_service: dateDebutService?.toISOString() || null,
      statut_paiement: statutPaiement,
    };

    const [row] = hasDedicatedTable
      ? await this.prisma.$queryRaw<any[]>`
        INSERT INTO "ServiceEtudiantFinance"
          (etudiant_id, service, transport_actif, internat_actif, montant_transport, montant_internat, type_logement, periode_paiement_services, date_debut_service, statut_paiement, date_attribution, updated_at)
        VALUES
          (${etudiantId}, ${service}, ${transportActif}, ${internatActif}, ${montantTransport}, ${montantInternat}, ${typeLogement}, ${periodePaiementServices}, ${dateDebutService}, ${statutPaiement}, ${service === "AUCUN" ? null : new Date()}, now())
        ON CONFLICT (etudiant_id)
        DO UPDATE SET
          service = EXCLUDED.service,
          transport_actif = EXCLUDED.transport_actif,
          internat_actif = EXCLUDED.internat_actif,
          montant_transport = EXCLUDED.montant_transport,
          montant_internat = EXCLUDED.montant_internat,
          type_logement = EXCLUDED.type_logement,
          periode_paiement_services = EXCLUDED.periode_paiement_services,
          date_debut_service = EXCLUDED.date_debut_service,
          statut_paiement = EXCLUDED.statut_paiement,
          date_attribution = EXCLUDED.date_attribution,
          updated_at = now()
        RETURNING *
      `
      : await this.prisma.$queryRaw<any[]>`
        INSERT INTO "AuditLog" (compte_id, action, entite, entite_id, ancienne_valeur, nouvelle_valeur, date_action, adresse_ip)
        VALUES (null, 'UPSERT', 'ServiceEtudiantFinance', ${etudiantId}, null, ${JSON.stringify(payload)}, now(), null)
        RETURNING
          ${etudiantId}::integer AS etudiant_id,
          ${service}::text AS service,
          ${transportActif}::boolean AS transport_actif,
          ${internatActif}::boolean AS internat_actif,
          ${montantTransport}::numeric AS montant_transport,
          ${montantInternat}::numeric AS montant_internat,
          ${typeLogement}::text AS type_logement,
          ${periodePaiementServices}::text AS periode_paiement_services,
          ${dateDebutService}::timestamp AS date_debut_service,
          ${statutPaiement}::text AS statut_paiement
      `;

    await this.refreshLatestDossierStatusForStudent(etudiantId);

    return {
      ...row,
      montant_transport: tarifs.transport,
      montant_internat: this.getLogementTarif(typeLogement, tarifs),
      type_logement: typeLogement,
      periode_paiement_services: periodePaiementServices,
      date_debut_service: payload.date_debut_service,
      date_prochain_paiement_service: this.computeNextServicePaymentDate(payload),
      date_fin_paiement_service: this.computeServicePaymentEndDate(payload),
      montant_total_services: this.computeStudentServiceAmount(payload, tarifs),
    };
  }

  private async ensureFinanceInvoicesTable(): Promise<boolean> {
    const existing = await this.prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'FactureFinance'
      ) AS "exists"
    `;
    if (existing[0]?.exists) {
      await this.prisma.$executeRaw`
        ALTER TABLE "ServiceEtudiantFinance"
          ADD COLUMN IF NOT EXISTS periode_paiement_services TEXT NOT NULL DEFAULT '1_MOIS',
          ADD COLUMN IF NOT EXISTS date_debut_service TIMESTAMP
      `;
      return true;
    }

    try {
      await this.prisma.$executeRaw`
        CREATE TABLE IF NOT EXISTS "FactureFinance" (
          id_facture SERIAL PRIMARY KEY,
          numero_facture TEXT NOT NULL UNIQUE,
          reference TEXT NOT NULL,
          dossier_id INTEGER NOT NULL REFERENCES "DossierFinancier"(id_dossier) ON DELETE CASCADE,
          paiement_id INTEGER REFERENCES "Paiement"(id_paiement) ON DELETE SET NULL,
          montant NUMERIC(12, 2) NOT NULL,
          type_paiement TEXT NOT NULL DEFAULT 'Scolarité',
          mode_reglement TEXT NOT NULL DEFAULT 'CASH',
          date_facture TIMESTAMP NOT NULL DEFAULT now(),
          statut TEXT NOT NULL DEFAULT 'EMISE'
        )
      `;
      return true;
    } catch {
      return false;
    }
  }

  private async ensureStudentServicesTable(): Promise<boolean> {
    const existing = await this.prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'ServiceEtudiantFinance'
      ) AS "exists"
    `;
    if (existing[0]?.exists) {
      try {
        await this.prisma.$executeRaw`
          ALTER TABLE "ServiceEtudiantFinance"
            ADD COLUMN IF NOT EXISTS type_logement TEXT NOT NULL DEFAULT 'DOUBLE',
            ADD COLUMN IF NOT EXISTS periode_paiement_services TEXT NOT NULL DEFAULT '1_MOIS',
            ADD COLUMN IF NOT EXISTS statut_paiement TEXT NOT NULL DEFAULT 'A_PAYER',
            ADD COLUMN IF NOT EXISTS date_attribution TIMESTAMP,
            ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT now()
        `;
      } catch {
        return false;
      }
      return true;
    }

    try {
      await this.prisma.$executeRaw`
        CREATE TABLE IF NOT EXISTS "ServiceEtudiantFinance" (
          id_service SERIAL PRIMARY KEY,
          etudiant_id INTEGER NOT NULL UNIQUE REFERENCES "Etudiant"(id_etudiant) ON DELETE CASCADE,
          service TEXT NOT NULL DEFAULT 'AUCUN',
          transport_actif BOOLEAN NOT NULL DEFAULT false,
          internat_actif BOOLEAN NOT NULL DEFAULT false,
          montant_transport NUMERIC(12, 2) NOT NULL DEFAULT 0,
          montant_internat NUMERIC(12, 2) NOT NULL DEFAULT 0,
          type_logement TEXT NOT NULL DEFAULT 'DOUBLE',
          periode_paiement_services TEXT NOT NULL DEFAULT '1_MOIS',
          date_debut_service TIMESTAMP,
          statut_paiement TEXT NOT NULL DEFAULT 'A_PAYER',
          date_attribution TIMESTAMP,
          created_at TIMESTAMP NOT NULL DEFAULT now(),
          updated_at TIMESTAMP NOT NULL DEFAULT now()
        )
      `;
      return true;
    } catch {
      return false;
    }
  }

  private async ensureStudentServiceTarifsTable(): Promise<boolean> {
    const existing = await this.prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'ServiceEtudiantTarif'
      ) AS "exists"
    `;
    if (!existing[0]?.exists) {
      try {
        await this.prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "ServiceEtudiantTarif" (
            id_tarif SERIAL PRIMARY KEY,
            service TEXT NOT NULL UNIQUE,
            montant NUMERIC(12, 2) NOT NULL DEFAULT 3000,
            created_at TIMESTAMP NOT NULL DEFAULT now(),
            updated_at TIMESTAMP NOT NULL DEFAULT now()
          )
        `);
      } catch {
        return false;
      }
    }

    await this.prisma.$executeRaw`
      INSERT INTO "ServiceEtudiantTarif" (service, montant, updated_at)
      VALUES
        ('TRANSPORT', 3000, now()),
        ('INTERNAT', 9000, now()),
        ('LOGEMENT_DOUBLE', 9000, now()),
        ('LOGEMENT_INDIVIDUELLE', 18000, now())
      ON CONFLICT (service) DO NOTHING
    `;
    return true;
  }

  private async ensurePaymentValidationColumns() {
    await this.prisma.$executeRaw`
      ALTER TABLE "Paiement"
        ADD COLUMN IF NOT EXISTS statut_validation TEXT NOT NULL DEFAULT 'VALIDE',
        ADD COLUMN IF NOT EXISTS motif_validation TEXT,
        ADD COLUMN IF NOT EXISTS type_paiement TEXT NOT NULL DEFAULT 'SCOLARITE'
    `;
  }

  private async resolveStudentServicePaymentType(etudiantId: number) {
    const hasDedicatedTable = await this.ensureStudentServicesTable();
    let service: any = null;
    if (hasDedicatedTable) {
      [service] = await this.prisma.$queryRaw<any[]>`
        SELECT transport_actif, internat_actif
        FROM "ServiceEtudiantFinance"
        WHERE etudiant_id = ${etudiantId}
      `;
    } else {
      const [audit] = await this.prisma.$queryRaw<any[]>`
        SELECT nouvelle_valeur::jsonb AS payload
        FROM "AuditLog"
        WHERE entite = 'ServiceEtudiantFinance' AND action = 'UPSERT' AND entite_id = ${etudiantId}
        ORDER BY date_action DESC, id_audit DESC
        LIMIT 1
      `;
      service = audit?.payload;
    }
    if (service?.transport_actif && service?.internat_actif) return "INTERNAT_TRANSPORT";
    if (service?.internat_actif) return "INTERNAT";
    if (service?.transport_actif) return "TRANSPORT";
    return "SCOLARITE";
  }

  private async markStudentServicesPaid(etudiantId: number) {
    if (await this.ensureStudentServicesTable()) {
      await this.prisma.$executeRaw`
        UPDATE "ServiceEtudiantFinance"
        SET statut_paiement = 'PAYE', updated_at = now()
        WHERE etudiant_id = ${etudiantId}
      `;
      return;
    }

    const [audit] = await this.prisma.$queryRaw<any[]>`
      SELECT nouvelle_valeur::jsonb AS payload
      FROM "AuditLog"
      WHERE entite = 'ServiceEtudiantFinance' AND action = 'UPSERT' AND entite_id = ${etudiantId}
      ORDER BY date_action DESC, id_audit DESC
      LIMIT 1
    `;
    if (!audit?.payload) return;
    await this.prisma.$executeRaw`
      INSERT INTO "AuditLog" (compte_id, action, entite, entite_id, ancienne_valeur, nouvelle_valeur, date_action, adresse_ip)
      VALUES (null, 'UPSERT', 'ServiceEtudiantFinance', ${etudiantId}, ${JSON.stringify(audit.payload)}, ${JSON.stringify({ ...audit.payload, statut_paiement: "PAYE" })}, now(), null)
    `;
  }

  private buildCurrentStudentWhere(user: any) {
    const ids = [user?.personne_id, user?.id_personne, user?.userId, user?.sub]
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value) && value > 0);
    const uniqueIds = Array.from(new Set(ids));
    const normalizedEmail = user?.email?.trim().toLowerCase();
    const orConditions: any[] = uniqueIds.map((id) => ({ personne_id: id }));

    if (normalizedEmail) {
      orConditions.push(
        { personne: { email_academique: normalizedEmail } },
        { personne: { email_personnel: normalizedEmail } },
      );
    }

    return orConditions.length ? { OR: orConditions } : { id_etudiant: -1 };
  }

  private async getStudentServiceTarifs() {
    const hasTarifTable = await this.ensureStudentServiceTarifsTable();
    if (!hasTarifTable) {
      const [row] = await this.prisma.$queryRaw<Array<{ payload: any }>>`
        SELECT nouvelle_valeur::jsonb AS payload
        FROM "AuditLog"
        WHERE entite = 'ServiceEtudiantTarif'
          AND action = 'UPSERT'
          AND entite_id = 1
        ORDER BY date_action DESC, id_audit DESC
        LIMIT 1
      `;

      return {
        transport: Number(row?.payload?.transport || 3000),
        internat: Number(row?.payload?.internat || row?.payload?.logement_double || 9000),
        logement_double: Number(row?.payload?.logement_double || row?.payload?.internat || 9000),
        logement_individuelle: Number(row?.payload?.logement_individuelle || 18000),
      };
    }

    const rows = await this.prisma.$queryRaw<Array<{ service: string; montant: any }>>`
      SELECT service, montant
      FROM "ServiceEtudiantTarif"
      WHERE service IN ('TRANSPORT', 'INTERNAT', 'LOGEMENT_DOUBLE', 'LOGEMENT_INDIVIDUELLE')
    `;

    const byService = new Map(rows.map((row) => [row.service, Number(row.montant)]));
    const logementDouble = byService.get("LOGEMENT_DOUBLE") ?? byService.get("INTERNAT") ?? 9000;
    return {
      transport: byService.get("TRANSPORT") ?? 3000,
      internat: logementDouble,
      logement_double: logementDouble,
      logement_individuelle: byService.get("LOGEMENT_INDIVIDUELLE") ?? 18000,
    };
  }

  private async getStudentServiceAmountsMap(etudiantIds?: number[]) {
    const ids = etudiantIds?.filter((id) => Number.isFinite(id));
    const tarifs = await this.getStudentServiceTarifs();
    const hasDedicatedTable = await this.ensureStudentServicesTable();
    const rows = hasDedicatedTable
      ? ids?.length
        ? await this.prisma.$queryRaw<any[]>`
          SELECT etudiant_id, transport_actif, internat_actif, montant_transport, montant_internat,
            COALESCE(type_logement, 'DOUBLE') AS type_logement
            , COALESCE(periode_paiement_services, '1_MOIS') AS periode_paiement_services
          FROM "ServiceEtudiantFinance"
          WHERE etudiant_id = ANY(${ids})
        `
        : await this.prisma.$queryRaw<any[]>`
          SELECT etudiant_id, transport_actif, internat_actif, montant_transport, montant_internat,
            COALESCE(type_logement, 'DOUBLE') AS type_logement,
            COALESCE(periode_paiement_services, '1_MOIS') AS periode_paiement_services
          FROM "ServiceEtudiantFinance"
        `
      : ids?.length
        ? await this.prisma.$queryRaw<any[]>`
          SELECT DISTINCT ON (al.entite_id)
            al.entite_id AS etudiant_id,
            COALESCE((payload->>'transport_actif')::boolean, false) AS transport_actif,
            COALESCE((payload->>'internat_actif')::boolean, false) AS internat_actif,
            COALESCE((payload->>'montant_transport')::numeric, 0) AS montant_transport,
            COALESCE((payload->>'montant_internat')::numeric, 0) AS montant_internat,
            COALESCE(payload->>'type_logement', 'DOUBLE') AS type_logement,
            COALESCE(payload->>'periode_paiement_services', '1_MOIS') AS periode_paiement_services
          FROM "AuditLog" al
          JOIN LATERAL (SELECT al.nouvelle_valeur::jsonb AS payload) svc ON true
          WHERE al.entite = 'ServiceEtudiantFinance'
            AND al.action = 'UPSERT'
            AND al.entite_id = ANY(${ids})
          ORDER BY al.entite_id, al.date_action DESC, al.id_audit DESC
        `
        : await this.prisma.$queryRaw<any[]>`
          SELECT DISTINCT ON (al.entite_id)
            al.entite_id AS etudiant_id,
            COALESCE((payload->>'transport_actif')::boolean, false) AS transport_actif,
            COALESCE((payload->>'internat_actif')::boolean, false) AS internat_actif,
            COALESCE((payload->>'montant_transport')::numeric, 0) AS montant_transport,
            COALESCE((payload->>'montant_internat')::numeric, 0) AS montant_internat,
            COALESCE(payload->>'type_logement', 'DOUBLE') AS type_logement,
            COALESCE(payload->>'periode_paiement_services', '1_MOIS') AS periode_paiement_services
          FROM "AuditLog" al
          JOIN LATERAL (SELECT al.nouvelle_valeur::jsonb AS payload) svc ON true
          WHERE al.entite = 'ServiceEtudiantFinance'
            AND al.action = 'UPSERT'
          ORDER BY al.entite_id, al.date_action DESC, al.id_audit DESC
        `;

    return new Map(
      rows.map((row) => [
        Number(row.etudiant_id),
        this.computeStudentServiceAmount(row, tarifs),
      ]),
    );
  }

  private getStudentFinanceInclude() {
    return {
      campus: { select: { id_campus: true, nom: true, ville: true } },
      personne: {
        select: {
          nom: true,
          prenom: true,
          email_academique: true,
          email_personnel: true,
          candidat: {
            include: {
              dossiers: {
                orderBy: { date_soumission: "desc" as const },
                include: {
                  ecole: true,
                  campus: true,
                  voeux: {
                    orderBy: { ordre: "asc" as const },
                    include: {
                      filiere: {
                        include: {
                          departement: { include: { ecole: true } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      inscriptions: {
        orderBy: { date_inscription: "desc" as const },
        take: 1,
        include: {
          annee: true,
          niveau: true,
          groupe: { include: { section: true } },
          filiere: {
            include: {
              departement: { include: { ecole: true } },
            },
          },
        },
      },
    };
  }

  private getStudentDossierInclude() {
    return {
      annee: { select: { libelle: true } },
      bourse: true,
      paiements: { orderBy: { date_paiement: "desc" as const } },
      etudiant: {
        include: {
          personne: { select: { nom: true, prenom: true } },
          inscriptions: {
            orderBy: { date_inscription: "desc" as const },
            take: 1,
            include: {
              annee: true,
              niveau: true,
              groupe: { include: { section: true } },
              filiere: {
                include: {
                  departement: { include: { ecole: true } },
                },
              },
            },
          },
        },
      },
    };
  }

  private getTuitionByFormationType(type?: string | null) {
    switch (type) {
      case "MASTER":
        return 32000;
      case "CYCLE_INGENIEUR":
        return 42000;
      case "LICENCE":
        return 28000;
      case "PREPA":
        return 38000;
      default:
        return 0;
    }
  }

  private getCurrentFiliereFromStudent(etudiant: any) {
    const inscription = etudiant?.inscriptions?.[0];
    if (inscription?.filiere) return inscription.filiere;

    const dossiers = etudiant?.personne?.candidat?.dossiers || [];
    const firstDossier = dossiers[0] || {};
    const admittedVoeu =
      dossiers.flatMap((dossier: any) => dossier.voeux || []).find((voeu: any) => voeu.statut === "ADMIS") ||
      firstDossier?.voeux?.[0];

    return admittedVoeu?.filiere || null;
  }

  private computeBaseAmountForStudent(etudiant: any) {
    const filiere = this.getCurrentFiliereFromStudent(etudiant);
    const tuition = this.getTuitionByFormationType(filiere?.type);
    return tuition ? tuition + 3550 : 38550;
  }

  private computeScholarshipAmounts(etudiant: any, bourse: any) {
    const montantTotal = this.computeBaseAmountForStudent(etudiant);
    const taux = Number(bourse?.taux || 0);
    const montantBourse = Math.round((montantTotal * taux) / 100);
    const montantNet = Math.max(montantTotal - montantBourse, 0);

    return { montantTotal, montantBourse, montantNet };
  }

  private async findAttributedScholarship(etudiantId: number) {
    return this.prisma.bourse.findFirst({
      where: { etudiant_id: etudiantId, decision: "ATTRIBUEE" as any },
      orderBy: [{ annee_id: "desc" }, { id_bourse: "desc" }],
      include: { annee: { select: { libelle: true } } },
    });
  }

  private async findAttributedScholarshipForYear(etudiantId: number, anneeId: number) {
    return this.prisma.bourse.findFirst({
      where: { etudiant_id: etudiantId, annee_id: anneeId, decision: "ATTRIBUEE" as any },
      orderBy: { id_bourse: "desc" },
      include: { annee: { select: { libelle: true } } },
    });
  }

  private async resolveCurrentFinancialDossierForStudent(etudiant: any) {
    const annee = await this.getCurrentAcademicYear();
    if (!annee) {
      return this.prisma.dossierFinancier.findFirst({
        where: { etudiant_id: etudiant.id_etudiant },
        orderBy: { id_dossier: "desc" },
        select: { id_dossier: true },
      });
    }

    const existing = await this.prisma.dossierFinancier.findFirst({
      where: { etudiant_id: etudiant.id_etudiant, annee_id: annee.id_annee },
      orderBy: { id_dossier: "desc" },
      select: { id_dossier: true },
    });
    if (existing) return existing;

    const bourse = await this.findAttributedScholarshipForYear(etudiant.id_etudiant, annee.id_annee);
    const amounts = bourse
      ? this.computeScholarshipAmounts(etudiant, bourse)
      : {
          montantTotal: this.computeBaseAmountForStudent(etudiant),
          montantBourse: 0,
          montantNet: this.computeBaseAmountForStudent(etudiant),
        };

    return this.insertFinancialDossier({
      etudiantId: etudiant.id_etudiant,
      anneeId: annee.id_annee,
      bourseId: bourse?.id_bourse || null,
      montantTotal: amounts.montantTotal,
      montantBourse: amounts.montantBourse,
      montantNet: amounts.montantNet,
    });
  }

  private buildSyntheticDossierFromScholarship(etudiant: any, bourse: any, montantServices = 0) {
    const { montantTotal, montantBourse, montantNet } = this.computeScholarshipAmounts(etudiant, bourse);

    return {
      id_dossier: null,
      etudiant_id: etudiant.id_etudiant,
      annee_id: bourse.annee_id,
      bourse_id: bourse.id_bourse,
      annee: bourse.annee,
      bourse,
      etudiant,
      montant_total: montantTotal,
      montant_bourse: montantBourse,
      montant_net: montantNet,
      montant_scolarite_total: montantTotal,
      montant_scolarite_net: montantNet,
      montant_services: montantServices,
      montant_services_a_payer: montantServices,
      montant_total_a_payer: montantNet,
      montant_total_general: montantNet + montantServices,
      statut: "EN_ATTENTE",
      date_creation: null,
      paiements: [],
    };
  }

  private async createFinancialDossierFromScholarship(etudiant: any) {
    const bourse = await this.findAttributedScholarship(etudiant.id_etudiant);
    if (!bourse) return null;

    const { montantTotal, montantBourse, montantNet } = this.computeScholarshipAmounts(etudiant, bourse);
    return this.insertFinancialDossier({
      etudiantId: etudiant.id_etudiant,
      anneeId: bourse.annee_id,
      bourseId: bourse.id_bourse,
      montantTotal,
      montantBourse,
      montantNet,
    });
  }

  private async createFinancialDossierForStudent(etudiant: any) {
    const bourse = await this.findAttributedScholarship(etudiant.id_etudiant);
    if (bourse) {
      return this.createFinancialDossierFromScholarship(etudiant);
    }

    const annee = await this.getCurrentAcademicYear();
    if (!annee) return null;

    const montantTotal = this.computeBaseAmountForStudent(etudiant);

    return this.insertFinancialDossier({
      etudiantId: etudiant.id_etudiant,
      anneeId: annee.id_annee,
      bourseId: null,
      montantTotal,
      montantBourse: 0,
      montantNet: montantTotal,
    });
  }

  private async insertFinancialDossier(data: {
    etudiantId: number;
    anneeId: number;
    bourseId: number | null;
    montantTotal: number;
    montantBourse: number;
    montantNet: number;
  }) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('DossierFinancier:id_dossier'))`;
      await tx.$executeRaw`
        SELECT setval(
          pg_get_serial_sequence('"DossierFinancier"', 'id_dossier'),
          COALESCE((SELECT MAX(id_dossier) FROM "DossierFinancier"), 0) + 1,
          false
        )
      `;

      const [dossier] = await tx.$queryRaw<any[]>`
        INSERT INTO "DossierFinancier"
          (etudiant_id, annee_id, bourse_id, montant_total, montant_bourse, montant_net, statut)
        VALUES
          (${data.etudiantId}, ${data.anneeId}, ${data.bourseId}, ${data.montantTotal},
           ${data.montantBourse}, ${data.montantNet}, 'EN_ATTENTE'::public."StatutFinancier")
        ON CONFLICT (etudiant_id, annee_id) DO UPDATE SET
          bourse_id = COALESCE(EXCLUDED.bourse_id, "DossierFinancier".bourse_id),
          montant_total = EXCLUDED.montant_total,
          montant_bourse = EXCLUDED.montant_bourse,
          montant_net = EXCLUDED.montant_net
        RETURNING *
      `;
      return dossier;
    });
  }

  private async linkDossierToAttributedScholarship(dossier: any, etudiant: any, include?: any) {
    const bourse = dossier?.annee_id
      ? await this.findAttributedScholarshipForYear(etudiant.id_etudiant, Number(dossier.annee_id))
      : await this.findAttributedScholarship(etudiant.id_etudiant);
    if (!bourse) return dossier;

    const { montantTotal, montantBourse, montantNet } = this.computeScholarshipAmounts(etudiant, bourse);
    return this.prisma.dossierFinancier.update({
      where: { id_dossier: dossier.id_dossier },
      data: {
        annee_id: bourse.annee_id,
        bourse_id: bourse.id_bourse,
        montant_total: montantTotal,
        montant_bourse: montantBourse,
        montant_net: montantNet,
        statut: "EN_ATTENTE" as any,
      },
      include,
    });
  }

  private async ensureDossierHasAmounts(dossier: any, etudiant: any, include?: any) {
    const bourse = dossier?.annee_id
      ? await this.findAttributedScholarshipForYear(etudiant.id_etudiant, Number(dossier.annee_id))
      : await this.findAttributedScholarship(etudiant.id_etudiant);
    const montantTotal = Number(dossier.montant_total || 0);
    const montantNet = Number(dossier.montant_net || 0);

    if (bourse && (!dossier.bourse_id || montantTotal <= 0 || montantNet <= 0)) {
      return this.linkDossierToAttributedScholarship(dossier, etudiant, include);
    }

    if (montantTotal > 0 && montantNet > 0) {
      return dossier;
    }

    const computedTotal = this.computeBaseAmountForStudent(etudiant);
    return this.prisma.dossierFinancier.update({
      where: { id_dossier: dossier.id_dossier },
      data: {
        montant_total: computedTotal,
        montant_bourse: 0,
        montant_net: computedTotal,
      },
      include,
    });
  }

  private async refreshLatestDossierStatusForStudent(etudiantId: number) {
    const dossier = await this.prisma.dossierFinancier.findFirst({
      where: { etudiant_id: etudiantId },
      orderBy: { id_dossier: "desc" },
      select: { id_dossier: true },
    });
    if (dossier) {
      await this.refreshDossierStatus(dossier.id_dossier);
    }
  }

  private async refreshAllDossierStatuses() {
    const dossiers = await this.prisma.dossierFinancier.findMany({
      select: { id_dossier: true },
    });
    for (const dossier of dossiers) {
      await this.refreshDossierStatus(dossier.id_dossier);
    }
  }

  private async refreshDossierStatus(dossierId: number) {
    await this.ensurePaymentValidationColumns();
    const [row] = await this.prisma.$queryRaw<Array<{ total_paye: any; montant_net: any; etudiant_id: number }>>`
      SELECT
        COALESCE(SUM(CASE WHEN p.annule = false AND COALESCE(p.statut_validation, 'VALIDE') = 'VALIDE' AND COALESCE(p.type_paiement, 'SCOLARITE') = 'SCOLARITE' THEN p.montant ELSE 0 END), 0) AS total_paye,
        df.montant_net,
        df.etudiant_id
      FROM "DossierFinancier" df
      LEFT JOIN "Paiement" p ON p.dossier_id = df.id_dossier
      WHERE df.id_dossier = ${dossierId}
      GROUP BY df.id_dossier, df.montant_net, df.etudiant_id
    `;
    if (!row) return;

    const totalPaye = Number(row.total_paye);
    const montantNet = Number(row.montant_net);
    const statut = totalPaye >= montantNet ? "SOLDE" : totalPaye > 0 ? "PARTIELLEMENT_PAYE" : "EN_ATTENTE";
    await this.prisma.$executeRaw`
      UPDATE "DossierFinancier" SET statut = (${statut})::public."StatutFinancier" WHERE id_dossier = ${dossierId}
    `;
  }

  private async ensureFinancialDossiers() {
    const annee = await this.getCurrentAcademicYear();
    if (!annee) return;

    const students = await this.prisma.etudiant.findMany({
      where: {
        inscriptions: {
          some: { status: "ACTIVE" as any },
        },
      },
      orderBy: { id_etudiant: "asc" },
      include: this.getStudentFinanceInclude(),
    });
    if (!students.length) return;

    const existingDossiers = await this.prisma.dossierFinancier.findMany({
      where: { annee_id: annee.id_annee },
      select: { etudiant_id: true },
    });
    const existingStudentIds = new Set(existingDossiers.map((d) => d.etudiant_id));
    const missingStudents = students.filter((student) => !existingStudentIds.has(student.id_etudiant));
    for (const student of missingStudents) {
      try {
        const bourse = await this.findAttributedScholarshipForYear(student.id_etudiant, annee.id_annee);
        const montantTotal = this.computeBaseAmountForStudent(student);
        const taux = Number(bourse?.taux || 0);
        const montantBourse = Math.round((montantTotal * taux) / 100);
        const montantNet = Math.max(montantTotal - montantBourse, 0);
        await this.prisma.dossierFinancier.create({
          data: {
            etudiant_id: student.id_etudiant,
            annee_id: annee.id_annee,
            bourse_id: bourse?.id_bourse || null,
            montant_total: montantTotal,
            montant_bourse: montantBourse,
            montant_net: montantNet,
            statut: "EN_ATTENTE" as any,
          },
        });
      } catch (error: any) {
        console.error(`Erreur création dossier financier étudiant #${student.id_etudiant}:`, error?.message || error);
      }
    }

  }

  private async getCurrentAcademicYear() {
    return this.prisma.anneeUniversitaire.findFirst({
      orderBy: [{ est_active: "desc" }, { id_annee: "desc" }],
    });
  }
}
