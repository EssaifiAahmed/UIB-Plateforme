import React, { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PIECES_BOURSE, TYPES_BOURSE, step4Schema, Step4Data } from "../schemas/admissionSchemas";
import { useAdmissionStore } from "../store/useAdmissionStore";
import { ArrowLeft, ArrowRight, HelpCircle, FileCheck, Printer } from "lucide-react";
import { uploadAdmissionFile } from "../utils/uploadAdmissionFile";
import { useReferentielsMinistere, valeurOfficielle } from "../utils/referentielsMinistere";

const FICHIERS = PIECES_BOURSE.map((p) => p.fichier);
type Fichiers = Partial<Record<(typeof FICHIERS)[number], unknown>>;
const sansFichiers = <T extends object>(data: T) =>
  Object.fromEntries(Object.entries(data).filter(([k]) => !(FICHIERS as readonly string[]).includes(k))) as T;

const champ = "w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all";
const etiquette = "block text-[10px] font-bold text-slate-500 uppercase mb-1";

export const Step4AcademicInfo: React.FC = () => {
  const { updateFormData, markPendingSubmission, nextStep, prevStep, formData } = useAdmissionStore();
  const [isUploading, setIsUploading] = useState(false);
  const { refs } = useReferentielsMinistere();
  const { register, handleSubmit, control, setValue, setError, watch, formState: { errors } } = useForm<Step4Data>({
    resolver: zodResolver(step4Schema),
    defaultValues: {
      scholarshipRequested: formData.scholarshipRequested || false,
      bourseType: formData.bourseType || "",
      bourseEtablissement: formData.bourseEtablissement || "",
      bourseProvince: formData.bourseProvince || "",
      bourseRegion: formData.bourseRegion || "",
      rsuDocumentUrl: formData.rsuDocumentUrl || "",
      attestationTravailUrl: formData.attestationTravailUrl || "",
      releveBancaireUrl: formData.releveBancaireUrl || "",
      attestationRevenuUrl: formData.attestationRevenuUrl || "",
      financialJustificationUrl: formData.financialJustificationUrl || "",
    } as Step4Data,
  });

  useEffect(() => {
    const subscription = watch((value) => updateFormData(sansFichiers(value as Step4Data)));
    return () => subscription.unsubscribe();
  }, [watch, updateFormData]);

  const scholarshipRequested = useWatch({ control, name: "scholarshipRequested" });
  const bourseType = useWatch({ control, name: "bourseType" });

  const onSubmit = async (data: Step4Data) => {
    const province = valeurOfficielle(refs?.provinces, data.bourseProvince);
    if (data.scholarshipRequested && refs && !province) {
      setError("bourseProvince", { message: "Choisissez une province dans la liste proposée" });
      return;
    }
    setIsUploading(true);
    try {
      const urls = await Promise.all(PIECES_BOURSE.map((p) => uploadAdmissionFile((data as Fichiers)[p.fichier])));
      updateFormData({
        ...sansFichiers(data),
        bourseProvince: province || data.bourseProvince,
        ...Object.fromEntries(PIECES_BOURSE.flatMap((p, i) => (urls[i] ? [[p.url, urls[i]]] : []))),
      });
      markPendingSubmission();
      nextStep();
    } finally {
      setIsUploading(false);
    }
  };

  const choix = (valeur: boolean, libelle: string) => (
    <button
      type="button"
      onClick={() => setValue("scholarshipRequested", valeur, { shouldValidate: true })}
      className={`flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all cursor-pointer bg-white ${
        scholarshipRequested === valeur ? "border-[#00599C] shadow-md ring-4 ring-[#00599C]/5" : "border-transparent hover:border-slate-200"
      }`}
    >
      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${scholarshipRequested === valeur ? "border-[#00599C] bg-[#00599C]" : "border-slate-300"}`}>
        {scholarshipRequested === valeur && <div className="w-2 h-2 bg-white rounded-full" />}
      </div>
      <span className={`font-bold text-sm ${scholarshipRequested === valeur ? "text-[#00599C]" : "text-slate-600"}`}>{libelle}</span>
    </button>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <input type="hidden" {...register("scholarshipRequested")} />

      <div className="border-b border-slate-100 pb-4 mb-6">
        <h2 className="text-xl font-black text-slate-800">Page 3 : Demande de Bourse</h2>
        <p className="text-xs text-slate-500 mt-1">Souhaitez-vous bénéficier d'une bourse d'études ?</p>
      </div>

      <div className="bg-slate-50 rounded-[32px] p-8 border border-slate-100">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 bg-white rounded-2xl shadow-sm flex items-center justify-center text-[#00599C] mb-4">
            <HelpCircle size={28} />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Demande de bourse</h3>
          <p className="text-sm text-slate-500 max-w-sm mt-1">
            L'UIB propose des bourses d'excellence et des bourses sociales (RSU).
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
          {choix(true, "Oui, je demande")}
          {choix(false, "Non, passer")}
        </div>

        {scholarshipRequested && (
          <div className="mt-10 space-y-6 max-w-2xl mx-auto p-6 bg-white rounded-[24px] border border-slate-200 shadow-sm animate-in zoom-in-95 duration-300">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="bourseType" className={etiquette}>Type de bourse <span className="text-red-500">*</span></label>
                <select id="bourseType" {...register("bourseType")} className={champ}>
                  <option value="">Sélectionner</option>
                  {Object.entries(TYPES_BOURSE).map(([code, libelle]) => <option key={code} value={code}>{libelle}</option>)}
                </select>
                {errors.bourseType && <p className="text-red-500 text-[9px] mt-1">{errors.bourseType.message}</p>}
              </div>
              <div>
                <label htmlFor="bourseEtablissement" className={etiquette}>Établissement qui accorde la bourse <span className="text-red-500">*</span></label>
                <input id="bourseEtablissement" {...register("bourseEtablissement")} placeholder="Ex : UIB, fondation, organisme…" className={champ} />
                {errors.bourseEtablissement && <p className="text-red-500 text-[9px] mt-1">{errors.bourseEtablissement.message}</p>}
              </div>
              <div>
                <label htmlFor="bourseProvince" className={etiquette}>Province <span className="text-red-500">*</span></label>
                <input id="bourseProvince" {...register("bourseProvince")} list="liste-provinces-bourse" autoComplete="off" placeholder="Province ou préfecture (ex. Rabat)" className={champ} />
                <datalist id="liste-provinces-bourse">
                  {refs?.provinces.map((p) => <option key={p} value={p} />)}
                </datalist>
                {errors.bourseProvince && <p className="text-red-500 text-[9px] mt-1">{errors.bourseProvince.message}</p>}
              </div>
              <div>
                <label htmlFor="bourseRegion" className={etiquette}>Région <span className="text-red-500">*</span></label>
                <select id="bourseRegion" {...register("bourseRegion")} className={champ}>
                  <option value="">Sélectionner</option>
                  {refs?.regions?.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                {errors.bourseRegion && <p className="text-red-500 text-[9px] mt-1">{errors.bourseRegion.message}</p>}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider">Pièces justificatives (un PDF par pièce, max 5 Mo)</p>
                <a href="/pieces-a-fournir" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#00599C] hover:underline">
                  <Printer size={14} /> Liste des pièces à fournir (PDF)
                </a>
              </div>
              {PIECES_BOURSE.map((piece) => {
                const requis = piece.fichier === "rsuDocument" && bourseType === "SOCIALE";
                const erreur = errors[piece.fichier]?.message;
                return (
                  <div key={piece.fichier}>
                    <label htmlFor={piece.fichier} className="flex items-center gap-2 text-[11px] font-bold text-slate-600 mb-2">
                      <FileCheck className="text-[#009B4D] w-4 h-4 shrink-0" />
                      {piece.libelle} {requis && <span className="text-red-500">*</span>}
                    </label>
                    <input
                      id={piece.fichier}
                      type="file"
                      accept=".pdf,application/pdf"
                      {...register(piece.fichier)}
                      className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#009B4D]/10 file:text-[#009B4D] hover:file:bg-[#009B4D]/20 transition-all cursor-pointer"
                    />
                    {formData[piece.url] && <p className="text-[10px] text-[#009B4D] font-bold mt-1">Document déjà déposé.</p>}
                    {typeof erreur === "string" && <p className="text-red-500 text-[10px] mt-1 font-semibold">{erreur}</p>}
                  </div>
                );
              })}
              <p className="text-[10px] text-slate-400 font-semibold">
                Une pièce non jointe sera signalée « manquante » dans votre dossier de bourse : déposez toutes celles dont vous disposez.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-between items-center pt-6">
        <button type="button" onClick={prevStep} className="flex items-center gap-2 px-8 py-3 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors">
          <ArrowLeft size={18} /> Retour
        </button>
        <button type="submit" disabled={isUploading} className="flex items-center gap-2 bg-[#00599C] text-white font-bold py-3 px-10 rounded-xl shadow-lg shadow-[#00599C]/20 hover:bg-[#004880] transition-all disabled:opacity-60">
          {isUploading ? "Upload..." : "Suivant"} <ArrowRight size={18} />
        </button>
      </div>
    </form>
  );
};
