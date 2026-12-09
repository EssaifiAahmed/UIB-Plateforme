import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleInit,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import ExcelJS from "exceljs";
import { PrismaService } from "../../prisma/prisma.service";
import { CANONICAL_LEVELS_BY_TYPE, extractLevelNumberFromNiveau } from "../../common/academic-cycle";
import { autoAssignSections } from "../../common/auto-section-assignment";
import { UpdateDossierMinistereDto } from "./dto/ministere.dto";
import {
  Anomalie, DIPLOME_BAC, DIPLOME_HEADERS, DIPLOME_KEYS, ETUDIANT_HEADERS, ETUDIANT_KEYS, LigneDiplome,
  LigneEtudiant, MASSAR_HORS_SYSTEME, PAYS_MAROC, REFERENTIELS, REGIONS_MAROC, TYPES_BOURSE, massarDeclare, formatAnneeUniversitaire, formatDateJJMMAAAA, normaliserMention,
  codeFilierePourCampus, normaliserSexe, ouiNon, parseDateJJMMAAAA, suggererCodesFiliere, villeEtablissement, trouverDiplome, trouverFiliereAccreditee,
  trouverPays, trouverProvince, trouverSerieBac, validerLigneDiplome, validerLigneEtudiant,
} from "./ministere.rules";

/** Périmètre de l'utilisateur : une école et/ou un campus (absent = tout, super admin). */
export interface Perimetre { ecoleId?: number; campusId?: number }

export interface Controle<L> {
  etudiantId: number;
  nomComplet: string;
  filiere: string;
  niveau: string;
  ligne: L;
  anomalies: Anomalie[];
}

const INCLUDE_ETUDIANT = {
  personne: true,
  bourses: { select: { annee_id: true, taux: true, decision: true } },
  inscriptions: { select: { annee: { select: { libelle: true, date_debut: true } } } },
} satisfies Prisma.EtudiantInclude;

type EtudiantComplet = Prisma.EtudiantGetPayload<{ include: typeof INCLUDE_ETUDIANT }>;
type FiliereAccreditations = Prisma.FiliereGetPayload<{ include: { accreditations: true } }>;

const texte = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

