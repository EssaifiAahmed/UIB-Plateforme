import * as fs from "fs";
import * as path from "path";
import PDFDocument = require("pdfkit");
import {
  DIPLOMES_MINISTERE,
  HANDICAPS_MINISTERE,
  MENTIONS_DIPLOME_MINISTERE,
  SERIES_BAC_MINISTERE,
} from "../../common/nomenclatures/ministere-nomenclatures";

const UIB_BLUE = "#00599C";
const TEXT_DARK = "#1E293B";
const TEXT_MUTED = "#475569";
const BORDER_COLOR = "#CBD5E1";
const HEADER_BG = "#F8FAFC";

function resolveUibLogoPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), "assets/uib-logo.png"),
    path.resolve(process.cwd(), "apps/api/assets/uib-logo.png"),
    path.resolve(__dirname, "../../../../assets/uib-logo.png"),
    path.resolve(process.cwd(), "../UIB/src/assets/uib-logo.png"),
    path.resolve(process.cwd(), "apps/UIB/src/assets/uib-logo.png"),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

function formatDateFr(value?: Date | string | null, withTime = false): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  if (withTime) {
    return d.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function formatMention(code?: string | null): string {
  if (!code) return "—";
  const found = MENTIONS_DIPLOME_MINISTERE.find((m) => m.code === code);
  return found ? found.label : code;
}

function formatSerieBac(code?: string | null): string {
  if (!code) return "—";
  const found = SERIES_BAC_MINISTERE.find((s) => s.code === code);
  return found ? `${found.labelFr} (${found.code})` : code;
}

function formatDiplome(code?: string | null): string {
  if (!code) return "—";
  const found = DIPLOMES_MINISTERE.find((d) => d.code === code);
  return found ? found.label : code;
}

function formatHandicap(code?: string | null): string {
  if (!code) return "Non";
  const found = HANDICAPS_MINISTERE.find((h) => h.code === code);
  return found ? found.label : code;
}

function getBottomLimit(doc: PDFKit.PDFDocument): number {
  return doc.page.height - doc.page.margins.bottom - 26;
}

function ensureSpace(doc: PDFKit.PDFDocument, y: number, neededHeight: number): number {
  if (y + neededHeight > getBottomLimit(doc)) {
    doc.addPage();
    return doc.page.margins.top;
  }
  return y;
}

function drawSectionHeading(doc: PDFKit.PDFDocument, x: number, y: number, title: string, minContentHeight = 42): number {
  const safeY = ensureSpace(doc, y, 14 + minContentHeight);
  doc
    .fillColor(TEXT_DARK)
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .text(title, x, safeY, { lineBreak: false });
  return safeY + 14;
}

type TableItem = { type: "subheader"; title: string } | { type: "row"; label: string; value: string };

function measureRowHeight(doc: PDFKit.PDFDocument, value: string, valueW: number): number {
  doc.font("Helvetica-Bold").fontSize(8);
  const textH = doc.heightOfString(value || "—", { width: valueW - 14, align: "center" });
  return Math.max(16, Math.ceil(textH) + 7);
}

function drawKeyValueTable(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  rows: TableItem[],
): number {
  const labelW = 155;
  const valueW = width - labelW;
  const subH = 17;
  const bottomLimit = getBottomLimit(doc);

  let curY = y;
  let segmentStartY = y;

  const closeSegmentBorder = () => {
    if (curY > segmentStartY) {
      doc.rect(x, segmentStartY, width, curY - segmentStartY).strokeColor(BORDER_COLOR).lineWidth(0.75).stroke();
    }
  };

  for (let i = 0; i < rows.length; i++) {
    const item = rows[i];

    // Calculate needed height: keep subheader + its immediate rows together when possible
    let needed = 0;
    if (item.type === "subheader") {
      needed = subH;
      for (let j = i + 1; j < rows.length && rows[j].type === "row"; j++) {
        needed += measureRowHeight(doc, (rows[j] as { type: "row"; value: string }).value, valueW);
      }
      // If the block is taller than a whole page, just ensure subheader + first row fit
      if (needed > bottomLimit - doc.page.margins.top) {
        needed = subH + (rows[i + 1]?.type === "row" ? measureRowHeight(doc, (rows[i + 1] as { type: "row"; value: string }).value, valueW) : 0);
      }
    } else {
      needed = measureRowHeight(doc, item.value, valueW);
    }

    if (curY + needed > bottomLimit) {
      closeSegmentBorder();
      doc.addPage();
      curY = doc.page.margins.top;
      segmentStartY = curY;
    }

    if (curY > segmentStartY) {
      doc.moveTo(x, curY).lineTo(x + width, curY).strokeColor(BORDER_COLOR).lineWidth(0.5).stroke();
    }

    if (item.type === "subheader") {
      doc.rect(x, curY, width, subH).fill(HEADER_BG);
      doc
        .fillColor(UIB_BLUE)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(item.title, x + 6, curY + 4, { width: width - 12, align: "center", lineBreak: false });
      curY += subH;
    } else {
      const valText = item.value || "—";
      const rowH = measureRowHeight(doc, valText, valueW);

      doc
        .fillColor(TEXT_MUTED)
        .font("Helvetica")
        .fontSize(8)
        .text(`${item.label} :`, x + 8, curY + 4, { width: labelW - 12, lineBreak: false });
      doc
        .fillColor(TEXT_DARK)
        .font("Helvetica-Bold")
        .fontSize(8)
        .text(valText, x + labelW + 6, curY + 4, {
          width: valueW - 14,
          align: "center",
        });
      doc.moveTo(x + labelW, curY).lineTo(x + labelW, curY + rowH).strokeColor("#E2E8F0").lineWidth(0.5).stroke();
      curY += rowH;
    }
  }

  closeSegmentBorder();
  return curY;
}

function drawHorizontalGridTable(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  headers: string[],
  values: string[],
): number {
  const colW = width / headers.length;
  const headerH = 17;
  const valH = 17;
  const safeY = ensureSpace(doc, y, headerH + valH);

  doc.rect(x, safeY, width, headerH).fill(HEADER_BG);
  for (let i = 0; i < headers.length; i++) {
    const cellX = x + i * colW;
    doc
      .fillColor(TEXT_MUTED)
      .font("Helvetica-Bold")
      .fontSize(7.5)
      .text(headers[i], cellX + 4, safeY + 5, { width: colW - 8, align: "center", ellipsis: true });
    doc
      .fillColor(TEXT_DARK)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text(values[i] || "—", cellX + 4, safeY + headerH + 5, { width: colW - 8, align: "center", ellipsis: true });
    if (i > 0) {
      doc.moveTo(cellX, safeY).lineTo(cellX, safeY + headerH + valH).strokeColor(BORDER_COLOR).lineWidth(0.5).stroke();
    }
  }
  doc.moveTo(x, safeY + headerH).lineTo(x + width, safeY + headerH).strokeColor(BORDER_COLOR).lineWidth(0.5).stroke();
  doc.rect(x, safeY, width, headerH + valH).strokeColor(BORDER_COLOR).lineWidth(0.75).stroke();
  return safeY + headerH + valH;
}

export async function buildAdmissionReceiptPdf(dossier: any): Promise<{ buffer: Buffer; filename: string }> {
  const personne = dossier?.candidat?.personne || dossier?.personne || {};
  const submissionDate = dossier?.date_soumission ? new Date(dossier.date_soumission) : new Date();
  const receiptNumber = `UIB-${dossier.id_dossier}-${submissionDate.getFullYear()}`;
  const filename = `Recu_Candidature_${receiptNumber}.pdf`;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 34 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve({ buffer: Buffer.concat(chunks), filename }));
    doc.on("error", reject);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const leftX = doc.page.margins.left;
    let y = doc.page.margins.top;

    // 1. Header with UIB logo + University name + Receipt number & submission date
    const logoPath = resolveUibLogoPath();
    if (logoPath) {
      try {
        doc.image(logoPath, leftX, y, { fit: [46, 46] });
      } catch {
        // Ignore broken image
      }
    }

    const titleX = logoPath ? leftX + 56 : leftX;
    doc
      .fillColor(UIB_BLUE)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("UNIVERSITÉ INTERNATIONALE DE BLEU (UIB)", titleX, y + 7, { width: 280 });
    const titleH = doc.heightOfString("UNIVERSITÉ INTERNATIONALE DE BLEU (UIB)", { width: 280 });
    doc
      .fillColor(TEXT_MUTED)
      .font("Helvetica")
      .fontSize(8)
      .text("Reçu Officiel de Pré-inscription", titleX, y + 7 + titleH + 3);

    const rightEdge = leftX + pageWidth;
    const drawRightLabelValue = (lineY: number, label: string, value: string, valueColor: string) => {
      doc.font("Helvetica-Bold").fontSize(8);
      const valW = doc.widthOfString(value);
      doc.font("Helvetica").fontSize(8);
      const lblW = doc.widthOfString(label);
      doc.fillColor(valueColor).font("Helvetica-Bold").text(value, rightEdge - valW, lineY, { lineBreak: false });
      doc.fillColor(TEXT_MUTED).font("Helvetica").text(label, rightEdge - valW - lblW, lineY, { lineBreak: false });
    };

    drawRightLabelValue(y + 7, "N° Dossier : ", receiptNumber, UIB_BLUE);
    drawRightLabelValue(y + 22, "Date de soumission : ", formatDateFr(submissionDate, true), TEXT_DARK);

    y += 52;
    doc.moveTo(leftX, y).lineTo(leftX + pageWidth, y).strokeColor(UIB_BLUE).lineWidth(1.2).stroke();
    y += 12;

    // 2. Informations Personnelles
    y = drawSectionHeading(doc, leftX, y, "Informations Personnelles :");
    const idLabel = dossier.document_type === "PASSPORT" ? "Passeport" : "CIN / CNIE";
    const idVal = dossier.document_type === "PASSPORT" ? personne.passeport : personne.cin;
    const personalRows = [
      { type: "row" as const, label: "Nom", value: String(personne.nom || "—").toUpperCase() },
      { type: "row" as const, label: "Prénom", value: String(personne.prenom || "—").toUpperCase() },
      { type: "row" as const, label: "Date de Naissance", value: formatDateFr(personne.date_naissance) },
      { type: "row" as const, label: "Sexe", value: personne.sexe === "F" ? "Féminin" : personne.sexe === "M" ? "Masculin" : "—" },
      { type: "row" as const, label: "Situation Familiale", value: personne.situation_familiale || "—" },
      { type: "row" as const, label: "Nationalité", value: personne.nationalite || "—" },
      { type: "row" as const, label: idLabel, value: idVal || "—" },
      { type: "row" as const, label: "CNE / Massar", value: dossier.cne || "—" },
      ...(personne.pere_vivant === false
        ? [{ type: "row" as const, label: "Père", value: "Décédé" }]
        : personne.nom_pere
          ? [{ type: "row" as const, label: "Père", value: `${personne.nom_pere}${personne.cin_pere ? ` (CIN: ${personne.cin_pere})` : ""}` }]
          : []),
      ...(personne.mere_vivante === false
        ? [{ type: "row" as const, label: "Mère", value: "Décédée" }]
        : personne.nom_mere
          ? [{ type: "row" as const, label: "Mère", value: `${personne.nom_mere}${personne.cin_mere ? ` (CIN: ${personne.cin_mere})` : ""}` }]
          : []),
      { type: "row" as const, label: "Situation / Handicap", value: `${personne.fonctionnaire === "O" ? "Fonctionnaire" : "Étudiant(e)"} — Handicap : ${formatHandicap(personne.handicap)}` },
      { type: "row" as const, label: "Numéro de Téléphone", value: personne.telephone || "—" },
      { type: "row" as const, label: "Adresse E-mail", value: personne.email_personnel || personne.email_academique || "—" },
    ];
    y = drawKeyValueTable(doc, leftX, y, pageWidth, personalRows) + 12;

    // 3. Diplômes
    y = drawSectionHeading(doc, leftX, y, "Diplômes :");
    const isPostBac = dossier.diploma_type === "bac+2" || dossier.diploma_type === "bac+3";
    const bacMention = dossier.bac_mention || (!isPostBac ? dossier.mention_acces : null);
    const bacProvince = dossier.bac_province || (!isPostBac ? dossier.lieu_obtention_diplome : null);
    const diplomaRows: TableItem[] = [
      { type: "subheader", title: "Baccalauréat" },
      { type: "row", label: "Série du Baccalauréat", value: formatSerieBac(dossier.bac_serie || dossier.bac_type) },
      { type: "row", label: "Année d'obtention", value: dossier.bac_annee || "—" },
      { type: "row", label: "Mention", value: formatMention(bacMention) },
      { type: "row", label: "Province d'obtention", value: bacProvince || "—" },
    ];
    if (isPostBac) {
      const postLabel = dossier.diploma_type === "bac+3" ? "Diplôme d'accès (Bac+3)" : "Diplôme d'accès (Bac+2)";
      const speciality = dossier.diploma_type === "bac+3" ? dossier.bac3_field : dossier.bac2_field;
      diplomaRows.push(
        { type: "subheader", title: postLabel },
        { type: "row", label: "Diplôme", value: formatDiplome(dossier.diplome_acces) },
        { type: "row", label: "Spécialité", value: speciality || "—" },
        { type: "row", label: "Année d'obtention", value: dossier.annee_dernier_diplome || "—" },
        { type: "row", label: "Mention", value: formatMention(dossier.mention_acces) },
        { type: "row", label: "Province d'obtention", value: dossier.lieu_obtention_diplome || "—" },
        { type: "row", label: "Établissement", value: dossier.ecole_dernier_diplome || "—" },
      );
    }
    y = drawKeyValueTable(doc, leftX, y, pageWidth, diplomaRows) + 12;

    // 4. Les notes (affiché uniquement si des notes ont été renseignées)
    const hasNotes = [
      dossier.note_regionale,
      dossier.note_nationale,
      dossier.note_bac_total,
      dossier.notes_s1,
      dossier.notes_s2,
      dossier.notes_s3,
      dossier.notes_s4,
      dossier.notes_s5,
      dossier.notes_s6,
    ].some((val) => val !== null && val !== undefined && val !== "");

    if (hasNotes) {
      y = drawSectionHeading(doc, leftX, y, "Les notes :");
      const noteHeaders = ["Régionale", "Nationale"];
      const noteValues = [
        dossier.note_regionale != null ? Number(dossier.note_regionale).toFixed(2) : "—",
        dossier.note_nationale != null ? Number(dossier.note_nationale).toFixed(2) : "—",
      ];
      if (dossier.diploma_type === "bac+2" || dossier.diploma_type === "bac+3") {
        noteHeaders.push("S1", "S2", "S3", "S4");
        noteValues.push(
          dossier.notes_s1 != null ? Number(dossier.notes_s1).toFixed(2) : "—",
          dossier.notes_s2 != null ? Number(dossier.notes_s2).toFixed(2) : "—",
          dossier.notes_s3 != null ? Number(dossier.notes_s3).toFixed(2) : "—",
          dossier.notes_s4 != null ? Number(dossier.notes_s4).toFixed(2) : "—",
        );
      }
      if (dossier.diploma_type === "bac+3") {
        noteHeaders.push("S5", "S6");
        noteValues.push(
          dossier.notes_s5 != null ? Number(dossier.notes_s5).toFixed(2) : "—",
          dossier.notes_s6 != null ? Number(dossier.notes_s6).toFixed(2) : "—",
        );
      }
      y = drawHorizontalGridTable(doc, leftX, y, pageWidth, noteHeaders, noteValues) + 12;
    }

    // 5. Vœux de Formation
    y = drawSectionHeading(doc, leftX, y, "Vœux de Formation :");
    const voeux: any[] = Array.isArray(dossier.voeux) ? dossier.voeux : [];
    const choiceNames = ["Premier choix", "Deuxième choix", "Troisième choix", "Quatrième choix", "Cinquième choix"];
    const voeuRows: Array<{ type: "subheader"; title: string } | { type: "row"; label: string; value: string }> = [];
    if (voeux.length === 0) {
      voeuRows.push({ type: "row", label: "Choix", value: "Aucun vœu enregistré" });
    } else {
      voeux.forEach((voeu, index) => {
        voeuRows.push(
          { type: "subheader", title: choiceNames[index] || `Choix ${index + 1}` },
          { type: "row", label: "Formation", value: voeu?.filiere?.nom || "—" },
          { type: "row", label: "École / Faculté", value: voeu?.filiere?.departement?.ecole?.nom || dossier?.ecole?.nom || "—" },
          { type: "row", label: "Campus", value: voeu?.campus?.nom || dossier?.campus?.nom || "—" },
        );
      });
    }
    y = drawKeyValueTable(doc, leftX, y, pageWidth, voeuRows) + 12;

    // 6. Bourse d'études
    y = drawSectionHeading(doc, leftX, y, "Bourse d'études :");
    const bourseRows = [
      { type: "row" as const, label: "Demande de bourse", value: dossier.demande_bourse ? "Oui" : "Non" },
      ...(dossier.demande_bourse
        ? [
            { type: "row" as const, label: "Document RSU", value: dossier.fich_rsu ? "Fourni" : "Non fourni" },
            { type: "row" as const, label: "Justificatif financier", value: dossier.justificatif_bourse_url ? "Fourni" : "Non fourni" },
          ]
        : []),
    ];
    drawKeyValueTable(doc, leftX, y, pageWidth, bourseRows);

    // Footer
    const footerY = doc.page.height - doc.page.margins.bottom - 18;
    doc.moveTo(leftX, footerY).lineTo(leftX + pageWidth, footerY).strokeColor(BORDER_COLOR).lineWidth(0.6).stroke();
    doc
      .fillColor(TEXT_MUTED)
      .font("Helvetica")
      .fontSize(7)
      .text(
        `Université Internationale de Bleu (UIB) — Reçu généré électroniquement le ${formatDateFr(new Date(), true)}`,
        leftX,
        footerY + 5,
        { width: pageWidth, align: "center" },
      );

    doc.end();
  });
}
