import React, { useEffect, useState } from "react";
import { useAdmissionStore } from "../store/useAdmissionStore";
import { ArrowRight, CheckCircle2, Download, Loader2, AlertCircle } from "lucide-react";
import { erpApi } from "../../../lib/erpApi";
import { toast } from "sonner";
import uibLogo from "@/assets/uib-logo.png";
import { useNavigate } from "react-router-dom";
import { deleteAdmissionDraft } from "../utils/admissionDraftApi";
import { downloadReceiptPdf } from "../utils/downloadReceiptPdf";
import {
  DIPLOMES_MINISTERE,
  HANDICAPS_MINISTERE,
  MENTIONS_DIPLOME_MINISTERE,
  SERIES_BAC_MINISTERE,
} from "../data/ministereNomenclatures";

const parseChoiceId = (...values: any[]) => {
  for (const value of values) {
    const parsed = Number.parseInt(String(value ?? ""), 10);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
};

const normalizeProgramChoices = (choices: any[] = []) =>
  choices.map((choice) => ({
    programType: choice.programType || choice.program_type || "",
    campusId: parseChoiceId(choice.campusId, choice.campus_id, choice.campus?.id_campus, choice.campus?.id),
    schoolId: parseChoiceId(choice.schoolId, choice.school_id, choice.ecoleId, choice.ecole_id, choice.school?.id_ecole, choice.ecole?.id_ecole),
    formationId: parseChoiceId(choice.formationId, choice.filiereId, choice.filiere_id, choice.id_filiere, choice.formation?.id_filiere, choice.filiere?.id_filiere),
  }));

export const Step7SummaryReceipt: React.FC = () => {
  const { formData, pendingSubmission, clearPendingSubmission, setStep } = useAdmissionStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [submittedDossier, setSubmittedDossier] = useState<any>(null);

  useEffect(() => {
    const loadOrSubmitDossier = async () => {
      try {
        setLoading(true);
        setError(null);

        if (!pendingSubmission) {
          const existingDossier = await erpApi.get("/admissions/my-dossier");
          if (existingDossier.data) {
            setSubmittedDossier(existingDossier.data);
            return;
          }
        }

        const programChoices = normalizeProgramChoices(formData.programChoices || []);
        const hasInvalidChoice = programChoices.some(
          (choice) => !choice.programType || !choice.campusId || !choice.schoolId || !choice.formationId,
        );

        if (programChoices.length === 0 || hasInvalidChoice) {
          throw new Error("Veuillez retourner à l'étape des vœux et sélectionner un type, un campus, une école et une formation pour chaque choix.");
        }

        // Préparation du payload conforme au SubmitDossierDto du backend NestJS
        const postBacReleveUrl =
          formData.diplomaType === "bac+2"
            ? formData.releveNotesBac2Url
            : formData.diplomaType === "bac+3"
              ? formData.releveNotesBac3Url
              : undefined;

        const payload = {
          nom: formData.nom || undefined,
          prenom: formData.prenom || undefined,
          nom_arabe: formData.nom_arabe || undefined,
          prenom_arabe: formData.prenom_arabe || undefined,
          documentType: formData.documentType || "CNI",
          cin: formData.documentType === "PASSPORT" ? undefined : formData.identityDocumentNumber || "",
          passeport: formData.documentType === "PASSPORT" ? formData.identityDocumentNumber || "" : undefined,
          cne: formData.cne || undefined,
          telephone: formData.phone || "",
          date_naissance: formData.birthDate || "",
          lieu_naissance: formData.lieu_naissance || "",
          adresse: formData.address || "",
          sexe: formData.gender || "M",
          nationalite: formData.nationality || "",
          handicap: formData.handicap || "N",
          fonctionnaire: formData.fonctionnaire || "N",
          situation_familiale: formData.situation_familiale || undefined,
          pere_vivant: formData.pere_vivant ?? true,
          nom_pere: formData.pere_vivant === false ? undefined : (formData.nom_pere || undefined),
          cin_pere: formData.pere_vivant === false ? undefined : (formData.cin_pere || undefined),
          mere_vivante: formData.mere_vivante ?? true,
          nom_mere: formData.mere_vivante === false ? undefined : (formData.nom_mere || undefined),
          cin_mere: formData.mere_vivante === false ? undefined : (formData.cin_mere || undefined),
          photo_url: formData.profilePhotoUrl || undefined,
          diplomaType: formData.diplomaType || "bac",
          diplome_acces: formData.diplome_acces || undefined,
          bac_serie: formData.bac_serie || undefined,
          bac_annee: formData.bac_annee || undefined,
          bac_mention: (formData.diplomaType === "bac" ? formData.mention_acces : formData.bac_mention) || undefined,
          bac_province: (formData.diplomaType === "bac" ? formData.lieu_obtention_diplome : formData.bac_province) || undefined,
          mention_acces: formData.mention_acces || undefined,
          lieu_obtention_diplome: formData.lieu_obtention_diplome || undefined,
          annee_dernier_diplome: formData.annee_dernier_diplome || undefined,
          ecole_dernier_diplome: formData.ecole_dernier_diplome || undefined,
          bacType: formData.bacType || undefined,
          bacTypeOther: formData.bacTypeOther || undefined,
          bac2DiplomaType: formData.bac2DiplomaType || undefined,
          bac2Field: formData.bac2Field || undefined,
          bac3DiplomaType: formData.bac3DiplomaType || undefined,
          bac3Field: formData.bac3Field || undefined,
          noteRegionale: formData.noteRegionale ? parseFloat(formData.noteRegionale) : undefined,
          noteNationale: formData.noteNationale ? parseFloat(formData.noteNationale) : undefined,
          noteBacTotal: formData.noteBacTotal ? parseFloat(formData.noteBacTotal) : undefined,
          notesS1: formData.notesS1 ? parseFloat(formData.notesS1) : undefined,
          notesS2: formData.notesS2 ? parseFloat(formData.notesS2) : undefined,
          notesS3: formData.notesS3 ? parseFloat(formData.notesS3) : undefined,
          notesS4: formData.notesS4 ? parseFloat(formData.notesS4) : undefined,
          notesS5: formData.notesS5 ? parseFloat(formData.notesS5) : undefined,
          notesS6: formData.notesS6 ? parseFloat(formData.notesS6) : undefined,
          demande_bourse: !!formData.scholarshipRequested,
          fich_rsu: formData.scholarshipRequested ? formData.rsuDocumentUrl || undefined : undefined,
          cin_url: formData.cniDocumentUrl || undefined,
          bac_url: formData.diplomeBacUrl || formData.diplomeBac2Url || formData.diplomeBac3Url || undefined,
          releve_notes_url: postBacReleveUrl || formData.releveNotesBacUrl || undefined,
          diplome_bac_url: formData.diplomeBacUrl || undefined,
          releve_notes_bac_url: formData.releveNotesBacUrl || undefined,
          diplome_bac2_url: formData.diplomeBac2Url || undefined,
          releve_notes_bac2_url: formData.releveNotesBac2Url || undefined,
          diplome_bac3_url: formData.diplomeBac3Url || undefined,
          releve_notes_bac3_url: formData.releveNotesBac3Url || undefined,
          justificatif_bourse_url: formData.scholarshipRequested ? formData.financialJustificationUrl || undefined : undefined,
          programChoices,
        };

        const response = await erpApi.post('/admissions/submit', payload);
        setSubmittedDossier(response.data);
        clearPendingSubmission();
        deleteAdmissionDraft().catch(() => undefined);
        toast.success("Candidature enregistrée avec succès dans l'ERP !");
      } catch (err: any) {
        console.error("Erreur de soumission", err);
        const message = err.response?.data?.message || err.message || "Une erreur est survenue lors de l'enregistrement de votre dossier.";
        setError(Array.isArray(message) ? message[0] : message);
        toast.error("Erreur de soumission du dossier.");
      } finally {
        setLoading(false);
      }
    };

    loadOrSubmitDossier();
  }, [clearPendingSubmission, formData, pendingSubmission]);

  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadReceiptPdf(receiptNumber);
    } catch (err) {
      console.error("Erreur téléchargement PDF", err);
      toast.error("Impossible de télécharger le reçu PDF. Veuillez réessayer.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-6 text-center animate-in fade-in duration-300">
        <div className="relative flex items-center justify-center">
          <Loader2 className="w-16 h-16 text-[#00599C] animate-spin" />
          <div className="absolute w-8 h-8 rounded-full bg-[#00599C]/10 animate-ping" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-800">Finalisation de votre candidature</h3>
          <p className="text-xs text-slate-500 mt-2 max-w-xs mx-auto leading-relaxed">
            Nous enregistrons vos informations académiques et vos vœux de parcours dans le registre de l'Université...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-12 text-center space-y-6 animate-in fade-in duration-300">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto border border-red-200">
          <AlertCircle size={32} />
        </div>
        <div className="max-w-md mx-auto">
          <h3 className="text-lg font-bold text-slate-800">Une erreur est survenue</h3>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">{error}</p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-2.5 bg-[#00599C] hover:bg-[#004880] text-white text-xs font-bold rounded-xl transition-all shadow-md"
        >
          Réessayer la soumission
        </button>
        <button
          onClick={() => setStep(4)}
          className="ml-3 px-6 py-2.5 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-xs font-bold rounded-xl transition-all shadow-sm"
        >
          Modifier mes vœux
        </button>
      </div>
    );
  }

  const receiptNumber = submittedDossier ? `UIB-${submittedDossier.id_dossier}-${new Date().getFullYear()}` : `UIB-TEMP-${Math.floor(1000 + Math.random() * 9000)}`;
  const formattedDate = new Date(submittedDossier?.date_soumission || new Date()).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  return (
    <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          body {
            margin: 0 !important;
            background: white !important;
            color: black !important;
          }
          body * {
            visibility: hidden;
          }
          #uib-printable-receipt, #uib-printable-receipt * {
            visibility: visible;
          }
          #uib-printable-receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 8px !important;
            margin: 0;
            background: white !important;
            color: black !important;
            border: none !important;
            box-shadow: none !important;
          }
          #uib-printable-receipt.space-y-6 > :not([hidden]) ~ :not([hidden]) {
            margin-top: 0.6rem !important;
          }
          #uib-printable-receipt td,
          #uib-printable-receipt th {
            padding: 3px 8px !important;
            font-size: 10px !important;
            line-height: 1.25 !important;
          }
          #uib-printable-receipt tr {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          #uib-printable-receipt h3 {
            font-size: 11px !important;
            break-after: avoid !important;
            page-break-after: avoid !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="bg-[#009B4D]/10 border border-[#009B4D]/20 p-8 rounded-[40px] text-center no-print">
        <div className="w-16 h-16 bg-[#009B4D] text-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[#009B4D]/30">
          <CheckCircle2 size={32} />
        </div>
        <h2 className="text-2xl font-semibold text-slate-800">Candidature Soumise !</h2>
        <p className="text-sm text-slate-500 mt-2 max-w-sm mx-auto leading-relaxed">
          Votre dossier a été enregistré avec succès dans l'ERP de l'Université. Vous pouvez maintenant imprimer ou télécharger votre reçu officiel.
        </p>
      </div>

      <div
        id="uib-printable-receipt"
        className="bg-white rounded-xl p-6 md:p-8 border border-slate-300 shadow-lg space-y-6 print-container print-border text-[#1E293B]"
      >
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b-2 border-[#00599C] pb-4 gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 flex items-center justify-center shrink-0">
              <img src={uibLogo} alt="UIB Logo" className="max-w-full max-h-full object-contain" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#00599C] tracking-tight">UNIVERSITÉ INTERNATIONALE DE BLEU (UIB)</h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Reçu Officiel de Pré-inscription</p>
            </div>
          </div>
          <div className="text-left md:text-right text-xs space-y-1">
            <p className="text-slate-500">N° Dossier : <span className="text-[#00599C] font-bold">{receiptNumber}</span></p>
            <p className="text-slate-500">Date de soumission : <span className="text-slate-800 font-semibold">{formattedDate}</span></p>
          </div>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-sm font-bold text-slate-800">Informations Personnelles :</h3>
          <table className="w-full border border-slate-300 border-collapse text-xs">
            <tbody>
              {[
                ["Nom", (formData.nom || "—").toUpperCase()],
                ["Prénom", (formData.prenom || "—").toUpperCase()],
                ["Date de Naissance", formData.birthDate || "—"],
                ["Sexe", (formData.sexe || submittedDossier?.personne?.sexe) === "F" ? "Féminin" : (formData.sexe || submittedDossier?.personne?.sexe) === "M" ? "Masculin" : "—"],
                ["Situation Familiale", formData.situation_familiale || submittedDossier?.personne?.situation_familiale || "—"],
                ["Nationalité", formData.nationality || "—"],
                [formData.documentType === "PASSPORT" ? "Passeport" : "CIN / CNIE", formData.identityDocumentNumber || "—"],
                ["CNE / Massar", formData.cne || "—"],
                ...(formData.pere_vivant === false
                  ? [["Père", "Décédé"]]
                  : formData.nom_pere
                    ? [["Père", `${formData.nom_pere}${formData.cin_pere ? ` (CIN: ${formData.cin_pere})` : ""}`]]
                    : []),
                ...(formData.mere_vivante === false
                  ? [["Mère", "Décédée"]]
                  : formData.nom_mere
                    ? [["Mère", `${formData.nom_mere}${formData.cin_mere ? ` (CIN: ${formData.cin_mere})` : ""}`]]
                    : []),
                [
                  "Situation / Handicap",
                  `${formData.fonctionnaire === "O" ? "Fonctionnaire" : "Étudiant(e)"} — Handicap : ${
                    HANDICAPS_MINISTERE.find((h) => h.code === formData.handicap)?.label || "Non"
                  }`,
                ],
                ["Numéro de Téléphone", formData.phone || "—"],
                ["Adresse E-mail", formData.email || "—"],
              ].map(([label, value]) => (
                <tr key={label} className="border-b border-slate-300 last:border-b-0">
                  <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">{label} :</td>
                  <td className="px-3 py-2 text-center font-semibold text-slate-900">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-sm font-bold text-slate-800">Diplômes :</h3>
          <table className="w-full border border-slate-300 border-collapse text-xs">
            <tbody>
              <tr className="bg-slate-50 border-b border-slate-300">
                <td colSpan={2} className="px-3 py-2 text-center font-bold text-[#00599C] text-sm">Baccalauréat</td>
              </tr>
              <tr className="border-b border-slate-300">
                <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">Série du Baccalauréat :</td>
                <td className="px-3 py-2 text-center font-semibold text-slate-900">
                  {(() => {
                    const s = SERIES_BAC_MINISTERE.find((item) => item.code === formData.bac_serie);
                    return s ? `${s.labelFr} (${s.code})` : formData.bac_serie || formData.bacType || "—";
                  })()}
                </td>
              </tr>
              <tr className="border-b border-slate-300">
                <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">Année d'obtention :</td>
                <td className="px-3 py-2 text-center font-semibold text-slate-900">{formData.bac_annee || "—"}</td>
              </tr>
              <tr className="border-b border-slate-300">
                <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">Mention :</td>
                <td className="px-3 py-2 text-center font-semibold text-slate-900">
                  {(() => {
                    const code = formData.diplomaType === "bac" ? formData.mention_acces : (formData.bac_mention || formData.mention_acces);
                    return MENTIONS_DIPLOME_MINISTERE.find((m) => m.code === code)?.label || code || "—";
                  })()}
                </td>
              </tr>
              <tr className="border-b border-slate-300 last:border-b-0">
                <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">Province d'obtention :</td>
                <td className="px-3 py-2 text-center font-semibold text-slate-900">
                  {(formData.diplomaType === "bac" ? formData.lieu_obtention_diplome : (formData.bac_province || formData.lieu_obtention_diplome)) || "—"}
                </td>
              </tr>
              {formData.diplomaType !== "bac" && (
                <>
                  <tr className="bg-slate-50 border-b border-slate-300">
                    <td colSpan={2} className="px-3 py-2 text-center font-bold text-[#00599C] text-sm">
                      Diplôme d'accès ({formData.diplomaType?.toUpperCase()})
                    </td>
                  </tr>
                  {[
                    [
                      "Diplôme",
                      DIPLOMES_MINISTERE.find((d) => d.code === formData.diplome_acces)?.label || formData.diplome_acces || "—",
                    ],
                    [
                      "Spécialité",
                      (formData.diplomaType === "bac+3" ? formData.bac3Field : formData.bac2Field) || "—",
                    ],
                    ["Année d'obtention", formData.annee_dernier_diplome || "—"],
                    [
                      "Mention",
                      MENTIONS_DIPLOME_MINISTERE.find((m) => m.code === formData.mention_acces)?.label || formData.mention_acces || "—",
                    ],
                    ["Province d'obtention", formData.lieu_obtention_diplome || "—"],
                    ["Établissement", formData.ecole_dernier_diplome || "—"],
                  ].map(([label, value]) => (
                    <tr key={label} className="border-b border-slate-300 last:border-b-0">
                      <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">{label} :</td>
                      <td className="px-3 py-2 text-center font-semibold text-slate-900">{value}</td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>

        {(formData.noteRegionale || formData.noteNationale || formData.noteBacTotal || formData.notesS1 || formData.notesS2 || formData.notesS3 || formData.notesS4 || formData.notesS5 || formData.notesS6) && (
        <div className="space-y-1.5">
          <h3 className="text-sm font-bold text-slate-800">Les notes :</h3>
          <div className="overflow-x-auto">
            <table className="w-full border border-slate-300 border-collapse text-xs text-center">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-300 text-slate-600 font-semibold">
                  <th className="px-3 py-2 border-r border-slate-200">Régionale</th>
                  <th className="px-3 py-2 border-r border-slate-200 last:border-r-0">Nationale</th>
                  {(formData.diplomaType === "bac+2" || formData.diplomaType === "bac+3") && (
                    <>
                      <th className="px-3 py-2 border-r border-slate-200">S1</th>
                      <th className="px-3 py-2 border-r border-slate-200">S2</th>
                      <th className="px-3 py-2 border-r border-slate-200">S3</th>
                      <th className="px-3 py-2 border-r border-slate-200 last:border-r-0">S4</th>
                    </>
                  )}
                  {formData.diplomaType === "bac+3" && (
                    <>
                      <th className="px-3 py-2 border-r border-slate-200">S5</th>
                      <th className="px-3 py-2">S6</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                <tr className="font-semibold text-slate-900">
                  <td className="px-3 py-2 border-r border-slate-200">{formData.noteRegionale || "—"}</td>
                  <td className="px-3 py-2 border-r border-slate-200 last:border-r-0">{formData.noteNationale || "—"}</td>
                  {(formData.diplomaType === "bac+2" || formData.diplomaType === "bac+3") && (
                    <>
                      <td className="px-3 py-2 border-r border-slate-200">{formData.notesS1 || "—"}</td>
                      <td className="px-3 py-2 border-r border-slate-200">{formData.notesS2 || "—"}</td>
                      <td className="px-3 py-2 border-r border-slate-200">{formData.notesS3 || "—"}</td>
                      <td className="px-3 py-2 border-r border-slate-200 last:border-r-0">{formData.notesS4 || "—"}</td>
                    </>
                  )}
                  {formData.diplomaType === "bac+3" && (
                    <>
                      <td className="px-3 py-2 border-r border-slate-200">{formData.notesS5 || "—"}</td>
                      <td className="px-3 py-2">{formData.notesS6 || "—"}</td>
                    </>
                  )}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        )}

        <div className="space-y-1.5">
          <h3 className="text-sm font-bold text-slate-800">Vœux de Formation :</h3>
          <table className="w-full border border-slate-300 border-collapse text-xs">
            <tbody>
              {submittedDossier?.voeux && submittedDossier.voeux.length > 0 ? (
                submittedDossier.voeux.map((voeu: any, idx: number) => {
                  const labels = ["Premier choix", "Deuxième choix", "Troisième choix", "Quatrième choix", "Cinquième choix"];
                  return (
                    <React.Fragment key={idx}>
                      <tr className="bg-slate-50 border-b border-slate-300">
                        <td colSpan={2} className="px-3 py-2 text-center font-bold text-[#00599C] text-sm">
                          {labels[idx] || `Choix ${idx + 1}`}
                        </td>
                      </tr>
                      <tr className="border-b border-slate-300">
                        <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">Formation :</td>
                        <td className="px-3 py-2 text-center font-semibold text-slate-900">{voeu.filiere?.nom || "—"}</td>
                      </tr>
                      <tr className="border-b border-slate-300">
                        <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">École / Faculté :</td>
                        <td className="px-3 py-2 text-center font-medium text-slate-800">
                          {voeu.filiere?.departement?.ecole?.nom || submittedDossier.ecole?.nom || "—"}
                        </td>
                      </tr>
                      <tr className="border-b border-slate-300 last:border-b-0">
                        <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">Campus :</td>
                        <td className="px-3 py-2 text-center font-semibold text-slate-900">
                          {voeu.campus?.nom || submittedDossier.campus?.nom || "—"}
                        </td>
                      </tr>
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={2} className="px-3 py-3 text-center text-slate-400">Aucun choix disponible</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-sm font-bold text-slate-800">Bourse d'études :</h3>
          <table className="w-full border border-slate-300 border-collapse text-xs">
            <tbody>
              <tr className="border-b border-slate-300 last:border-b-0">
                <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">Demande de bourse :</td>
                <td className="px-3 py-2 text-center font-semibold text-slate-900">
                  {formData.scholarshipRequested ? "Oui" : "Non"}
                </td>
              </tr>
              {formData.scholarshipRequested && (
                <>
                  <tr className="border-b border-slate-300">
                    <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">Document RSU :</td>
                    <td className="px-3 py-2 text-center font-semibold text-slate-900">
                      {formData.rsuDocumentUrl ? "Fourni" : "Non fourni"}
                    </td>
                  </tr>
                  <tr>
                    <td className="w-48 px-3 py-2 text-slate-600 font-medium border-r border-slate-200">Justificatif financier :</td>
                    <td className="px-3 py-2 text-center font-semibold text-slate-900">
                      {formData.financialJustificationUrl ? "Fourni" : "Non fourni"}
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 no-print">
        <button
          onClick={handleDownloadPdf}
          disabled={downloadingPdf}
          className="flex-1 bg-white text-[#00599C] border-2 border-[#00599C]/20 py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-sm hover:bg-slate-50 transition-all transform hover:scale-[1.01] disabled:opacity-60"
        >
          {downloadingPdf ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
          <span>{downloadingPdf ? "Génération PDF..." : "Télécharger le Reçu (PDF)"}</span>
        </button>
        <button
          onClick={() => navigate("/suivi-candidature")}
          className="flex-1 bg-[#009B4D] text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-lg shadow-[#009B4D]/20 hover:bg-[#008040] transition-all transform hover:scale-[1.01]"
        >
          <ArrowRight size={20} />
          <span>Suivre ma candidature</span>
        </button>
      </div>
    </div>
  );
};
