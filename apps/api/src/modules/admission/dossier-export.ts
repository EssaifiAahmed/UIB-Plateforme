import { deflateRawSync } from "zlib";

// ── ZIP (format PKWARE de base, méthode deflate) : quelques dizaines de fichiers par dossier, tout en mémoire ──

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export const crc32 = (buf: Buffer) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** Archive ZIP des fichiers donnés (noms en UTF-8). */
export function creerZip(fichiers: { nom: string; contenu: Buffer }[], date = new Date()): Buffer {
  const heure = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const jour = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const locaux: Buffer[] = [];
  const centraux: Buffer[] = [];
  let decalage = 0;

  for (const { nom, contenu } of fichiers) {
    const nomOctets = Buffer.from(nom, "utf8");
    const compresse = deflateRawSync(contenu);
    const crc = crc32(contenu);
    // En-tête commun : version, drapeaux (bit 11 = noms UTF-8), méthode 8 (deflate), date, CRC, tailles, longueur du nom.
    const commun = (b: Buffer, o: number) => {
      b.writeUInt16LE(20, o); b.writeUInt16LE(0x0800, o + 2); b.writeUInt16LE(8, o + 4);
      b.writeUInt16LE(heure, o + 6); b.writeUInt16LE(jour, o + 8); b.writeUInt32LE(crc, o + 10);
      b.writeUInt32LE(compresse.length, o + 14); b.writeUInt32LE(contenu.length, o + 18); b.writeUInt16LE(nomOctets.length, o + 22);
    };
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    commun(local, 4);
    locaux.push(local, nomOctets, compresse);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    commun(central, 6);
    central.writeUInt32LE(decalage, 42);
    centraux.push(central, nomOctets);
    decalage += 30 + nomOctets.length + compresse.length;
  }

  const repertoire = Buffer.concat(centraux);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(fichiers.length, 8);
  fin.writeUInt16LE(fichiers.length, 10);
  fin.writeUInt32LE(repertoire.length, 12);
  fin.writeUInt32LE(decalage, 16);
  return Buffer.concat([...locaux, repertoire, fin]);
}

// ── Nomenclature des dossiers téléchargés ──

const CYCLES: Record<string, string> = {
  LICENCE: "Licence", MASTER: "Master", DOCTORAT: "Doctorat", CYCLE_INGENIEUR: "Ingenieur", PREPA: "Prepa",
};

/** Lettres et chiffres ASCII seulement (accents retirés), mots séparés par « - ». */
export const ascii = (v?: string | null) =>
  String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Nom_Cycle_Année, ex. « ALAMI-Nadir_Licence_1ereAnnee.zip ». */
export function nomZipDossier(nom: string, prenom: string, typeFiliere?: string | null, annee = 1) {
  const cycle = CYCLES[typeFiliere || ""] || "Formation";
  return `${[ascii(nom).toUpperCase(), ascii(prenom)].filter(Boolean).join("-") || "Candidat"}_${cycle}_${annee}${annee === 1 ? "ere" : "eme"}Annee.zip`;
}

/** Pièces du dossier, dans l'ordre du ZIP : champ du dossier → nom du fichier. */
export function piecesDossier(d: any): { nom: string; url?: string | null }[] {
  const sup = d.diploma_type === "bac+4" || d.diploma_type === "bac+5" ? d.diploma_type.replace("bac", "Bac") : "Bac+3";
  return [
    { nom: "Piece_identite", url: d.cin_url },
    { nom: "Photo", url: d.personne?.photo_url },
    { nom: "Diplome_Bac", url: d.diplome_bac_url || d.bac_url },
    { nom: "Releve_notes_Bac", url: d.releve_notes_bac_url || d.releve_notes_url },
    { nom: "Diplome_Bac+2", url: d.diplome_bac2_url },
    { nom: "Releve_notes_Bac+2", url: d.releve_notes_bac2_url },
    { nom: `Diplome_${sup}`, url: d.diplome_bac3_url },
    { nom: `Releve_notes_${sup}`, url: d.releve_notes_bac3_url },
    ...PIECES_BOURSE.map((p) => ({ nom: p.fichier, url: d[p.champ] })),
  ].map((p, i) => ({ ...p, nom: `${String(i + 1).padStart(2, "0")}_${p.nom}` }));
}

