import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import { erpApi } from "@/lib/erpApi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Clock3, Download, FileText, PencilLine, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { downloadReceiptPdf } from "@/features/admission/utils/downloadReceiptPdf";
import { ReceiptConfirmModal } from "@/features/admission/components/ReceiptConfirmModal";

const dossierStatusLabels: Record<string, string> = {
  SOUMIS: "Dossier soumis",
  EN_ETUDE: "En cours d'étude",
  LISTE_D_ATTENTE: "Liste d'attente",
  ADMIS: "Admis",
  REFUSE: "Refusé",
};

const voeuStatusLabels: Record<string, string> = {
  EN_ATTENTE: "En attente",
  ADMIS: "Admis",
  REFUSE: "Refusé",
  NON_RETENU: "Non retenu",
};

const getStatusTone = (status?: string) => {
  if (status === "ADMIS") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "REFUSE") return "border-red-200 bg-red-50 text-red-700";
  if (status === "NON_RETENU") return "border-slate-200 bg-slate-100 text-slate-500";
  return "border-blue-200 bg-blue-50 text-[#00599C]";
};

const getStatusIcon = (status?: string) => {
  if (status === "ADMIS") return <CheckCircle2 className="h-5 w-5" />;
  if (status === "REFUSE") return <XCircle className="h-5 w-5" />;
  if (status === "NON_RETENU") return <FileText className="h-5 w-5" />;
  return <Clock3 className="h-5 w-5" />;
};

