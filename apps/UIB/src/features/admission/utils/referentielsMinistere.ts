import { useEffect, useState } from "react";
import { erpApi } from "../../../lib/erpApi";

/** Nomenclatures officielles du Ministère, servies par l'ERP (GET /ministere/referentiels, public). */
export type ReferentielsMinistere = {
  pays: string[];
  provinces: string[];
  diplomes: string[];
  seriesBac: { code: string; libelle: string; type: "Marocain" | "Etranger" }[];
  /** Diplômes d'accès proposés selon le niveau (Bac+2 à Bac+5). */
  diplomesParNiveau: Record<string, string[]>;
  /** Régions du Maroc (formulaire de bourse). */
  regions: string[];
};

export const PAYS_MAROC = "Maroc";
/** Candidats algériens : titre de séjour à la place de la CNIE, en plus du passeport. */
export const PAYS_TITRE_SEJOUR = "Algérie";

export type PieceIdentite = "CNI" | "TITRE_SEJOUR" | "PASSPORT";

/** Même règle que l'ERP : CNIE (Maroc), titre de séjour + passeport (Algérie), passeport (autres pays). */
export const pieceIdentitePour = (pays?: string): PieceIdentite =>
  pays === PAYS_MAROC ? "CNI" : pays === PAYS_TITRE_SEJOUR ? "TITRE_SEJOUR" : "PASSPORT";
export const DIPLOME_BAC = "Baccalauréat";
export const PROVINCE_ETRANGERE = "Province étrangère";

export const MENTIONS: Record<string, string> = {
  p: "Passable", ab: "Assez bien", b: "Bien", tb: "Très bien", e: "Excellent", ns: "Non spécifiée",
};

export const HANDICAPS: Record<string, string> = {
  N: "Aucun handicap", A: "Auditif", M: "Moteur", V: "Visuel", AM: "Auditif et moteur",
  AV: "Auditif et visuel", MV: "Moteur et visuel", T: "Auditif, moteur et visuel", XX: "Autre handicap",
};

let cache: Promise<ReferentielsMinistere> | null = null;

const charger = () => {
  cache ??= erpApi.get<ReferentielsMinistere>("/ministere/referentiels").then((r) => r.data);
  cache.catch(() => { cache = null; }); // permet de réessayer après une erreur réseau
  return cache;
};

export const useReferentielsMinistere = () => {
  const [refs, setRefs] = useState<ReferentielsMinistere | null>(null);
  const [erreur, setErreur] = useState(false);
  useEffect(() => {
    let actif = true;
    charger()
      .then((r) => actif && setRefs(r))
      .catch(() => actif && setErreur(true));
    return () => { actif = false; };
  }, []);
  return { refs, erreur };
};

/** Libellé officiel correspondant à une saisie (accents et majuscules ignorés), ou null. */
export const valeurOfficielle = (liste: string[] | undefined, saisie?: string) => {
  const cle = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const s = cle(saisie || "");
  return s ? liste?.find((v) => cle(v) === s) ?? null : null;
};
