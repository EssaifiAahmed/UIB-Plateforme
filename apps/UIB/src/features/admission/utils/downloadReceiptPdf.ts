import { erpApi } from "@/lib/erpApi";

export async function downloadReceiptPdf(fallbackReceiptNumber?: string): Promise<void> {
  const response = await erpApi.get("/admissions/my-dossier/receipt.pdf", {
    responseType: "blob",
  });

  const disposition = String(response.headers?.["content-disposition"] || "");
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename =
    match?.[1] ||
    (fallbackReceiptNumber ? `Recu_Candidature_${fallbackReceiptNumber}.pdf` : "Recu_Candidature_UIB.pdf");

  const blob = new Blob([response.data], { type: "application/pdf" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
