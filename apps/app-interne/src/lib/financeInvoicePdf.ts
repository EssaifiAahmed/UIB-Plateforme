import { jsPDF } from 'jspdf';

const money = (value: number) => `${Number(value || 0).toLocaleString('fr-MA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH`;

const UIB_BLUE = '#17366f';
const LIGHT_GRAY = '#f4f4f4';
const LINE_GRAY = '#d8d8d8';

type InvoiceLike = {
  id_facture?: number;
  numero_facture?: string;
  reference?: string;
  montant?: number;
  type_paiement?: string;
  mode_reglement?: string;
  date_facture?: string;
  statut?: string;
  nom?: string;
  prenom?: string;
  code_apogee?: string;
  cin?: string;
  filiere?: string;
  niveau?: string;
  taux_bourse?: number | null;
  campus_ville?: string;
};

type DossierLike = {
  bourse?: {
    taux?: number | string | null;
  };
  etudiant?: {
    code_apogee?: string;
    campus?: { ville?: string };
    personne?: {
      nom?: string;
      prenom?: string;
      cin?: string;
    };
    inscriptions?: Array<{
      filiere?: { nom?: string };
      niveau?: { code?: string; nom?: string };
    }>;
  };
};

type PaymentLike = {
  id_paiement?: number;
  montant?: number;
  reference?: string;
  mode_paiement?: string;
};

