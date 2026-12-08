import {
  DIPLOME_HEADERS, DIPLOME_KEYS, ETUDIANT_HEADERS, ETUDIANT_KEYS, formatAnneeUniversitaire, formatDateJJMMAAAA, LigneDiplome, LigneEtudiant, normaliserMention,
  codeFilierePourCampus, massarDeclare, normaliserSexe, villeEtablissement, parseDateJJMMAAAA, REFERENTIELS, suggererCodesFiliere, trouverPays,
  pieceIdentiteAttendue, validerLigneDiplome, validerLigneEtudiant, validerSaisieCandidat,
} from "./ministere.rules";

const REF = new Date(Date.UTC(2026, 11, 5));

const ligneValide = (): LigneEtudiant => ({
  massar: "R130000001", cnie: "AB123456", passeport: "", nom: "RAZZOUG", prenom: "Salma",
  sexe: "F", dateNaissance: "14/09/2004", pays: "Maroc", codeFiliere: "303358P", niveau: "1",
  situation: "N", diplomeAcces: "Baccalauréat", serieBac: "3F33000001", anneeBac: "2025/2026",
  specialite: "", mention: "b", lieuObtention: "Province étrangère", premiereAnnee: "2026/2027",
  handicap: "N", resident: "N", fonctionnaire: "N", bourse: "0", mobilite: "N", documents: "", annexe: "",
});
const champs = (l: LigneEtudiant) => validerLigneEtudiant(l, REF).map((a) => a.champ);

