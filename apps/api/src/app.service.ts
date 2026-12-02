import { Injectable } from "@nestjs/common";
import { PrismaService } from "./prisma/prisma.service";

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  getHello(): string {
    return "Hello World!";
  }

  async getHealth() {
    await this.prisma.$queryRaw`SELECT 1`;

    return {
      status: "ok",
      service: "erp-uib-api",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }

  async getPublicStats() {
    const [ecolesCount, filieresCount, etudiantsCount] = await Promise.all([
      this.prisma.ecole.count(),
      this.prisma.filiere.count(),
      this.prisma.etudiant.count(),
    ]);

    return {
      ecoles: ecolesCount,
      filieres: filieresCount,
      etudiants: etudiantsCount,
      partenaires: 150, // Static for now as per previous design
    };
  }

  async getPresidentKpis() {
    const activeYear =
      (await this.prisma.anneeUniversitaire.findFirst({ where: { est_active: true } })) ||
      (await this.prisma.anneeUniversitaire.findFirst({ orderBy: { date_debut: "desc" } }));

    const [
      universites,
      campus,
      ecoles,
      filieres,
      departements,
      etudiants,
      professeurs,
      ecoleCampuses,
      inscriptions,
      professeursDetails,
      admissions,
      resultats,
      dossiersFinanciers,
      paiements,
      bourses,
    ] = await Promise.all([
      this.prisma.universite.count(),
      this.prisma.campus.count(),
      this.prisma.ecole.count(),
      this.prisma.filiere.count(),
      this.prisma.departement.count(),
      this.prisma.etudiant.count(),
      this.prisma.professeur.count(),
      this.prisma.ecoleCampus.findMany({
        include: {
          campus: { select: { id_campus: true, nom: true, ville: true } },
          ecole: {
            select: {
              id_ecole: true,
              nom: true,
              departements: {
                select: { filieres: { select: { id_filiere: true } } },
              },
            },
          },
        },
      }),
      this.prisma.inscriptionAnnuelle.findMany({
        select: {
          annee_id: true,
          status: true,
          etudiant: {
            select: {
              id_etudiant: true,
              campus_id: true,
              campus: { select: { nom: true, ville: true } },
            },
          },
          annee: { select: { id_annee: true, libelle: true, date_debut: true } },
          niveau: { select: { nom: true } },
          filiere: {
            select: {
              type: true,
              departement: { select: { ecole_id: true } },
            },
          },
        },
      }),
      this.prisma.professeur.findMany({
        select: {
          ecole_id: true,
          campus_id: true,
          est_retraite: true,
          statut: true,
        },
      }),
      this.prisma.dossierCandidature.findMany({
        select: {
          campus_id: true,
          ecole_id: true,
          statut: true,
          date_creation: true,
        },
      }),
      this.prisma.resultat.findMany({
        where: activeYear ? { deliberation: { annee_id: activeYear.id_annee } } : undefined,
        select: { decision: true, moyenne_annuelle: true, est_compense: true },
      }),
      this.prisma.dossierFinancier.findMany({
        where: activeYear ? { annee_id: activeYear.id_annee } : undefined,
        select: { statut: true, montant_net: true },
      }),
      this.prisma.paiement.findMany({
        where: {
          annule: false,
          statut_validation: "VALIDE",
          ...(activeYear ? { dossier: { annee_id: activeYear.id_annee } } : {}),
        },
        select: { montant: true, mode_paiement: true, date_paiement: true },
      }),
      this.prisma.bourse.findMany({
        where: activeYear ? { annee_id: activeYear.id_annee } : undefined,
        select: { decision: true, taux: true },
      }),
    ]);

    const activeStatuses = ["ACTIVE", "VALIDEE", "TARDIVE"];
    const currentInscriptions = activeYear
      ? inscriptions.filter((item) => item.annee_id === activeYear.id_annee)
      : inscriptions;
    const activeInscriptions = currentInscriptions.filter((item) => activeStatuses.includes(item.status));
    const currentAdmissions = activeYear
      ? admissions.filter(
          (item) => item.date_creation >= activeYear.date_debut && item.date_creation <= activeYear.date_fin,
        )
      : admissions;

    const countBy = (values: string[]) =>
      values.reduce<Record<string, number>>((acc, value) => {
        acc[value] = (acc[value] || 0) + 1;
        return acc;
      }, {});

    const totalNet = dossiersFinanciers.reduce((total, item) => total + Number(item.montant_net || 0), 0);
    const totalPaid = paiements.reduce((total, item) => total + Number(item.montant || 0), 0);
    const recouvrement = totalNet ? Math.round((totalPaid / totalNet) * 100) : 0;
    const activeStudentCount = new Set(activeInscriptions.map((item) => item.etudiant.id_etudiant)).size;
    const activeProfessorCount = professeursDetails.filter((item) => !item.est_retraite).length;

    const schoolCampusKpis = ecoleCampuses
      .map((item) => {
        const schoolInscriptions = activeInscriptions.filter(
          (inscription) =>
            inscription.etudiant.campus_id === item.campus_id &&
            inscription.filiere.departement.ecole_id === item.ecole_id,
        );
        const schoolAdmissions = currentAdmissions.filter(
          (dossier) => dossier.ecole_id === item.ecole_id && dossier.campus_id === item.campus_id,
        );

        return {
          campus: { id: item.campus.id_campus, nom: item.campus.nom, ville: item.campus.ville },
          ecole: { id: item.ecole.id_ecole, nom: item.ecole.nom },
          filieres: item.ecole.departements.reduce((total, department) => total + department.filieres.length, 0),
          etudiants: new Set(schoolInscriptions.map((entry) => entry.etudiant.id_etudiant)).size,
          inscrits: schoolInscriptions.length,
          professeurs: professeursDetails.filter(
            (professor) =>
              professor.ecole_id === item.ecole_id &&
              professor.campus_id === item.campus_id &&
              !professor.est_retraite,
          ).length,
          admissions: {
            total: schoolAdmissions.length,
            enCours: schoolAdmissions.filter((dossier) =>
              ["SOUMIS", "EN_ETUDE", "EN_ATTENTE_DOCUMENTS"].includes(dossier.statut),
            ).length,
            admis: schoolAdmissions.filter((dossier) => dossier.statut === "ADMIS").length,
            refuses: schoolAdmissions.filter((dossier) => dossier.statut === "REFUSE").length,
          },
        };
      })
      .sort(
        (a, b) =>
          a.campus.ville.localeCompare(b.campus.ville, "fr") ||
          a.ecole.nom.localeCompare(b.ecole.nom, "fr"),
      );

    const campusMap = new Map<
      number,
      { campus: string; students: Set<number>; enrollments: number; professors: number; admissions: number }
    >();
    for (const item of ecoleCampuses) {
      campusMap.set(item.campus_id, {
        campus: item.campus.ville || item.campus.nom,
        students: new Set<number>(),
        enrollments: 0,
        professors: 0,
        admissions: 0,
      });
    }
    for (const item of activeInscriptions) {
      const row = campusMap.get(item.etudiant.campus_id);
      if (!row) continue;
      row.students.add(item.etudiant.id_etudiant);
      row.enrollments += 1;
    }
    for (const item of professeursDetails) {
      if (!item.campus_id || item.est_retraite) continue;
      const row = campusMap.get(item.campus_id);
      if (row) row.professors += 1;
    }
    for (const item of currentAdmissions) {
      const row = campusMap.get(item.campus_id);
      if (row) row.admissions += 1;
    }

    const cycleCounts = countBy(activeInscriptions.map((item) => item.filiere.type));
    const levelCounts = countBy(activeInscriptions.map((item) => item.niveau.nom));
    const enrollmentTrend = Object.values(
      inscriptions.reduce<Record<number, { year: string; order: number; enrollments: number }>>((acc, item) => {
        const row = acc[item.annee.id_annee] || {
          year: item.annee.libelle,
          order: item.annee.date_debut.getTime(),
          enrollments: 0,
        };
        if (activeStatuses.includes(item.status)) row.enrollments += 1;
        acc[item.annee.id_annee] = row;
        return acc;
      }, {}),
    )
      .sort((a, b) => a.order - b.order)
      .map(({ year, enrollments }) => ({ year, enrollments }));

    const validatedResults = resultats.filter((item) => item.decision === "VALIDE").length;
    const averageDistribution = [
      { range: "< 8", count: 0 },
      { range: "8 - 9.99", count: 0 },
      { range: "10 - 11.99", count: 0 },
      { range: "12 - 13.99", count: 0 },
      { range: "14+", count: 0 },
    ];
    for (const result of resultats) {
      const average = Number(result.moyenne_annuelle || 0);
      const bucket = average < 8 ? 0 : average < 10 ? 1 : average < 12 ? 2 : average < 14 ? 3 : 4;
      averageDistribution[bucket].count += 1;
    }

    const paymentTrend = Array.from({ length: 12 }, (_, index) => ({
      month: new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(new Date(2026, index, 1)),
      amount: 0,
    }));
    for (const payment of paiements) {
      paymentTrend[payment.date_paiement.getMonth()].amount += Number(payment.montant || 0);
    }

    const admitted = currentAdmissions.filter((item) => item.statut === "ADMIS").length;

    return {
      period: activeYear
        ? { id: activeYear.id_annee, label: activeYear.libelle, start: activeYear.date_debut, end: activeYear.date_fin }
        : null,
      structure: { universites, campus, ecoles, departements, filieres },
      population: {
        etudiants,
        activeStudents: activeStudentCount,
        professeurs,
        activeProfessors: activeProfessorCount,
        studentsPerProfessor: activeProfessorCount
          ? Math.round((activeStudentCount / activeProfessorCount) * 10) / 10
          : 0,
      },
      ecoles: schoolCampusKpis,
      admissions: {
        total: currentAdmissions.length,
        enCours: currentAdmissions.filter((item) =>
          ["SOUMIS", "EN_ETUDE", "EN_ATTENTE_DOCUMENTS"].includes(item.statut),
        ).length,
        admis: admitted,
        refuses: currentAdmissions.filter((item) => item.statut === "REFUSE").length,
        conversionRate: currentAdmissions.length ? Math.round((admitted / currentAdmissions.length) * 100) : 0,
        byStatus: Object.entries(countBy(currentAdmissions.map((item) => item.statut))).map(
          ([status, count]) => ({ status, count }),
        ),
      },
      finance: {
        totalNet,
        totalPaid,
        pending: Math.max(totalNet - totalPaid, 0),
        recouvrement,
        byStatus: Object.entries(countBy(dossiersFinanciers.map((item) => item.statut))).map(
          ([status, count]) => ({ status, count }),
        ),
        paymentTrend,
        paymentModes: Object.entries(countBy(paiements.map((item) => item.mode_paiement))).map(
          ([mode, count]) => ({ mode, count }),
        ),
      },
      academic: {
        totalResults: resultats.length,
        validated: validatedResults,
        notValidated: resultats.length - validatedResults,
        compensated: resultats.filter((item) => item.est_compense).length,
        successRate: resultats.length ? Math.round((validatedResults / resultats.length) * 100) : 0,
        averageDistribution,
      },
      scholarships: {
        total: bourses.length,
        averageRate: bourses.length
          ? Math.round(bourses.reduce((total, item) => total + Number(item.taux || 0), 0) / bourses.length)
          : 0,
        byStatus: Object.entries(countBy(bourses.map((item) => item.decision))).map(([status, count]) => ({
          status,
          count,
        })),
      },
      staffing: {
        byStatus: Object.entries(
          countBy(professeursDetails.filter((item) => !item.est_retraite).map((item) => item.statut)),
        ).map(([status, count]) => ({ status, count })),
      },
      distributions: {
        campuses: Array.from(campusMap.values()).map((item) => ({
          campus: item.campus,
          students: item.students.size,
          enrollments: item.enrollments,
          professors: item.professors,
          admissions: item.admissions,
        })),
        cycles: Object.entries(cycleCounts).map(([cycle, count]) => ({ cycle, count })),
        levels: Object.entries(levelCounts).map(([level, count]) => ({ level, count })),
        enrollmentTrend,
      },
    };
  }
}
