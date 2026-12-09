import { inflateRawSync } from "zlib";
import { crc32, creerZip, nomZipDossier, piecesDossier } from "./dossier-export";

/** Relit l'archive par son répertoire central (comme un outil de décompression). */
function lireZip(zip: Buffer) {
  const fin = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const nombre = zip.readUInt16LE(fin + 10);
  let o = zip.readUInt32LE(fin + 16);
  const fichiers: { nom: string; contenu: Buffer; utf8: boolean }[] = [];
  for (let i = 0; i < nombre; i++) {
    expect(zip.readUInt32LE(o)).toBe(0x02014b50);
    const [drapeaux, crc, taille, longueurNom, local] = [zip.readUInt16LE(o + 8), zip.readUInt32LE(o + 16), zip.readUInt32LE(o + 24), zip.readUInt16LE(o + 28), zip.readUInt32LE(o + 42)];
    const nom = zip.toString("utf8", o + 46, o + 46 + longueurNom);
    const debut = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const contenu = inflateRawSync(zip.subarray(debut, debut + zip.readUInt32LE(local + 18)));
    expect(contenu.length).toBe(taille);
    expect(crc32(contenu)).toBe(crc);
    fichiers.push({ nom, contenu, utf8: (drapeaux & 0x0800) !== 0 });
    o += 46 + longueurNom;
  }
  return fichiers;
}

describe("export du dossier candidat", () => {
  it("crc32 : valeur de référence", () => {
    expect(crc32(Buffer.from("123456789"))).toBe(0xcbf43926);
  });

  it("ZIP relisible : noms UTF-8, contenus et CRC intacts", () => {
    const pdf = Buffer.from("%PDF-1.4 " + "x".repeat(5000));
    const fichiers = lireZip(creerZip([{ nom: "01_Pièce_identité.pdf", contenu: pdf }, { nom: "vide.txt", contenu: Buffer.alloc(0) }]));
    expect(fichiers.map((f) => f.nom)).toEqual(["01_Pièce_identité.pdf", "vide.txt"]);
    expect(fichiers[0].contenu.equals(pdf)).toBe(true);
    expect(fichiers.every((f) => f.utf8)).toBe(true);
  });

  it("nom du ZIP : Nom_Cycle_Année sans accents", () => {
    expect(nomZipDossier("Alami", "Nadir", "LICENCE", 1)).toBe("ALAMI-Nadir_Licence_1ereAnnee.zip");
    expect(nomZipDossier("El Ghazi", "Hélène", "LICENCE", 3)).toBe("EL-GHAZI-Helene_Licence_3emeAnnee.zip");
    expect(nomZipDossier("Razzoug", "Salma", "DOCTORAT")).toBe("RAZZOUG-Salma_Doctorat_1ereAnnee.zip");
    expect(nomZipDossier("", "", undefined)).toBe("Candidat_Formation_1ereAnnee.zip");
  });

  it("pièces numérotées, diplôme supérieur au bon niveau", () => {
    const pieces = piecesDossier({ diploma_type: "bac+5", cin_url: "a", fich_rsu: "b" });
    expect(pieces[0]).toEqual({ nom: "01_Piece_identite", url: "a" });
    expect(pieces.map((p) => p.nom)).toContain("07_Diplome_Bac+5");
    expect(pieces.find((p) => p.url === "b")?.nom).toBe("09_Bourse_RSU");
  });
});