describe("ministere.rules", () => {
  it("référentiels chargés depuis les Excel officiels", () => {
    expect(REFERENTIELS.pays).toContain("Maroc");
    expect(REFERENTIELS.filieresAccreditees.length).toBe(69);
    expect(REFERENTIELS.seriesBac.length).toBe(143);
    expect(ETUDIANT_HEADERS).toHaveLength(ETUDIANT_KEYS.length); // 25 colonnes
    expect(DIPLOME_HEADERS).toHaveLength(DIPLOME_KEYS.length); // 13 colonnes
  });

  it("une ligne complète et conforme ne produit aucune anomalie", () => {
    expect(validerLigneEtudiant(ligneValide(), REF)).toEqual([]);
  });

  it("CNIE obligatoire pour un marocain, passeport pour un étranger", () => {
    expect(champs({ ...ligneValide(), cnie: "" })).toEqual(["cnie"]);
    expect(champs({ ...ligneValide(), cnie: "", pays: "Sénégal" })).toEqual(["passeport"]);
    expect(champs({ ...ligneValide(), cnie: "", pays: "Sénégal", passeport: "A1234567" })).toEqual([]);
  });

  it("pièce d'identité exigée : CNIE pour un marocain, titre de séjour (+ passeport) pour tout étranger", () => {
    expect(pieceIdentiteAttendue("Maroc")).toBe("CNI");
    expect(pieceIdentiteAttendue("Algérie")).toBe("TITRE_SEJOUR");
    expect(pieceIdentiteAttendue("Sénégal")).toBe("TITRE_SEJOUR");
    expect(pieceIdentiteAttendue(null)).toBe("TITRE_SEJOUR");
  });

  it("Massar : format ou « be »", () => {
    expect(champs({ ...ligneValide(), massar: "be" })).toEqual([]);
    expect(champs({ ...ligneValide(), massar: "123" })).toEqual(["massar"]);
  });

  it("âge entre 14 et 70 ans et date réelle", () => {
    expect(champs({ ...ligneValide(), dateNaissance: "01/01/2020" })).toEqual(["dateNaissance"]);
    expect(champs({ ...ligneValide(), dateNaissance: "31/02/2000" })).toEqual(["dateNaissance"]);
  });

  it("niveau limité par la durée de la filière accréditée", () => {
    expect(champs({ ...ligneValide(), niveau: "4" })).toEqual(["niveau"]);
    expect(champs({ ...ligneValide(), codeFiliere: "XXXX" })).toEqual(["codeFiliere"]);
  });

  it("spécialité exigée pour un diplôme post-bac", () => {
    expect(champs({ ...ligneValide(), diplomeAcces: "Licence professionnelle" })).toEqual(["specialite"]);
  });

  it("valeurs codifiées (situation, mention, handicap, O/N, bourse)", () => {
    expect(
      champs({ ...ligneValide(), situation: "X", mention: "z", handicap: "Q", resident: "oui", bourse: "120" }),
    ).toEqual(["situation", "mention", "handicap", "resident", "bourse"]);
  });

  it("bac obtenu avant la première inscription", () => {
    expect(champs({ ...ligneValide(), anneeBac: "2027/2028" })).toEqual(["anneeBac"]);
  });

  it("diplômés : nom arabe en caractères arabes et année cohérente", () => {
    const d: LigneDiplome = {
      massar: "be", cnie: "", passeport: "P99", nom: "DIALLO", prenom: "Awa", nomAr: "", prenomAr: "",
      sexe: "F", dateNaissance: "01/02/2001", pays: "Mali", codeFiliere: "303358P",
      premiereAnnee: "2022/2023", anneeDiplomation: "2025/2026",
    };
    expect(validerLigneDiplome(d, REF)).toEqual([]);
    expect(validerLigneDiplome({ ...d, nomAr: "Diallo", anneeDiplomation: "2020/2021" }, REF).map((a) => a.champ))
      .toEqual(["nomAr", "anneeDiplomation"]);
  });

  it("normalisations", () => {
    expect(formatAnneeUniversitaire("2025-2026")).toBe("2025/2026");
    expect(formatAnneeUniversitaire(2024)).toBe("2023/2024");
    expect(normaliserSexe("Femme")).toBe("F");
    expect(normaliserMention("Très Bien")).toBe("tb");
    expect(normaliserMention(null)).toBe("ns");
    expect(trouverPays("algerie")).toBe("Algérie");
    expect(formatDateJJMMAAAA(parseDateJJMMAAAA("05/12/2026"))).toBe("05/12/2026");
  });

  it("suggère le bon code accrédité pour une filière locale", () => {
    const [premier] = suggererCodesFiliere({ nom: "Licence Infirmier Polyvalent", type: "LICENCE", ecole: "Ecole Suptech Santé" });
    expect(premier.filiere).toBe("Infirmier Polyvalent");
    const [essaouira] = suggererCodesFiliere({ nom: "Licence Infirmier Polyvalent", type: "LICENCE", ecole: "Ecole Suptech Santé", ville: "Essaouira" });
    expect(essaouira.code).toBe("370010A");
    const [mohammedia] = suggererCodesFiliere({ nom: "Licence Maintenance Médicale", type: "LICENCE", ecole: "Ecole Suptech Santé", ville: "Mohammedia" });
    expect(mohammedia.code).toBe("346322H");
    const [cyber] = suggererCodesFiliere({ nom: "Licence Cybersécurité", type: "LICENCE", ecole: "Ecole Suptech Informatique" });
    expect(cyber.code).toBe("303358P");
  });

  it("code filière : celui du campus de l'étudiant, le plus récent", () => {
    const accs = [
      { code_ministere: "346322H", campus_id: 1, annee_accreditation: 2023 }, // Maintenance médicale, Mohammedia
      { code_ministere: "363879Y", campus_id: 2, annee_accreditation: 2024 }, // même filière, Essaouira
      { code_ministere: "999999Z", campus_id: 1, annee_accreditation: 2026 }, // renouvellement Mohammedia
    ];
    expect(codeFilierePourCampus(accs, 2, "999999Z")).toBe("363879Y");
    expect(codeFilierePourCampus(accs, 1, "999999Z")).toBe("999999Z");
    expect(codeFilierePourCampus(accs.slice(0, 1), 2, "346322H")).toBe(""); // pas accréditée à Essaouira
    expect(codeFilierePourCampus([], 2, "346322H")).toBe("346322H"); // ancien rattachement sans campus
    expect(villeEtablissement("Ecole Supérieure en Génie Biomédical et des Techniques de Santé Essaouira")).toBe("Essaouira");
    expect(villeEtablissement("Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE")).toBe("Mohammedia");
  });

  describe("inscription en ligne : saisie du candidat", () => {
    const saisie = () => ({
      pays: "maroc", massar: "r130000001", nomAr: "رزوق", prenomAr: "سلمى", diplomeAcces: "baccalaureat",
      specialite: "", serieBac: "3f33000001", anneeBac: "2025", mention: "Très bien", lieuObtention: "préfecture: rabat", handicap: "",
    });
    const champsKo = (s: Parameters<typeof validerSaisieCandidat>[0]) => validerSaisieCandidat(s, REF).anomalies.map((a) => a.champ);

    it("normalise une saisie correcte vers les valeurs officielles", () => {
      const { valeurs, anomalies } = validerSaisieCandidat(saisie(), REF);
      expect(anomalies).toEqual([]);
      expect(valeurs).toEqual({
        pays: "Maroc", massar: "R130000001", nomAr: "رزوق", prenomAr: "سلمى", diplomeAcces: "Baccalauréat",
        serieBac: "3F33000001", anneeBac: 2025, mention: "tb", lieuObtention: "Préfecture: Rabat", handicap: "N",
        anneeDiplome: null, etablissementDiplome: null, mentionBac: null, provinceBac: null,
      });
    });

    it("Bac+3 : diplôme du bon niveau, année, établissement, mention et province du bac", () => {
      const bac3 = {
        ...saisie(), anneeBac: "2021", niveau: "bac+3", diplomeAcces: "Licence professionnelle", specialite: "Biologie",
        anneeDiplome: "2024", etablissementDiplome: "FST Mohammedia", mentionBac: "Bien", provinceBac: "préfecture: rabat",
      };
      const { valeurs, anomalies } = validerSaisieCandidat(bac3, REF);
      expect(anomalies).toEqual([]);
      expect(valeurs).toMatchObject({ anneeDiplome: 2024, etablissementDiplome: "FST Mohammedia", mentionBac: "b", provinceBac: "Préfecture: Rabat" });
      expect(champsKo({ ...bac3, diplomeAcces: "Brevet de Technicien Supérieur" })).toEqual(["diplomeAcces"]); // niveau Bac+2
      expect(champsKo({ ...bac3, anneeDiplome: "2020", etablissementDiplome: "", mentionBac: "", provinceBac: "Nulle part" }))
        .toEqual(["anneeDiplome", "etablissementDiplome", "mentionBac", "provinceBac"]);
    });

    it("Bac+4 et Bac+5 : diplôme vérifié dans la liste de son niveau", () => {
      const sup = { ...saisie(), anneeBac: "2018", specialite: "Informatique", anneeDiplome: "2024", etablissementDiplome: "FST Mohammedia", mentionBac: "Bien", provinceBac: "préfecture: rabat" };
      expect(champsKo({ ...sup, niveau: "bac+4", diplomeAcces: "Bac + 4 ans" })).toEqual([]);
      expect(champsKo({ ...sup, niveau: "bac+5", diplomeAcces: "Master spécialisé" })).toEqual([]);
      expect(champsKo({ ...sup, niveau: "bac+5", diplomeAcces: "Diplôme d'ingénieur d'état" })).toEqual([]);
      expect(champsKo({ ...sup, niveau: "bac+5", diplomeAcces: "Licence professionnelle" })).toEqual(["diplomeAcces"]);
      expect(champsKo({ ...sup, niveau: "bac+4", diplomeAcces: "Master" })).toEqual(["diplomeAcces"]);
    });

    it("Massar obligatoire pour tous (« be » hors système marocain) ; nom arabe obligatoire pour un marocain seulement", () => {
      expect(champsKo({ ...saisie(), massar: "", nomAr: "", prenomAr: "" })).toEqual(["massar", "nomAr", "prenomAr"]);
      const etranger = { ...saisie(), pays: "Sénégal", nomAr: "", prenomAr: "", serieBac: "E3", lieuObtention: "Province étrangère" };
      expect(champsKo({ ...etranger, massar: "" })).toEqual(["massar"]);
      expect(champsKo({ ...etranger, massar: "be" })).toEqual([]);
      expect(champsKo({ ...saisie(), massar: "12345", nomAr: "Razzoug" })).toEqual(["massar", "nomAr"]);
    });

    it("bac étranger : « be » accepté pour un marocain, avec une série étrangère", () => {
      const { valeurs, anomalies } = validerSaisieCandidat({ ...saisie(), massar: "BE", serieBac: "E3", lieuObtention: "Province étrangère" }, REF);
      expect(anomalies).toEqual([]);
      expect(valeurs.massar).toBe("be");
      expect(champsKo({ ...saisie(), massar: "be" })).toEqual(["serieBac"]); // série marocaine incohérente
    });

    it("Massar déclaré : code saisi, sinon « be » pour un étranger ou un bac étranger", () => {
      expect(massarDeclare("R130000001", "Maroc", "3F33000001")).toBe("R130000001");
      expect(massarDeclare(null, "Sénégal", null)).toBe("be");
      expect(massarDeclare(null, "Maroc", "E3")).toBe("be");
      expect(massarDeclare(null, "Maroc", "3F33000001")).toBe("");
    });

    it("refuse les valeurs hors nomenclature et les incohérences", () => {
      expect(champsKo({ pays: "Atlantide", serieBac: "ZZ", anneeBac: "2030", lieuObtention: "Nulle part", diplomeAcces: "Licence", specialite: "", handicap: "Q" }))
        .toEqual(["pays", "massar", "specialite", "serieBac", "anneeBac", "lieuObtention", "handicap"]);
    });
  });
});
