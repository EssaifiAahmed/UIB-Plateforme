import React, { useEffect, useState } from "react";
import { useAdmissionStore } from "../store/useAdmissionStore";
import { ArrowLeft, ArrowRight, CheckCircle2, Download, Printer, Loader2, AlertCircle } from "lucide-react";
import { erpApi } from "../../../lib/erpApi";
import { toast } from "sonner";
import uibLogo from "@/assets/uib-logo.png";
import { useNavigate } from "react-router-dom";
import { deleteAdmissionDraft } from "../utils/admissionDraftApi";
import { dossierToAdmissionFormData } from "../utils/dossierToAdmissionFormData";
import { downloadReceiptPdf } from "../utils/downloadReceiptPdf";
import { ReceiptConfirmModal } from "./ReceiptConfirmModal";
import { HANDICAPS, MENTIONS } from "../utils/referentielsMinistere";
import { PIECES_BOURSE, TYPES_BOURSE, TypeBourse } from "../schemas/admissionSchemas";

const dateFr = (iso?: string) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split("-").reverse().join("/") : iso || "—");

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

/** consultation : affiche seulement le reçu du dossier déjà envoyé, sans jamais soumettre. */
export const Step7SummaryReceipt: React.FC<{ consultation?: boolean }> = ({ consultation = false }) => {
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

        if (consultation || !pendingSubmission) {
          const existingDossier = await erpApi.get("/admissions/my-dossier");
          if (existingDossier.data) {
            setSubmittedDossier(existingDossier.data);
            return;
          }
          if (consultation) throw new Error("Aucune candidature envoyée pour le moment.");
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
            : formData.diplomaType !== "bac"
              ? formData.releveNotesBac3Url
              : undefined;

        const payload = {
          documentType: formData.documentType || "CNI",
          cin: formData.documentType === "CNI" ? formData.identityDocumentNumber || "" : undefined,
          passeport: formData.documentType === "PASSPORT" ? formData.identityDocumentNumber || "" : undefined,
          titre_sejour: formData.documentType === "PASSPORT" ? formData.titreSejour || undefined : undefined,
          cne: formData.cne || undefined,
          telephone: formData.phone || "",
          date_naissance: formData.birthDate || "",
          adresse: formData.address || "",
          sexe: formData.gender || "M",
          lieu_naissance: formData.lieuNaissance || undefined,
          situation_familiale: formData.situationFamiliale || undefined,
          parents_separes: Boolean(formData.parentsSepares),
          pere_vivant: formData.pereVivant ?? true,
          nom_pere: formData.pereVivant === false ? undefined : formData.nomPere || undefined,
          cin_pere: formData.pereVivant === false ? undefined : formData.cinPere || undefined,
          profession_pere: formData.pereVivant === false ? undefined : formData.professionPere || undefined,
          revenu_brut_pere:
            formData.pereVivant === false || formData.revenuBrutPere === undefined || formData.revenuBrutPere === ""
              ? undefined
              : Number(String(formData.revenuBrutPere).replace(",", ".")),
          mere_vivante: formData.mereVivante ?? true,
          nom_mere: formData.mereVivante === false ? undefined : formData.nomMere || undefined,
          cin_mere: formData.mereVivante === false ? undefined : formData.cinMere || undefined,
          profession_mere: formData.mereVivante === false ? undefined : formData.professionMere || undefined,
          revenu_brut_mere:
            formData.mereVivante === false || formData.revenuBrutMere === undefined || formData.revenuBrutMere === ""
              ? undefined
              : Number(String(formData.revenuBrutMere).replace(",", ".")),
          nationalite: formData.nationality || "",
          photo_url: formData.profilePhotoUrl || undefined,
          diplomaType: formData.diplomaType || "bac",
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
          demande_bourse: (formData.bourseStatut || (formData.scholarshipRequested ? "DEMANDE" : "NON")) !== "NON",
          bourse_statut: formData.bourseStatut || (formData.scholarshipRequested ? "DEMANDE" : "NON"),
          bourse_rsu: formData.bourseStatut === "DEMANDE" ? formData.bourseRsu || undefined : undefined,
          fich_rsu: formData.scholarshipRequested ? formData.rsuDocumentUrl || undefined : undefined,
          bourse_type: formData.scholarshipRequested ? formData.bourseType || undefined : undefined,
          bourse_etablissement: formData.bourseStatut === "DEJA_ATTRIBUEE" ? formData.bourseEtablissement || undefined : undefined,
          bourse_province: formData.bourseStatut === "DEJA_ATTRIBUEE" ? formData.bourseProvince || undefined : undefined,
          bourse_region: formData.scholarshipRequested ? formData.bourseRegion || undefined : undefined,
          bourse_attestation_travail_url: formData.scholarshipRequested ? formData.attestationTravailUrl || undefined : undefined,
          bourse_releve_bancaire_url: formData.scholarshipRequested ? formData.releveBancaireUrl || undefined : undefined,
          bourse_attestation_revenu_url: formData.scholarshipRequested ? formData.attestationRevenuUrl || undefined : undefined,
          cin_url: formData.cniDocumentUrl || undefined,
          bac_url: formData.diplomeBacUrl || formData.diplomeBac2Url || formData.diplomeBac3Url || undefined,
          releve_notes_url: postBacReleveUrl || formData.releveNotesBacUrl || undefined,
          diplome_bac_url: formData.diplomeBacUrl || undefined,
          releve_notes_bac_url: formData.releveNotesBacUrl || undefined,
          diplome_bac2_url: formData.diplomeBac2Url || undefined,
          releve_notes_bac2_url: formData.releveNotesBac2Url || undefined,
          diplome_bac3_url: formData.diplomeBac3Url || undefined,
          releve_notes_bac3_url: formData.releveNotesBac3Url || undefined,
          justificatif_bourse_url:
            formData.bourseStatut === "DEJA_ATTRIBUEE"
              ? formData.financialJustificationUrl || undefined
              : formData.bourseStatut === "DEMANDE"
                ? formData.bourseAutreDocumentUrl || undefined
                : undefined,
          // Informations exigées par le Ministère (contrôlées par l'ERP avec les nomenclatures officielles)
          nom_ar: formData.nomAr || undefined,
          prenom_ar: formData.prenomAr || undefined,
          pays_origine: formData.paysOrigine || undefined,
          diplome_acces: formData.diplomeAcces || undefined,
          bac_serie: formData.bacSerie || undefined,
          bac_annee: formData.bacAnnee ? parseInt(formData.bacAnnee, 10) : undefined,
          mention_diplome_acces: formData.mentionDiplome || undefined,
          lieu_obtention_diplome: formData.lieuObtention || undefined,
          handicap: formData.handicap || undefined,
          est_fonctionnaire: formData.fonctionnaire === "O",
          annee_diplome_acces: formData.anneeDiplome ? parseInt(formData.anneeDiplome, 10) : undefined,
          etablissement_diplome_acces: formData.etablissementDiplome || undefined,
          bac_mention: formData.mentionBac || undefined,
          bac_province: formData.provinceBac || undefined,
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
  }, [clearPendingSubmission, consultation, formData, pendingSubmission]);

  const handlePrint = () => {
    window.print();
  };

  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [confirmPdfOpen, setConfirmPdfOpen] = useState(false);

  const executeDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadReceiptPdf(receiptNumber);
      setSubmittedDossier((prev: any) => (prev ? { ...prev, recu_telecharge_le: prev.recu_telecharge_le || new Date().toISOString() } : prev));
      setConfirmPdfOpen(false);
      toast.success("Reçu téléchargé. Votre candidature est désormais verrouillée.");
    } catch (err) {
      console.error("Erreur téléchargement PDF", err);
      toast.error("Impossible de télécharger le reçu PDF. Veuillez réessayer.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadPdf = () => {
    if (submittedDossier?.recu_telecharge_le) {
      void executeDownloadPdf();
      return;
    }
    setConfirmPdfOpen(true);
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

  // Le reçu reflète le dossier enregistré (consultable plus tard depuis le suivi de candidature).
  const recu = submittedDossier ? { ...formData, ...dossierToAdmissionFormData(submittedDossier, consultation ? {} : formData) } : formData;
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
            size: auto;
            margin: 0mm;
          }
          body {
            margin: 1.2cm !important;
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
            padding: 24px !important;
            margin: 0;
            background: white !important;
            color: black !important;
            border: none !important;
            box-shadow: none !important;
          }
          body, #uib-printable-receipt, #uib-printable-receipt * {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif !important;
            font-weight: 500 !important;
          }
          #uib-printable-receipt h1,
          #uib-printable-receipt h2,
          #uib-printable-receipt h3,
          #uib-printable-receipt h4,
          #uib-printable-receipt th,
          #uib-printable-receipt .accent-label {
            font-weight: 650 !important;
          }
          .space-y-8 > :not([hidden]) ~ :not([hidden]) {
            margin-top: 1.25rem !important;
          }
          .p-6 {
            padding: 1rem !important;
          }
          .grid {
            gap: 1.25rem !important;
          }
          .no-print {
            display: none !important;
          }
          .print-border {
            border: 1px solid #cbd5e1 !important;
            border-radius: 12px !important;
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
        className="bg-white rounded-2xl p-8 md:p-10 border border-slate-200 shadow-xl space-y-8 print-container print-border relative overflow-hidden text-[#1E293B]"
      >
        <div className="flex flex-col md:flex-row justify-between items-start border-b border-slate-200 pb-6 gap-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 flex items-center justify-center">
              <img src={uibLogo} alt="UIB Logo" className="max-w-full max-h-full object-contain" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#00599C] tracking-tight">UNIVERSITÉ INTERNATIONALE</h1>
              <h2 className="text-lg font-semibold text-slate-800 tracking-tight">DE BLEU (UIB)</h2>
              <p className="text-[9px] text-slate-500 uppercase font-medium tracking-widest mt-0.5">Excellence Académique & Innovation</p>
            </div>
          </div>
          <div className="text-center md:text-right">
            <span className="inline-block px-3 py-1 bg-[#F8FAFC] text-slate-500 text-[10px] font-semibold uppercase tracking-widest rounded border border-[#E2E8F0] mb-2">
              Dossier de Pré-inscription
            </span>
            <p className="text-xs text-slate-500 font-medium">N° Reçu : <span className="text-[#00599C] font-semibold">{receiptNumber}</span></p>
            <p className="text-[10px] text-slate-400 font-medium mt-1">Date de Soumission: {formattedDate}</p>
          </div>
        </div>

        <div className="text-center py-2">
          <h3 className="text-2xl font-bold text-[#005493] uppercase tracking-wide">Reçu Officiel de Pré-inscription</h3>
          <div className="w-24 h-1 bg-[#005493] mx-auto mt-3 rounded-full" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
          <div className="p-6 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] space-y-4">
            <h4 className="font-semibold text-xs text-[#00599C] uppercase tracking-widest border-b border-slate-200 pb-2 accent-label">
              1. Informations Personnelles
            </h4>
            <div className="space-y-2">
              <p className="text-slate-600 font-medium">Nom Complet : <span className="font-semibold text-slate-800">{recu.nom} {recu.prenom}</span></p>
              <p className="text-slate-600 font-medium">{recu.documentType === "PASSPORT" ? "Passeport" : recu.documentType === "TITRE_SEJOUR" ? "Titre de séjour" : "CNIE"} : <span className="font-medium text-slate-850">{recu.identityDocumentNumber}</span></p>
              {recu.documentType === "PASSPORT" && recu.titreSejour && (
                <p className="text-slate-600 font-medium">Titre de séjour : <span className="font-medium text-slate-850">{recu.titreSejour}</span></p>
              )}
              {(recu.nomAr || recu.prenomAr) && (
                <p className="text-slate-600 font-medium">Nom en arabe : <span dir="rtl" className="font-semibold text-slate-800">{recu.nomAr} {recu.prenomAr}</span></p>
              )}
              <p className="text-slate-600 font-medium">CNE / Massar : <span className="font-medium text-slate-850">{recu.cne || "—"}</span></p>
              <p className="text-slate-600 font-medium">Téléphone : <span className="font-medium text-slate-850">{recu.phone}</span></p>
              <p className="text-slate-600 font-medium">Email : <span className="font-medium text-slate-850">{recu.email}</span></p>
              <p className="text-slate-600 font-medium">Pays d'origine : <span className="font-medium text-slate-850">{recu.paysOrigine || recu.nationality}</span></p>
              {/* La page 1 déduit la nationalité du pays d'origine ; seuls d'anciens dossiers peuvent différer. */}
              {recu.nationality && recu.paysOrigine && recu.nationality !== recu.paysOrigine && (
                <p className="text-slate-600 font-medium">Nationalité : <span className="font-medium text-slate-850">{recu.nationality}</span></p>
              )}
              <p className="text-slate-600 font-medium">Date de Naissance : <span className="font-medium text-slate-850">{dateFr(recu.birthDate)}</span></p>
              <p className="text-slate-600 font-medium">Lieu de Naissance : <span className="font-medium text-slate-850">{recu.lieuNaissance}</span></p>
              <p className="text-slate-600 font-medium">Sexe : <span className="font-medium text-slate-850">{recu.gender === "F" ? "Féminin" : recu.gender === "M" ? "Masculin" : "—"}</span></p>
              <p className="text-slate-600 font-medium">Situation de handicap : <span className="font-medium text-slate-850">{HANDICAPS[recu.handicap || ""] || "—"}</span></p>
              <p className="text-slate-600 font-medium">Fonctionnaire : <span className="font-medium text-slate-850">{recu.fonctionnaire === "O" ? "Oui" : "Non"}</span></p>
              <p className="text-slate-600 font-medium">Adresse : <span className="font-medium text-slate-850">{recu.address || "—"}</span></p>
              <p className="text-slate-600 font-medium">Situation familiale : <span className="font-medium text-slate-850">{recu.situationFamiliale || "—"}</span></p>
              <p className="text-slate-600 font-medium">Père : <span className="font-medium text-slate-850">{recu.pereVivant === false ? "Décédé" : recu.nomPere ? `${recu.nomPere} (CIN ${recu.cinPere || "—"})` : "—"}</span></p>
              <p className="text-slate-600 font-medium">Mère : <span className="font-medium text-slate-850">{recu.mereVivante === false ? "Décédée" : recu.nomMere ? `${recu.nomMere} (CIN ${recu.cinMere || "—"})` : "—"}</span></p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="p-6 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] space-y-4">
              <h4 className="font-semibold text-xs text-[#00599C] uppercase tracking-widest border-b border-slate-200 pb-2 accent-label">
                2. Profil Académique
              </h4>
              <div className="space-y-2">
                <p className="text-slate-600 font-medium">Dernier Diplôme : <span className="font-semibold text-slate-800">{recu.diplomaType === "bac" ? "Baccalauréat" : recu.diplomaType?.replace("bac", "Bac ")}</span></p>
                <p className="text-slate-600 font-medium">Baccalauréat : <span className="font-semibold text-slate-800">{recu.bacType} ({recu.bacAnnee})</span></p>
                {(recu.noteRegionale || recu.noteNationale) && (
                  <p className="text-slate-600 font-medium">Notes du bac : <span className="font-medium text-slate-850">régionale {recu.noteRegionale || "—"} · nationale {recu.noteNationale || "—"}</span></p>
                )}
                {recu.diplomaType === "bac" ? (
                  <p className="text-slate-600 font-medium">Mention du bac : <span className="font-medium text-slate-850">{MENTIONS[recu.mentionDiplome || ""] || "—"}</span></p>
                ) : (
                  <p className="text-slate-600 font-medium">Mention et province du bac : <span className="font-medium text-slate-850">{MENTIONS[recu.mentionBac || ""] || "—"}, {recu.provinceBac || "—"}</span></p>
                )}
                <p className="text-slate-600 font-medium">Lieu d'obtention : <span className="font-medium text-slate-850">{recu.lieuObtention}</span></p>
                {recu.diplomaType && recu.diplomaType !== "bac" && (
                  <>
                    <p className="text-slate-600 font-medium">Diplôme d'accès : <span className="font-medium text-slate-850">{recu.diplomeAcces} ({recu.anneeDiplome}), {recu.etablissementDiplome}</span></p>
                    <p className="text-slate-600 font-medium">Spécialité : <span className="font-medium text-slate-850">{(recu.diplomaType === "bac+2" ? recu.bac2Field : recu.bac3Field) || "—"}</span></p>
                    <p className="text-slate-600 font-medium">Mention du diplôme : <span className="font-medium text-slate-850">{MENTIONS[recu.mentionDiplome || ""] || "—"}</span></p>
                    {(recu.diplomaType === "bac+2" || recu.diplomaType === "bac+3") && (
                      <p className="text-slate-600 font-medium">Notes des semestres : <span className="font-medium text-slate-850">
                        {[recu.notesS1, recu.notesS2, recu.notesS3, recu.notesS4, ...(recu.diplomaType === "bac+3" ? [recu.notesS5, recu.notesS6] : [])]
                          .map((n, i) => `S${i + 1} ${n || "—"}`).join(" · ")}
                      </span></p>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="p-6 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] space-y-4">
              <h4 className="font-semibold text-xs text-[#00599C] uppercase tracking-widest border-b border-slate-200 pb-2 accent-label">
                4. Bourse d'études
              </h4>
              <div>
                <p className="text-slate-600 font-medium">Demande de Bourse :
                  <span className={`ml-2 px-2 py-0.5 rounded text-xs font-semibold uppercase ${recu.scholarshipRequested ? "bg-green-100/70 text-green-800" : "bg-slate-200 text-slate-600"}`}>
                    {recu.scholarshipRequested ? "Oui" : "Non"}
                  </span>
                </p>
                {recu.scholarshipRequested && (
                  <>
                    <p className="text-slate-600 font-medium mt-2">
                      {TYPES_BOURSE[recu.bourseType as TypeBourse] || "Bourse"} — {recu.bourseEtablissement || "—"} · {recu.bourseProvince || "—"}, {recu.bourseRegion || "—"}
                    </p>
                    <p className="text-slate-600 font-medium mt-1">
                      Pièces : {PIECES_BOURSE.map((p) => `${p.court} ${recu[p.url] ? "✓" : "manquant"}`).join(" · ")}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] space-y-4">
          <h4 className="font-semibold text-xs text-[#00599C] uppercase tracking-widest border-b border-slate-200 pb-2 accent-label">
            3. Vœux de Formation Choisis (Ordre de Priorité)
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b-2 border-slate-350 text-slate-500 font-semibold uppercase tracking-wider text-left">
                  <th className="py-2.5">Priorité</th>
                  <th className="py-2.5">Formation</th>
                  <th className="py-2.5">École</th>
                  <th className="py-2.5">Campus</th>
                </tr>
              </thead>
              <tbody>
                {submittedDossier?.voeux && submittedDossier.voeux.length > 0 ? (
                  submittedDossier.voeux.map((voeu: any, idx: number) => (
                    <tr key={idx} className="border-b border-slate-200 font-medium text-slate-700">
                      <td className="py-3 font-semibold text-[#00599C]">Choix {idx + 1}</td>
                      <td className="py-3 font-semibold text-slate-900">{voeu.filiere?.nom}</td>
                      <td className="py-3">{voeu.filiere?.departement?.ecole?.nom || submittedDossier.ecole?.nom}</td>
                      <td className="py-3 font-semibold">{voeu.campus?.nom || submittedDossier.campus?.nom}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-3 text-center text-slate-400">Aucun choix disponible</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.02] text-slate-900 pointer-events-none -rotate-12 select-none z-0">
          <span className="text-9xl font-semibold tracking-widest">UIB</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 no-print">
        <button
          onClick={handlePrint}
          className="flex-1 bg-[#00599C] text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-lg shadow-[#00599C]/20 hover:bg-[#004880] transition-all transform hover:scale-[1.01]"
        >
          <Printer size={20} />
          <span>Imprimer le Reçu</span>
        </button>
        <button
          onClick={handleDownloadPdf}
          disabled={downloadingPdf}
          className="flex-1 bg-slate-800 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-lg shadow-slate-800/20 hover:bg-slate-900 transition-all transform hover:scale-[1.01] disabled:opacity-60"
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
      <ReceiptConfirmModal
        open={confirmPdfOpen}
        loading={downloadingPdf}
        onCancel={() => setConfirmPdfOpen(false)}
        onConfirm={() => void executeDownloadPdf()}
      />
    </div>
  );
};