const loadImageAsDataUrl = async (url: string) => {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

const resolveStudent = (invoice?: InvoiceLike, dossier?: DossierLike) => {
  const person = dossier?.etudiant?.personne || {};
  const inscription = dossier?.etudiant?.inscriptions?.[0];
  return {
    nom: invoice?.nom || person.nom || '-',
    prenom: invoice?.prenom || person.prenom || '-',
    fullName: `${invoice?.prenom || person.prenom || ''} ${invoice?.nom || person.nom || ''}`.trim() || 'Etudiant',
    codeApogee: invoice?.code_apogee || dossier?.etudiant?.code_apogee || '-',
    cin: invoice?.cin || person.cin || '-',
    filiere: invoice?.filiere || inscription?.filiere?.nom || '-',
    niveau: invoice?.niveau || inscription?.niveau?.nom || inscription?.niveau?.code || '-',
    scholarshipRate: Number(invoice?.taux_bourse ?? dossier?.bourse?.taux ?? 0) || 0,
    city: invoice?.campus_ville || dossier?.etudiant?.campus?.ville || 'Mohammedia',
  };
};

const normalizePaymentTypes = (type?: string) => {
  const value = String(type || '').toLowerCase();
  const types = new Set<string>();
  if (value.includes('inscription')) types.add('INSCRIPTION');
  if (value.includes('internat')) types.add('INTERNAT');
  if (value.includes('transport')) types.add('TRANSPORT');
  if (!types.size) types.add('SCOLARITE');
  return types;
};

const normalizeMode = (mode?: string) => {
  const value = String(mode || '').toLowerCase();
  if (value.includes('cheque') || value.includes('chèque')) return 'CHEQUE';
  if (value.includes('virement') || value.includes('banque') || value.includes('bank')) return 'BANQUE';
  return 'ESPECES';
};

const checkBox = (doc: jsPDF, x: number, y: number, checked: boolean) => {
  doc.setDrawColor(UIB_BLUE);
  doc.setLineWidth(0.6);
  doc.roundedRect(x, y, 6.5, 6.5, 1, 1);
  if (checked) {
    doc.setFillColor(UIB_BLUE);
    doc.roundedRect(x, y, 6.5, 6.5, 1, 1, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('X', x + 3.25, y + 4.8, { align: 'center' });
  }
};

const infoRow = (doc: jsPDF, label: string, value: string, y: number) => {
  doc.setDrawColor(LINE_GRAY);
  doc.setLineDashPattern([1.2, 1.2], 0);
  doc.line(14, y + 4, 196, y + 4);
  doc.setLineDashPattern([], 0);
  doc.setTextColor(52, 52, 52);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(label, 15, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`: ${value || '-'}`, 86, y);
};

const drawPaymentBox = (
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  title: string,
  checked: boolean,
  amount?: number,
) => {
  doc.setDrawColor(UIB_BLUE);
  doc.setLineWidth(0.7);
  doc.rect(x, y, width, 28);
  doc.setTextColor(UIB_BLUE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(title, x + width / 2, y + 9, { align: 'center' });
  if (amount !== undefined) {
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.text(money(amount), x + width / 2, y + 17, { align: 'center' });
    checkBox(doc, x + width / 2 - 3.25, y + 19, checked);
  } else {
    checkBox(doc, x + width / 2 - 3.25, y + 14.5, checked);
  }
};

export const downloadFinanceInvoicePdf = async ({
  invoice,
  dossier,
  payment,
  balance,
}: {
  invoice?: InvoiceLike;
  dossier?: DossierLike;
  payment?: PaymentLike;
  balance?: number;
}) => {
  const student = resolveStudent(invoice, dossier);
  const invoiceNumber = invoice?.numero_facture || `FAC-${new Date().getFullYear()}-${payment?.id_paiement || Date.now()}`;
  const amount = Number(invoice?.montant ?? payment?.montant ?? 0);
  const mode = invoice?.mode_reglement || payment?.mode_paiement || 'CASH';
  const reference = invoice?.reference || payment?.reference || '-';
  const date = invoice?.date_facture ? new Date(invoice.date_facture) : new Date();
  const selectedPaymentTypes = normalizePaymentTypes(invoice?.type_paiement || 'Scolarite');
  const singlePaymentType = selectedPaymentTypes.size === 1;
  const selectedMode = normalizeMode(mode);
  const logo = await loadImageAsDataUrl('/uib.png');

  const doc = new jsPDF();

  if (logo) {
    doc.addImage(logo, 'PNG', 13, 12, 55, 20);
  } else {
    doc.setTextColor(UIB_BLUE);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(21);
    doc.text('UIB', 14, 22);
  }
  doc.setTextColor(UIB_BLUE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('UNIVERSITE INTERNATIONALE BLEUE', 195, 20, { align: 'right' });
  doc.setFontSize(8);
  doc.text('Service Finance', 195, 27, { align: 'right' });

  doc.setFillColor(LIGHT_GRAY);
  doc.roundedRect(14, 43, 182, 11, 1, 1, 'F');
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`Reçu N° : ${invoice?.id_facture || invoiceNumber}`, 105, 50.5, { align: 'center' });

  infoRow(doc, 'Nom', student.nom, 64);
  infoRow(doc, 'Prénom', student.prenom, 74);
  infoRow(doc, 'Niveau', student.niveau, 84);
  infoRow(doc, 'Filière', student.filiere, 94);
  infoRow(doc, 'CIN', student.cin, 104);
  infoRow(doc, 'Pourcentage de bourse', `${student.scholarshipRate}%`, 124);

  doc.setTextColor(52, 52, 52);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Paiement :', 105, 142, { align: 'center' });
  doc.setDrawColor(52, 52, 52);
  doc.line(92, 144, 118, 144);

  const paymentY = 148;
  drawPaymentBox(doc, 14, paymentY, 57, 'Inscription', selectedPaymentTypes.has('INSCRIPTION'), singlePaymentType && selectedPaymentTypes.has('INSCRIPTION') ? amount : undefined);
  drawPaymentBox(doc, 71, paymentY, 43, 'Scolarité', selectedPaymentTypes.has('SCOLARITE'), singlePaymentType && selectedPaymentTypes.has('SCOLARITE') ? amount : undefined);
  drawPaymentBox(doc, 114, paymentY, 39, 'Internat', selectedPaymentTypes.has('INTERNAT'), singlePaymentType && selectedPaymentTypes.has('INTERNAT') ? amount : undefined);
  drawPaymentBox(doc, 153, paymentY, 43, 'Transport', selectedPaymentTypes.has('TRANSPORT'), singlePaymentType && selectedPaymentTypes.has('TRANSPORT') ? amount : undefined);

  doc.setTextColor(52, 52, 52);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Mode de règlement :', 105, 192, { align: 'center' });
  doc.line(86, 194, 124, 194);

  const modeY = 198;
  drawPaymentBox(doc, 14, modeY, 60.6, 'Espèces', selectedMode === 'ESPECES');
  drawPaymentBox(doc, 74.6, modeY, 60.7, 'Chèque', selectedMode === 'CHEQUE');
  drawPaymentBox(doc, 135.3, modeY, 60.7, 'Banque', selectedMode === 'BANQUE');

  doc.setDrawColor(52, 52, 52);
  doc.setLineWidth(0.6);
  doc.line(14, 236, 196, 236);

  doc.setTextColor(80, 80, 80);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(10);
  doc.text(`Fait à ${student.city}, le ${date.toLocaleDateString('fr-FR')}`, 196, 246, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text(`Montant encaissé : ${money(amount)}`, 14, 246);
  if (balance !== undefined) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text(`Reste à payer après paiement : ${money(balance)}`, 14, 254);
  }

  doc.setDrawColor(180, 180, 180);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(14, 267, 196, 267);
  doc.setLineDashPattern([], 0);
  doc.rect(14, 269, 182, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(`Référence: ${reference}`, 105, 277, { align: 'center' });

  doc.save(`${invoiceNumber}.pdf`);
};