/** Pièces de la bourse (colonnes « Fourni / Manquant » de l'export) ; les 4 premières sont exigées pour une demande. */
export const PIECES_BOURSE = [
  { champ: "fich_rsu", fichier: "Bourse_RSU", libelle: "Attestation RSU", obligatoire: true },
  { champ: "bourse_attestation_revenu_url", fichier: "Bourse_Attestation_revenu_DGI", libelle: "Attestation de revenu (DGI)", obligatoire: true },
  { champ: "bourse_attestation_travail_url", fichier: "Bourse_Attestation_travail_salaire", libelle: "Attestation travail / salaire (ou non-travail)", obligatoire: true },
  { champ: "bourse_releve_bancaire_url", fichier: "Bourse_Releve_bancaire_3_mois", libelle: "Relevé bancaire 3 mois", obligatoire: true },
  { champ: "justificatif_bourse_url", fichier: "Bourse_Justificatif", libelle: "Autre justificatif / copie du dossier de bourse", obligatoire: false },
] as const;

/** Situation de bourse choisie par le candidat (mêmes libellés que le site). */
export const BOURSE_STATUTS = { DEJA_ATTRIBUEE: "Bourse déjà attribuée", DEMANDE: "Demande de bourse", NON: "Non" } as const;

/** Dossiers déposés avant les 3 choix : « demande de bourse » si une bourse avait été demandée. */
export const statutBourse = (d: any): keyof typeof BOURSE_STATUTS =>
  d.bourse_statut in BOURSE_STATUTS ? d.bourse_statut : d.demande_bourse ? "DEMANDE" : "NON";

/** Colonnes de l'Excel et lignes de la fiche du ZIP, dans cet ordre. */
export const COLONNES_BOURSE = [
  "Identifiant / score RSU", "Organisme qui a attribué la bourse", "Province", "Parents séparés",
  "Père", "CIN du père", "Profession du père", "Revenu brut annuel du père (DH)",
  "Mère", "CIN de la mère", "Profession de la mère", "Revenu brut annuel de la mère (DH)",
] as const;

/** Informations de bourse saisies par le candidat (page 3 du formulaire). */
export function infosBourse(d: any): Record<(typeof COLONNES_BOURSE)[number], string | number> {
  const p = d.personne || {};
  const revenu = (v: unknown) => (v === null || v === undefined ? "" : Number(v));
  const parent = (vivant: boolean | null | undefined, valeur: unknown) => (vivant === false ? "Décédé(e)" : (valeur as string | number) ?? "");
  return {
    "Identifiant / score RSU": d.bourse_rsu || "",
    "Organisme qui a attribué la bourse": d.bourse_etablissement || "",
    Province: d.bourse_province || "",
    "Parents séparés": p.parents_separes ? "Oui" : "Non",
    Père: parent(p.pere_vivant, p.nom_pere),
    "CIN du père": parent(p.pere_vivant, p.cin_pere),
    "Profession du père": parent(p.pere_vivant, p.profession_pere),
    "Revenu brut annuel du père (DH)": parent(p.pere_vivant, revenu(p.revenu_brut_pere)),
    Mère: parent(p.mere_vivante, p.nom_mere),
    "CIN de la mère": parent(p.mere_vivante, p.cin_mere),
    "Profession de la mère": parent(p.mere_vivante, p.profession_mere),
    "Revenu brut annuel de la mère (DH)": parent(p.mere_vivante, revenu(p.revenu_brut_mere)),
  };
}