export default function SuiviCandidature() {
  const isLoggedIn = localStorage.getItem("is_logged_in") === "true" && !!localStorage.getItem("access_token");
  const queryClient = useQueryClient();
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const executeDownloadReceipt = async (dossierId?: number, dateSoumission?: string) => {
    setDownloadingPdf(true);
    try {
      const year = dateSoumission ? new Date(dateSoumission).getFullYear() : new Date().getFullYear();
      await downloadReceiptPdf(dossierId ? `UIB-${dossierId}-${year}` : undefined);
      await queryClient.invalidateQueries({ queryKey: ["my-dossier"] });
      setConfirmOpen(false);
      toast.success("Reçu téléchargé. Votre candidature est désormais verrouillée.");
    } catch (err) {
      console.error("Erreur téléchargement reçu PDF", err);
      toast.error("Impossible de télécharger le reçu PDF.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadReceiptClick = (dossierData: any) => {
    if (dossierData?.recu_telecharge_le) {
      void executeDownloadReceipt(dossierData.id_dossier, dossierData.date_soumission);
      return;
    }
    setConfirmOpen(true);
  };

  const { data: dossier, isLoading, isError } = useQuery({
    queryKey: ["my-dossier"],
    queryFn: async () => {
      const response = await erpApi.get("/admissions/my-dossier");
      return response.data;
    },
    enabled: isLoggedIn,
  });

  if (!isLoggedIn) {
    return <Navigate to="/login-register" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="py-20">
        <div className="mx-auto max-w-5xl px-4">
          <div className="mb-10 text-center">
            <span className="mx-auto mb-3 block w-max rounded-full bg-[#00599C]/10 px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-[#00599C]">
              Suivi de candidature
            </span>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-800 md:text-4xl">
              État de votre dossier
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              Consultez l'avancement de vos choix de formation et la décision d'admission.
            </p>
          </div>

          <div className="rounded-[32px] border border-slate-100 bg-white p-6 shadow-2xl md:p-10">
            {isLoading && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Clock3 className="mb-4 h-10 w-10 animate-pulse text-[#00599C]" />
                <p className="text-sm font-medium text-slate-600">Chargement de votre dossier...</p>
              </div>
            )}

            {isError && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <AlertCircle className="mb-4 h-10 w-10 text-red-500" />
                <p className="text-sm font-medium text-slate-700">Impossible de charger votre dossier.</p>
              </div>
            )}

            {!isLoading && !isError && !dossier && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <FileText className="mb-4 h-12 w-12 text-slate-300" />
                <h2 className="text-xl font-semibold text-slate-800">Aucun dossier soumis</h2>
                <p className="mt-2 max-w-sm text-sm text-slate-500">
                  Vous n'avez pas encore finalisé votre pré-inscription.
                </p>
                <Link
                  to="/inscription"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#00599C] px-6 py-3 text-sm font-medium text-white shadow-lg shadow-[#00599C]/20 transition-all hover:bg-[#004880]"
                >
                  Compléter mon dossier <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}

            {!isLoading && !isError && dossier && (
              <div className="space-y-8">
                {(() => {
                  const acceptedVoeu = (dossier.voeux || []).find((voeu: any) => voeu.statut === "ADMIS");
                  const isAdmitted = dossier.statut === "ADMIS" || Boolean(acceptedVoeu);
                  const displayedDossierStatus = isAdmitted ? "ADMIS" : dossier.statut;
                  const getDisplayedVoeuStatus = (voeu: any) => (
                    acceptedVoeu && voeu.id_voeu !== acceptedVoeu.id_voeu && voeu.statut === "EN_ATTENTE"
                      ? "NON_RETENU"
                      : voeu.statut
                  );

                  return (
                    <>
                <div className={`flex flex-col gap-4 rounded-3xl border p-6 md:flex-row md:items-center md:justify-between ${getStatusTone(displayedDossierStatus)}`}>
                  <div className="flex items-center gap-4">
                    <div className="rounded-2xl bg-white/70 p-3">{getStatusIcon(displayedDossierStatus)}</div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider opacity-75">Statut global</p>
                      <h2 className="text-2xl font-semibold">{dossierStatusLabels[displayedDossierStatus] || displayedDossierStatus}</h2>
                    </div>
                  </div>
                  <div className="text-sm font-semibold md:text-right">
                    <p>Dossier #{dossier.id_dossier}</p>
                    {dossier.date_soumission && (
                      <p className="opacity-75">
                        Soumis le {new Date(dossier.date_soumission).toLocaleDateString("fr-FR")}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDownloadReceiptClick(dossier)}
                      disabled={downloadingPdf}
                      className="mt-3 mr-2 inline-flex items-center gap-2 rounded-xl bg-white/80 px-4 py-2 text-xs font-bold text-[#00599C] shadow-sm ring-1 ring-[#00599C]/10 transition-all hover:bg-white disabled:opacity-60"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingPdf ? "Téléchargement..." : "Télécharger mon reçu (PDF)"}
                    </button>
                    {!isAdmitted && !dossier.telecharge_le && !dossier.recu_telecharge_le ? (
                      <Link
                        to="/inscription"
                        className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white/80 px-4 py-2 text-xs font-bold text-[#00599C] shadow-sm ring-1 ring-[#00599C]/10 transition-all hover:bg-white"
                      >
                        <PencilLine className="h-4 w-4" />
                        Modifier ma candidature
                      </Link>
                    ) : (
                      <p className="mt-3 rounded-xl bg-white/70 px-4 py-2 text-xs font-bold text-emerald-700 shadow-sm ring-1 ring-emerald-100">
                        {isAdmitted
                          ? "Admission validée"
                          : dossier.recu_telecharge_le
                            ? "Reçu déjà téléchargé"
                            : "Dossier pris en charge par l'école"}, modification désactivée.
                      </p>
                    )}
                    <ReceiptConfirmModal
                      open={confirmOpen}
                      loading={downloadingPdf}
                      onCancel={() => setConfirmOpen(false)}
                      onConfirm={() => void executeDownloadReceipt(dossier.id_dossier, dossier.date_soumission)}
                    />
                  </div>
                </div>

                <div>
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-widest text-slate-700">
                    Décision par choix de formation
                  </h3>
                  <div className="space-y-3">
                    {(dossier.voeux || []).map((voeu: any, index: number) => {
                      const displayedStatus = getDisplayedVoeuStatus(voeu);

                      return (
                        <div key={voeu.id_voeu || index} className="rounded-2xl border border-slate-150 bg-slate-50 p-5">
                          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#00599C]">
                                Choix {voeu.ordre || index + 1}
                              </p>
                              <p className="mt-1 text-sm font-semibold text-slate-900">
                                {voeu.filiere?.nom || "Formation non renseignée"}
                              </p>
                              {voeu.filiere?.code && (
                                <p className="mt-1 text-xs font-semibold text-slate-500">{voeu.filiere.code}</p>
                              )}
                            </div>
                            <span className={`inline-flex w-max items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold uppercase ${getStatusTone(displayedStatus)}`}>
                              {getStatusIcon(displayedStatus)}
                              {voeuStatusLabels[displayedStatus] || displayedStatus}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {dossier.demande_bourse && (
                  <div className="rounded-2xl border border-slate-150 bg-slate-50 p-5">
                    <p className="text-xs font-semibold uppercase tracking-widest text-slate-700">Demande de bourse</p>
                    <p className="mt-2 text-sm font-semibold text-slate-600">
                      Statut : {dossier.decision_bourse || "En attente de traitement"}
                      {dossier.taux_bourse ? ` - ${dossier.taux_bourse}%` : ""}
                    </p>
                  </div>
                )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