@Injectable()
export class MinistereService implements OnModuleInit {
  private readonly logger = new Logger(MinistereService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Reprise : un code rattaché avant les accréditations par campus devient une accréditation. */
  async onModuleInit() {
    try {
      const filieres = await this.prisma.filiere.findMany({
        where: { code_ministere: { not: null }, accreditations: { none: {} } },
        select: { id_filiere: true, code_ministere: true },
      });
      for (const f of filieres) await this.ajouterAccreditation(f.id_filiere, f.code_ministere!);
    } catch (e) {
      this.logger.warn(`Reprise des codes filières impossible : ${(e as Error).message}`);
    }
  }

  referentiels() {
    // Régions et types de bourse : formulaire de demande de bourse (hors nomenclature du Ministère).
    return { ...REFERENTIELS, regions: REGIONS_MAROC, typesBourse: TYPES_BOURSE };
  }

  // ── Année & périmètre ───────────────────────────────────────

  private async annee(anneeId?: number) {
    const annee = anneeId
      ? await this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: anneeId } })
      : await this.prisma.anneeUniversitaire.findFirst({ where: { est_active: true }, orderBy: { date_debut: "desc" } });
    if (!annee) throw new NotFoundException(anneeId ? `Année #${anneeId} introuvable.` : "Aucune année universitaire active.");
    return annee;
  }

  private filtreInscriptions(anneeId: number, p: Perimetre): Prisma.InscriptionAnnuelleWhereInput {
    return {
      annee_id: anneeId,
      status: { notIn: ["ABANDONNEE", "REFUSEE"] },
      ...(p.ecoleId && { filiere: { departement: { ecole_id: p.ecoleId } } }),
      ...(p.campusId && { etudiant: { campus_id: p.campusId } }),
    };
  }

  // ── Filières ↔ codes accrédités ─────────────────────────────

  async filieres(p: Perimetre) {
    const filieres = await this.prisma.filiere.findMany({
      where: {
        departement: {
          ...(p.ecoleId && { ecole_id: p.ecoleId }),
          ...(p.campusId && { campus: { some: { campus_id: p.campusId } } }),
        },
      },
      include: {
        departement: { include: { ecole: true, campus: { include: { campus: true } } } },
        accreditations: { include: { campus: true }, orderBy: { annee_accreditation: "desc" } },
      },
      orderBy: { nom: "asc" },
    });
    const campusAgent = p.campusId ? await this.prisma.campus.findUnique({ where: { id_campus: p.campusId } }) : null;
    const utilises = new Set((await this.prisma.accreditationFiliere.findMany({ select: { code_ministere: true } })).map((a) => a.code_ministere));
    return filieres.map((f) => {
      const ecole = f.departement.ecole.nom;
      const ville =
        campusAgent?.ville ?? (f.departement.campus.length === 1 ? f.departement.campus[0].campus.ville : null);
      return {
        id_filiere: f.id_filiere,
        nom: f.nom,
        code: f.code,
        type: f.type,
        duree_annees: f.duree_annees,
        ecole,
        code_ministere: f.code_ministere,
        filiere_accreditee: f.code_ministere ? trouverFiliereAccreditee(f.code_ministere) : null,
        // Tous les codes de la filière : un par campus et par renouvellement.
        accreditations: f.accreditations.map((a) => ({
          code: a.code_ministere,
          campus: a.campus?.ville ?? null,
          annee: a.annee_accreditation,
          filiere: trouverFiliereAccreditee(a.code_ministere)?.filiere ?? null,
        })),
        // Codes encore libres les plus proches (ex. le code d'un autre campus pour la même formation).
        suggestions: suggererCodesFiliere({ nom: f.nom, type: f.type, ecole, ville }, 6).filter((s) => !utilises.has(s.code)).slice(0, 3),
      };
    });
  }

  /** Ajoute un code accrédité à une filière, sur le campus de l'établissement accrédité. */
  private async ajouterAccreditation(filiereId: number, code: string) {
    const accreditee = trouverFiliereAccreditee(code);
    if (!accreditee) throw new BadRequestException(`Code « ${code} » absent des filières accréditées.`);
    const ville = villeEtablissement(accreditee.etablissement);
    const campus = await this.prisma.campus.findFirst({ where: { ville: { contains: ville, mode: "insensitive" } } });
    const existant = await this.prisma.accreditationFiliere.findUnique({ where: { code_ministere: accreditee.code } });
    if (existant && existant.filiere_id !== filiereId)
      throw new ConflictException(`Le code ${accreditee.code} est déjà rattaché à une autre filière.`);
    await this.prisma.accreditationFiliere.upsert({
      where: { code_ministere: accreditee.code },
      update: { campus_id: campus?.id_campus ?? null, annee_accreditation: accreditee.anneeAccreditation },
      create: {
        filiere_id: filiereId, code_ministere: accreditee.code,
        campus_id: campus?.id_campus ?? null, annee_accreditation: accreditee.anneeAccreditation,
      },
    });
    await this.majCodePrincipal(filiereId);
  }

  /** Code principal de la filière (affichage, compatibilité) = son accréditation la plus récente. */
  private async majCodePrincipal(filiereId: number) {
    const recente = await this.prisma.accreditationFiliere.findFirst({
      where: { filiere_id: filiereId },
      orderBy: { annee_accreditation: "desc" },
    });
    await this.prisma.filiere.update({
      where: { id_filiere: filiereId },
      data: { code_ministere: recente?.code_ministere ?? null, annee_accreditation: recente?.annee_accreditation ?? null },
    });
  }

  private async filiereDuPerimetre(id: number, p: Perimetre) {
    const filiere = await this.prisma.filiere.findUnique({ where: { id_filiere: id }, include: { departement: true } });
    if (!filiere) throw new NotFoundException(`Filière #${id} introuvable.`);
    if (p.ecoleId && filiere.departement.ecole_id !== p.ecoleId) throw new ForbiddenException("Filière hors de votre école.");
    return filiere;
  }

  async retirerCodeFiliere(id: number, code: string, p: Perimetre) {
    await this.filiereDuPerimetre(id, p);
    const { count } = await this.prisma.accreditationFiliere.deleteMany({ where: { filiere_id: id, code_ministere: code.toUpperCase() } });
    if (!count) throw new NotFoundException(`Le code ${code} n'est pas rattaché à cette filière.`);
    await this.majCodePrincipal(id);
    return this.prisma.filiere.findUnique({ where: { id_filiere: id }, include: { accreditations: true } });
  }

  /** Rattache un code accrédité (ajouté aux codes de la filière) ; null retire tous ses codes. */
  async setCodeFiliere(id: number, code: string | null, p: Perimetre) {
    await this.filiereDuPerimetre(id, p);
    if (code) await this.ajouterAccreditation(id, code);
    else {
      await this.prisma.accreditationFiliere.deleteMany({ where: { filiere_id: id } });
      await this.majCodePrincipal(id);
    }
    return this.prisma.filiere.findUnique({ where: { id_filiere: id }, include: { accreditations: true } });
  }

  // ── Liste des étudiants ─────────────────────────────────────

  /** Construit la ligne Ministère à partir des données de l'ERP (avec valeurs dérivées par défaut). */
  private ligneEtudiant(
    e: EtudiantComplet,
    ins: { filiere: FiliereAccreditations; niveau: { code: string; nom: string }; est_redoublant: boolean },
    annee: { id_annee: number; date_debut: Date },
  ): LigneEtudiant {
    const p = e.personne;
    const pays = this.paysOrigine(e);
    const historique = [...e.inscriptions].sort((a, b) => +a.annee.date_debut - +b.annee.date_debut);
    const anterieures = historique.filter((i) => i.annee.date_debut < annee.date_debut).length;
    const diplome = e.diplome_acces || (e.bac_serie && (!e.dernier_diplome || /^bac$/i.test(e.dernier_diplome)) ? DIPLOME_BAC : "");
    const serie = e.bac_serie ? trouverSerieBac(e.bac_serie)?.code ?? this.serieParLibelle(e.bac_serie) ?? e.bac_serie : "";
    const bourse = e.bourses.find((b) => b.annee_id === annee.id_annee && b.decision === "ATTRIBUEE");

    return {
      massar: massarDeclare(e.code_massar, pays, e.bac_serie),
      cnie: texte(p.cin),
      passeport: texte(p.passeport),
      nom: texte(p.nom),
      prenom: texte(p.prenom),
      sexe: normaliserSexe(p.sexe),
      dateNaissance: formatDateJJMMAAAA(p.date_naissance),
      pays,
      codeFiliere: codeFilierePourCampus(ins.filiere.accreditations, e.campus_id, ins.filiere.code_ministere),
      niveau: String(extractLevelNumberFromNiveau(ins.niveau) || ""),
      // Promu si une inscription antérieure existe dans l'ERP ou si la 1re inscription déclarée est plus ancienne.
      situation: ins.est_redoublant
        ? "R"
        : anterieures > 0 || Number(e.premiere_annee_inscription?.slice(0, 4)) < annee.date_debut.getUTCFullYear() ? "P" : "N",
      diplomeAcces: diplome,
      serieBac: serie,
      anneeBac: e.bac_annee ? formatAnneeUniversitaire(e.bac_annee) : "",
      specialite: texte(e.specialite_diplome_acces || e.bac3_field || e.bac2_field),
      mention: e.mention_diplome_acces || normaliserMention(diplome === DIPLOME_BAC ? e.bac_mention : null),
      lieuObtention: texte(e.lieu_obtention_diplome),
      premiereAnnee:
        e.premiere_annee_inscription || (historique[0] ? formatAnneeUniversitaire(historique[0].annee.libelle) : ""),
      handicap: e.handicap || "N",
      resident: ouiNon(e.est_resident),
      fonctionnaire: ouiNon(e.est_fonctionnaire),
      bourse: String(bourse?.taux ? Number(bourse.taux) : 0),
      mobilite: ouiNon(e.est_en_mobilite),
      documents: texte(e.documents_fournis),
      annexe: texte(e.annexe_affectation),
    };
  }

  private paysOrigine(e: EtudiantComplet) {
    const saisi = trouverPays(e.pays_origine) ?? texte(e.pays_origine);
    if (saisi) return saisi;
    const nationalite = texte(e.personne.nationalite);
    return trouverPays(nationalite) ?? (/^maroc/i.test(nationalite) ? PAYS_MAROC : nationalite);
  }

  private serieParLibelle(libelle: string) {
    const l = libelle.toLowerCase().trim();
    return REFERENTIELS.seriesBac.find((s) => s.libelle.toLowerCase() === l)?.code ?? null;
  }

  async controleEtudiants(anneeId: number | undefined, p: Perimetre) {
    const annee = await this.annee(anneeId);
    const inscriptions = await this.prisma.inscriptionAnnuelle.findMany({
      where: this.filtreInscriptions(annee.id_annee, p),
      include: { etudiant: { include: INCLUDE_ETUDIANT }, filiere: { include: { accreditations: true } }, niveau: true },
      orderBy: [{ filiere: { nom: "asc" } }, { etudiant: { personne: { nom: "asc" } } }],
    });
    const reference = new Date();
    const lignes: Controle<LigneEtudiant>[] = inscriptions.map((ins) => {
      const ligne = this.ligneEtudiant(ins.etudiant, ins, annee);
      return {
        etudiantId: ins.etudiant_id,
        nomComplet: `${ins.etudiant.personne.prenom} ${ins.etudiant.personne.nom}`,
        filiere: ins.filiere.nom,
        niveau: ins.niveau.code,
        ligne,
        anomalies: validerLigneEtudiant(ligne, reference),
      };
    });
    return { annee: { id: annee.id_annee, libelle: annee.libelle }, ...this.resume(lignes), lignes };
  }

  // ── Liste des diplômés ──────────────────────────────────────

  /**
   * Diplômé = toutes les délibérations de la dernière année de la filière, pour l'année
   * choisie, ont abouti à la décision VALIDE.
   */
  async controleDiplomes(anneeId: number | undefined, p: Perimetre) {
    const annee = await this.annee(anneeId);
    const resultats = await this.prisma.resultat.findMany({
      where: {
        deliberation: {
          annee_id: annee.id_annee,
          ...(p.campusId && { campus_id: p.campusId }),
          ...(p.ecoleId && { filiere: { departement: { ecole_id: p.ecoleId } } }),
        },
      },
      include: {
        deliberation: { include: { filiere: { include: { accreditations: true } }, niveau: true } },
        etudiant: { include: INCLUDE_ETUDIANT },
      },
    });

    const parEtudiant = new Map<string, typeof resultats>();
    for (const r of resultats) {
      const { filiere, niveau } = r.deliberation;
      if (extractLevelNumberFromNiveau(niveau) !== filiere.duree_annees) continue; // pas l'année terminale
      const cle = `${r.etudiant_id}-${filiere.id_filiere}`;
      parEtudiant.set(cle, [...(parEtudiant.get(cle) || []), r]);
    }

    const reference = new Date();
    const lignes: Controle<LigneDiplome>[] = [];
    for (const groupe of parEtudiant.values()) {
      if (!groupe.every((r) => r.decision === "VALIDE")) continue;
      const { etudiant: e, deliberation } = groupe[0];
      const historique = [...e.inscriptions].sort((a, b) => +a.annee.date_debut - +b.annee.date_debut);
      const pays = this.paysOrigine(e);
      const ligne: LigneDiplome = {
        massar: massarDeclare(e.code_massar, pays, e.bac_serie),
        cnie: texte(e.personne.cin),
        passeport: texte(e.personne.passeport),
        nom: texte(e.personne.nom),
        prenom: texte(e.personne.prenom),
        nomAr: texte(e.personne.nom_ar),
        prenomAr: texte(e.personne.prenom_ar),
        sexe: normaliserSexe(e.personne.sexe),
        dateNaissance: formatDateJJMMAAAA(e.personne.date_naissance),
        pays,
        codeFiliere: codeFilierePourCampus(
          deliberation.filiere.accreditations, deliberation.campus_id ?? e.campus_id, deliberation.filiere.code_ministere,
        ),
        premiereAnnee:
          e.premiere_annee_inscription || (historique[0] ? formatAnneeUniversitaire(historique[0].annee.libelle) : ""),
        anneeDiplomation: formatAnneeUniversitaire(annee.libelle),
      };
      lignes.push({
        etudiantId: e.id_etudiant,
        nomComplet: `${e.personne.prenom} ${e.personne.nom}`,
        filiere: deliberation.filiere.nom,
        niveau: deliberation.niveau.code,
        ligne,
        anomalies: validerLigneDiplome(ligne, reference),
      });
    }
    lignes.sort((a, b) => a.filiere.localeCompare(b.filiere) || a.nomComplet.localeCompare(b.nomComplet));
    return { annee: { id: annee.id_annee, libelle: annee.libelle }, ...this.resume(lignes), lignes };
  }

  private resume(lignes: { anomalies: Anomalie[] }[]) {
    const conformes = lignes.filter((l) => l.anomalies.length === 0).length;
    return { total: lignes.length, conformes, nonConformes: lignes.length - conformes };
  }

  // ── Export Excel au format exact du gabarit ─────────────────

  async exportExcel(type: "etudiants" | "diplomes", anneeId: number | undefined, p: Perimetre) {
    const controle = type === "etudiants" ? await this.controleEtudiants(anneeId, p) : await this.controleDiplomes(anneeId, p);
    const [headers, keys, feuille] =
      type === "etudiants"
        ? [ETUDIANT_HEADERS, ETUDIANT_KEYS as string[], "Etudiant"]
        : [DIPLOME_HEADERS, DIPLOME_KEYS as string[], "diplômés"];

    const wb = new ExcelJS.Workbook();
    wb.creator = "ERP UIB";
    const ws = wb.addWorksheet(feuille, { views: [{ state: "frozen", ySplit: 1 }] });
    ws.addRow(headers);
    ws.getRow(1).eachCell((c) => {
      c.font = { bold: true };
      c.alignment = { wrapText: true, vertical: "middle" };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD9E1F2" } };
    });
    ws.getRow(1).height = 90;
    ws.columns.forEach((col) => (col.width = 22));
    // Tout en texte : préserve les zéros initiaux (CNE, codes) et les formats JJ/MM/AAAA.
    for (const l of controle.lignes) ws.addRow(keys.map((k) => (l.ligne as unknown as Record<string, string>)[k] ?? ""));
    ws.eachRow((row, i) => i > 1 && row.eachCell((c) => (c.numFmt = "@")));

    const anomalies = controle.lignes.flatMap((l) => l.anomalies.map((a) => [l.nomComplet, l.filiere, a.champ, a.message]));
    if (anomalies.length) {
      const wa = wb.addWorksheet("Anomalies (à corriger)");
      wa.addRow(["Étudiant", "Filière", "Champ", "Anomalie"]).font = { bold: true };
      anomalies.forEach((a) => wa.addRow(a));
      wa.columns = [{ width: 30 }, { width: 40 }, { width: 18 }, { width: 90 }];
    }

    const buffer = Buffer.from(await wb.xlsx.writeBuffer());
    const nom = `${type === "etudiants" ? "liste_des_etudiants" : "liste_des_diplomes"}_${controle.annee.libelle.replace(/\W+/g, "-")}.xlsx`;
    return { buffer, nom, ...controle };
  }

  // ── Mise à jour du dossier Ministère d'un étudiant ──────────

  /**
   * Refuse l'accès à un étudiant hors du périmètre (campus, ou école d'au moins une inscription).
   * Un étudiant sans aucune inscription reste accessible à l'école qui l'importe.
   */
  private async verifierPerimetre(
    db: Prisma.TransactionClient | PrismaService,
    etudiantId: number,
    p: Perimetre,
  ) {
    const etudiant = await db.etudiant.findUnique({
      where: { id_etudiant: etudiantId },
      select: {
        campus_id: true,
        inscriptions: { select: { filiere: { select: { departement: { select: { ecole_id: true } } } } } },
      },
    });
    if (!etudiant) throw new NotFoundException(`Étudiant #${etudiantId} introuvable.`);
    if (p.campusId && etudiant.campus_id !== p.campusId) throw new ForbiddenException("Étudiant hors de votre campus.");
    const ecoles = etudiant.inscriptions.map((i) => i.filiere.departement.ecole_id);
    if (p.ecoleId && ecoles.length && !ecoles.includes(p.ecoleId))
      throw new ForbiddenException("Étudiant rattaché à une autre école.");
  }

  async updateDossier(etudiantId: number, dto: UpdateDossierMinistereDto, p: Perimetre) {
    await this.verifierPerimetre(this.prisma, etudiantId, p);

    // Ramène les valeurs saisies à leur libellé officiel ; refuse ce qui n'existe pas.
    const officiel = <T>(v: string | null | undefined, trouver: (x: string) => T | null, champ: string) => {
      if (v === undefined || v === null) return v;
      const t = trouver(v);
      if (!t) throw new BadRequestException(`${champ} « ${v} » absent de la nomenclature.`);
      return t;
    };
    const pays = officiel(dto.pays_origine, trouverPays, "Pays");
    const diplome = officiel(dto.diplome_acces, trouverDiplome, "Diplôme");
    const lieu = officiel(dto.lieu_obtention_diplome, trouverProvince, "Lieu d'obtention");
    const serie = officiel(dto.bac_serie, trouverSerieBac, "Série du bac");

    const { nom_ar, prenom_ar, cin, passeport, sexe, date_naissance, code_massar, ...reste } = dto;
    try {
      await this.prisma.etudiant.update({
        where: { id_etudiant: etudiantId },
        data: {
          ...reste,
          ...(pays !== undefined && { pays_origine: pays }),
          ...(diplome !== undefined && { diplome_acces: diplome }),
          ...(lieu !== undefined && { lieu_obtention_diplome: lieu }),
          ...(serie !== undefined && { bac_serie: serie?.code ?? null }),
          // « be » n'est pas un code : il est déduit à la déclaration (pays ou bac étranger).
          ...(code_massar !== undefined && {
            code_massar: !code_massar || code_massar.toLowerCase() === MASSAR_HORS_SYSTEME ? null : code_massar.toUpperCase(),
          }),
          personne: {
            update: {
              ...(nom_ar !== undefined && { nom_ar }),
              ...(prenom_ar !== undefined && { prenom_ar }),
              ...(cin !== undefined && { cin: cin?.toUpperCase() ?? null }),
              ...(passeport !== undefined && { passeport: passeport?.toUpperCase() ?? null }),
              ...(sexe !== undefined && { sexe }),
              ...(date_naissance !== undefined && { date_naissance: new Date(date_naissance) }),
            },
          },
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
        throw new ConflictException("CIN, passeport ou code Massar déjà utilisé par un autre étudiant.");
      throw e;
    }
    return this.dossier(etudiantId, p);
  }

  async dossier(etudiantId: number, perimetre: Perimetre) {
    await this.verifierPerimetre(this.prisma, etudiantId, perimetre);
    const e = await this.prisma.etudiant.findUnique({ where: { id_etudiant: etudiantId }, include: { personne: true } });
    if (!e) throw new NotFoundException(`Étudiant #${etudiantId} introuvable.`);
    const { personne: p } = e;
    return {
      id_etudiant: e.id_etudiant,
      nom: p.nom, prenom: p.prenom, nom_ar: p.nom_ar, prenom_ar: p.prenom_ar, cin: p.cin, passeport: p.passeport,
      sexe: normaliserSexe(p.sexe), date_naissance: p.date_naissance, nationalite: p.nationalite,
      code_massar: e.code_massar, pays_origine: e.pays_origine, diplome_acces: e.diplome_acces,
      specialite_diplome_acces: e.specialite_diplome_acces, mention_diplome_acces: e.mention_diplome_acces,
      lieu_obtention_diplome: e.lieu_obtention_diplome, premiere_annee_inscription: e.premiere_annee_inscription,
      bac_serie: e.bac_serie, bac_annee: e.bac_annee, bac_mention: e.bac_mention, handicap: e.handicap,
      est_resident: e.est_resident, est_fonctionnaire: e.est_fonctionnaire, est_en_mobilite: e.est_en_mobilite,
      annexe_affectation: e.annexe_affectation, documents_fournis: e.documents_fournis,
    };
  }

  // ── Import d'un fichier au format « Liste des étudiants » ───

  /** Lit le 1er onglet ; une ligne par étudiant, colonnes dans l'ordre du gabarit. */
  async lireFichier(buffer: Buffer): Promise<{ numero: number; ligne: LigneEtudiant }[]> {
    const wb = new ExcelJS.Workbook();
    try {
      await wb.xlsx.load(buffer as unknown as ArrayBuffer);
    } catch {
      throw new BadRequestException("Fichier illisible : enregistrez-le au format Excel .xlsx.");
    }
    const ws = wb.worksheets[0];
    if (!ws) throw new BadRequestException("Le fichier ne contient aucune feuille.");
    if (ws.columnCount < 18)
      throw new BadRequestException("Colonnes manquantes : utilisez le gabarit « Liste des étudiants » du Ministère.");

    const valeur = (c: ExcelJS.Cell) => {
      const v = c.value;
      if (v instanceof Date) return formatDateJJMMAAAA(v);
      if (v && typeof v === "object" && "text" in v) return texte((v as { text: unknown }).text);
      if (v && typeof v === "object" && "result" in v) return texte((v as { result: unknown }).result);
      return texte(v);
    };

    const lignes: { numero: number; ligne: LigneEtudiant }[] = [];
    ws.eachRow((row, numero) => {
      if (numero === 1) return;
      const brut = ETUDIANT_KEYS.map((_, i) => valeur(row.getCell(i + 1)));
      if (brut.every((v) => !v)) return;
      const l = Object.fromEntries(ETUDIANT_KEYS.map((k, i) => [k, brut[i]])) as unknown as LigneEtudiant;
      lignes.push({
        numero,
        ligne: {
          ...l,
          massar: l.massar.toLowerCase() === "be" ? "be" : l.massar.toUpperCase(),
          cnie: l.cnie.toUpperCase(),
          passeport: l.passeport.toUpperCase(),
          sexe: normaliserSexe(l.sexe),
          pays: trouverPays(l.pays) ?? l.pays,
          diplomeAcces: trouverDiplome(l.diplomeAcces) ?? l.diplomeAcces,
          lieuObtention: trouverProvince(l.lieuObtention) ?? l.lieuObtention,
          situation: l.situation.toUpperCase(),
          mention: normaliserMention(l.mention),
          handicap: (l.handicap || "N").toUpperCase(),
          resident: (l.resident || "N").toUpperCase(),
          fonctionnaire: (l.fonctionnaire || "N").toUpperCase(),
          mobilite: (l.mobilite || "N").toUpperCase(),
          bourse: (l.bourse || "0").replace("%", "").replace(",", ".").trim(),
          anneeBac: formatAnneeUniversitaire(l.anneeBac),
          premiereAnnee: formatAnneeUniversitaire(l.premiereAnnee),
        },
      });
    });
    if (!lignes.length) throw new BadRequestException("Aucune ligne étudiant trouvée dans le fichier.");
    if (lignes.length > 2000) throw new BadRequestException("2000 lignes maximum par import.");
    return lignes;
  }

  /**
   * Contrôle (dryRun) puis importe : met à jour l'étudiant s'il existe (Massar, CIN ou passeport),
   * sinon le crée avec son compte, puis l'inscrit pour l'année. Chaque ligne est atomique.
   */
  async importer(
    buffer: Buffer,
    opts: { anneeId?: number; campusId?: number; ecoleId?: number; perimetreCampusId?: number; dryRun: boolean },
  ) {
    const annee = await this.annee(opts.anneeId);
    if (!opts.campusId) throw new BadRequestException("Campus requis pour l'import.");
    const campus = await this.prisma.campus.findUnique({ where: { id_campus: opts.campusId } });
    if (!campus) throw new BadRequestException(`Campus #${opts.campusId} introuvable.`);

    const filieres = await this.prisma.filiere.findMany({
      where: { code_ministere: { not: null }, ...(opts.ecoleId && { departement: { ecole_id: opts.ecoleId } }) },
      include: { accreditations: true },
    });
    const parCode = new Map(
      filieres.flatMap((f) => [f.code_ministere!, ...f.accreditations.map((a) => a.code_ministere)].map((c) => [c.toUpperCase(), f] as const)),
    );
    const niveaux = new Map((await this.prisma.niveauEtude.findMany()).map((n) => [n.code, n]));

    const lignes = await this.lireFichier(buffer);
    const reference = new Date();
    const resultats: { numero: number; nomComplet: string; statut: "valide" | "cree" | "mis_a_jour" | "erreur"; anomalies: Anomalie[] }[] = [];

    for (const { numero, ligne } of lignes) {
      const anomalies = validerLigneEtudiant(ligne, reference);
      const filiere = parCode.get(ligne.codeFiliere.toUpperCase());
      if (ligne.codeFiliere && !filiere)
        anomalies.push({ champ: "codeFiliere", message: `Aucune filière de votre périmètre n'est rattachée au code ${ligne.codeFiliere}.` });
      const niveauCode = filiere ? CANONICAL_LEVELS_BY_TYPE[filiere.type]?.[Number(ligne.niveau) - 1]?.code : undefined;
      const niveau = niveauCode ? niveaux.get(niveauCode) : undefined;
      if (filiere && !niveau && !anomalies.some((a) => a.champ === "niveau")) anomalies.push({ champ: "niveau", message: `Niveau ${ligne.niveau} inexistant pour une filière ${filiere.type}.` });

      const nomComplet = `${ligne.prenom} ${ligne.nom}`.trim();
      if (anomalies.length || opts.dryRun) {
        resultats.push({ numero, nomComplet, statut: anomalies.length ? "erreur" : "valide", anomalies });
        continue;
      }
      try {
        const statut = await this.enregistrerLigne(ligne, {
          annee, campusId: campus.id_campus, filiere: filiere!, niveauId: niveau!.id_niveau,
          perimetre: { ecoleId: opts.ecoleId, campusId: opts.perimetreCampusId },
        });
        resultats.push({ numero, nomComplet, statut, anomalies: [] });
      } catch (e) {
        const message =
          e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002"
            ? "Doublon : CIN, passeport ou Massar déjà utilisé par un autre étudiant."
            : e instanceof Error ? e.message : String(e);
        this.logger.warn(`Import ligne ${numero} : ${message}`);
        resultats.push({ numero, nomComplet, statut: "erreur", anomalies: [{ champ: "ligne", message }] });
      }
    }

    const compte = (s: string) => resultats.filter((r) => r.statut === s).length;
    return {
      annee: { id: annee.id_annee, libelle: annee.libelle },
      dryRun: opts.dryRun,
      total: resultats.length,
      valides: compte("valide"),
      crees: compte("cree"),
      misAJour: compte("mis_a_jour"),
      erreurs: compte("erreur"),
      resultats,
    };
  }

  private async enregistrerLigne(
    l: LigneEtudiant,
    ctx: { annee: { id_annee: number }; campusId: number; filiere: { id_filiere: number }; niveauId: number; perimetre: Perimetre },
  ): Promise<"cree" | "mis_a_jour"> {
    return this.prisma.$transaction(async (tx) => {
      const massar = l.massar !== "be" ? l.massar : null;
      const existant = await tx.etudiant.findFirst({
        where: {
          OR: [
            ...(massar ? [{ code_massar: massar }] : []),
            ...(l.cnie ? [{ personne: { cin: l.cnie } }] : []),
            ...(l.passeport ? [{ personne: { passeport: l.passeport } }] : []),
          ],
        },
      });
      // Ne jamais modifier, via un doublon d'identité, un étudiant d'une autre école/campus.
      if (existant) await this.verifierPerimetre(tx, existant.id_etudiant, ctx.perimetre);

      const personne = {
        nom: l.nom,
        prenom: l.prenom,
        cin: l.cnie || null,
        passeport: l.passeport || null,
        sexe: l.sexe,
        date_naissance: parseDateJJMMAAAA(l.dateNaissance),
        nationalite: l.pays,
      };
      const dossier = {
        code_massar: massar,
        pays_origine: l.pays,
        diplome_acces: l.diplomeAcces,
        specialite_diplome_acces: l.specialite || null,
        mention_diplome_acces: l.mention,
        lieu_obtention_diplome: l.lieuObtention,
        premiere_annee_inscription: l.premiereAnnee,
        bac_serie: trouverSerieBac(l.serieBac)!.code,
        bac_annee: Number(l.anneeBac.slice(5)),
        handicap: l.handicap,
        est_resident: l.resident === "O",
        est_fonctionnaire: l.fonctionnaire === "O",
        est_en_mobilite: l.mobilite === "O",
        documents_fournis: l.documents || null,
        annexe_affectation: l.annexe || null,
      };

      let etudiantId: number;
      if (existant) {
        await tx.etudiant.update({ where: { id_etudiant: existant.id_etudiant }, data: { ...dossier, personne: { update: personne } } });
        etudiantId = existant.id_etudiant;
      } else {
        const email = await this.emailAcademiqueLibre(tx, l.prenom, l.nom);
        const p = await tx.personne.create({ data: { ...personne, email_academique: email } });
        // Mot de passe aléatoire inconnu de tous : l'étudiant choisit le sien via « Mot de passe oublié »
        // (ce parcours ignore les comptes sans mot de passe).
        const motDePasse = await bcrypt.hash(randomBytes(24).toString("base64url"), 10);
        await tx.compteUtilisateur.create({
          data: {
            personne_id: p.id_personne, email_connexion: email, mot_de_passe_hash: motDePasse,
            role_principal: "ETUDIANT", email_verifie: true,
          },
        });
        const e = await tx.etudiant.create({
          data: { ...dossier, personne_id: p.id_personne, campus_id: ctx.campusId, code_apogee: `UIB-${massar ?? l.passeport ?? l.cnie}` },
        });
        etudiantId = e.id_etudiant;
      }

      const inscription = await tx.inscriptionAnnuelle.upsert({
        where: { etudiant_id_annee_id: { etudiant_id: etudiantId, annee_id: ctx.annee.id_annee } },
        update: { filiere_id: ctx.filiere.id_filiere, niveau_id: ctx.niveauId, est_redoublant: l.situation === "R" },
        create: {
          etudiant_id: etudiantId,
          annee_id: ctx.annee.id_annee,
          filiere_id: ctx.filiere.id_filiere,
          niveau_id: ctx.niveauId,
          est_redoublant: l.situation === "R",
          status: "VALIDEE",
        },
      });
      await autoAssignSections(tx, {
        filiereId: ctx.filiere.id_filiere,
        anneeId: ctx.annee.id_annee,
        niveauId: ctx.niveauId,
        inscriptionId: inscription.id_inscription,
      });
      return existant ? "mis_a_jour" : "cree";
    });
  }

  /** prenom.nom@uib.ma, suffixé d'un compteur si déjà pris (même règle que EtudiantsService). */
  private async emailAcademiqueLibre(tx: Prisma.TransactionClient, prenom: string, nom: string) {
    const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
    const base = `${slug(prenom)}.${slug(nom)}`;
    for (let i = 0; ; i++) {
      const email = `${base}${i || ""}@uib.ma`;
      const pris =
        (await tx.personne.findUnique({ where: { email_academique: email } })) ||
        (await tx.compteUtilisateur.findUnique({ where: { email_connexion: email } }));
      if (!pris) return email;
    }
  }
}
