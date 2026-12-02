import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export type FinanceReportType = 'mensuel' | 'hebdomadaire';

export type FinanceReportKpi = {
  label: string;
  value: string;
  detail?: string;
};

export type FinanceReportPayment = {
  date?: string;
  student: string;
  detail: string;
  amount: string;
  status?: string;
};

export type FinanceReportSchool = {
  name: string;
  target: string;
  current: string;
  progress: string | number;
};

type FinanceReportInput = {
  type: FinanceReportType;
  kpis: FinanceReportKpi[];
  payments: FinanceReportPayment[];
  schools?: FinanceReportSchool[];
  generatedBy?: string;
  filePrefix?: string;
};

const ORGANIZATION_NAME = 'Université Internationale Bleue';
const ORGANIZATION_DEPARTMENT = 'Direction Financière';
const LOGO_URL = '/uib.png';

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

const addHeader = (doc: jsPDF, title: string, generatedAt: string, logoDataUrl: string | null) => {
  doc.setFillColor(247, 250, 252);
  doc.rect(0, 0, 210, 44, 'F');
  doc.setDrawColor(0, 89, 156);
  doc.setLineWidth(0.8);
  doc.line(14, 41, 196, 41);

  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', 14, 9, 34, 17);
  } else {
    doc.setFontSize(18);
    doc.setTextColor(0, 89, 156);
    doc.text('UIB', 14, 21);
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(ORGANIZATION_NAME, 54, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(ORGANIZATION_DEPARTMENT, 54, 20);
  doc.text('Rapport interne de suivi financier', 54, 26);

  doc.setFillColor(230, 244, 255);
  doc.roundedRect(157, 10, 39, 12, 2, 2, 'F');
  doc.setTextColor(0, 89, 156);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('CONFIDENTIEL', 176.5, 18, { align: 'center' });

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, 56);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Généré le ${generatedAt}`, 14, 63);
};

const addFooter = (doc: jsPDF) => {
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 282, 196, 282);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`${ORGANIZATION_NAME} - ${ORGANIZATION_DEPARTMENT}`, 14, 288);
    doc.text(`Page ${page}/${pageCount}`, 196, 288, { align: 'right' });
  }
};

const normalizeProgress = (progress: string | number) => {
  if (typeof progress === 'number') return `${progress}%`;
  return progress.includes('%') ? progress : `${progress}%`;
};

export const generateFinanceReportPdf = async ({
  type,
  kpis,
  payments,
  schools = [],
  generatedBy,
  filePrefix = 'rapport_financier',
}: FinanceReportInput) => {
  const doc = new jsPDF();
  const logoDataUrl = await loadImageAsDataUrl(LOGO_URL);
  const generatedAt = new Date().toLocaleString('fr-FR');
  const title = `Rapport financier ${type === 'mensuel' ? 'mensuel' : 'hebdomadaire'}`;

  addHeader(doc, title, generatedAt, logoDataUrl);

  if (generatedBy) {
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(`Préparé par : ${generatedBy}`, 14, 70);
  }

  autoTable(doc, {
    startY: generatedBy ? 78 : 74,
    head: [['Indicateur', 'Valeur', 'Lecture']],
    body: kpis.map((item) => [item.label, item.value, item.detail || '-']),
    theme: 'grid',
    styles: {
      fontSize: 9,
      cellPadding: 3,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [0, 89, 156],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 62 },
      1: { cellWidth: 48, fontStyle: 'bold', textColor: [0, 89, 156] },
      2: { cellWidth: 70 },
    },
  });

  const kpiEndY = (doc as any).lastAutoTable?.finalY || 90;

  if (schools.length) {
    autoTable(doc, {
      startY: kpiEndY + 10,
      head: [['École', 'À recouvrer', 'Encaissé', 'Progression']],
      body: schools.map((school) => [
        school.name,
        school.target,
        school.current,
        normalizeProgress(school.progress),
      ]),
      theme: 'striped',
      styles: { fontSize: 8.5, cellPadding: 3, textColor: [15, 23, 42] },
      headStyles: { fillColor: [0, 155, 77], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  }

  const schoolEndY = (doc as any).lastAutoTable?.finalY || kpiEndY;
  const paymentRows = payments.length
    ? payments.map((payment) => [
        payment.date || '-',
        payment.student,
        payment.detail,
        payment.amount,
        payment.status || 'Confirmé',
      ])
    : [['-', 'Aucun encaissement validé', '-', '-', '-']];

  autoTable(doc, {
    startY: schoolEndY + 10,
    head: [['Date', 'Étudiant', 'Détail', 'Montant', 'Statut']],
    body: paymentRows,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      textColor: [15, 23, 42],
    },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
    columnStyles: {
      0: { cellWidth: 24 },
      1: { cellWidth: 48 },
      2: { cellWidth: 58 },
      3: { cellWidth: 28, fontStyle: 'bold' },
      4: { cellWidth: 24 },
    },
  });

  const summaryY = ((doc as any).lastAutoTable?.finalY || 230) + 10;
  if (summaryY < 266) {
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, summaryY, 182, 13, 2, 2, 'F');
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(8);
    doc.text('Ce rapport est généré automatiquement à partir des données validées dans l’espace finance.', 18, summaryY + 8);
  }

  addFooter(doc);

  const fileDate = new Date().toISOString().slice(0, 10);
  doc.save(`${filePrefix}_${type}_${fileDate}.pdf`);
};
