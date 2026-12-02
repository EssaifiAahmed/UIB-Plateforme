import React, { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { step4Schema, Step4Data } from "../schemas/admissionSchemas";
import { useAdmissionStore } from "../store/useAdmissionStore";
import { ArrowLeft, ArrowRight, HelpCircle, FileCheck, FileText, AlertTriangle } from "lucide-react";
import { uploadAdmissionFile } from "../utils/uploadAdmissionFile";

export const Step4AcademicInfo: React.FC = () => {
  const { updateFormData, markPendingSubmission, nextStep, prevStep, formData } = useAdmissionStore();
  const [isUploading, setIsUploading] = useState(false);
  const { register, handleSubmit, control, setValue, watch, formState: { errors } } = useForm<Step4Data>({
    resolver: zodResolver(step4Schema),
    defaultValues: {
      scholarshipRequested: formData.scholarshipRequested || false,
      rsuDocumentUrl: formData.rsuDocumentUrl || "",
      financialJustificationUrl: formData.financialJustificationUrl || "",
    } as Step4Data,
  });

  useEffect(() => {
    const subscription = watch((value) => {
      const { financialJustification, rsuDocument, ...draftData } = value as Step4Data & {
        financialJustification?: unknown;
        rsuDocument?: unknown;
      };
      updateFormData(draftData);
    });

    return () => subscription.unsubscribe();
  }, [watch, updateFormData]);

  const scholarshipRequested = useWatch({
    control,
    name: "scholarshipRequested",
  });

  const onSubmit = async (data: Step4Data) => {
    setIsUploading(true);
    try {
      const { financialJustification, rsuDocument, ...cleanData } = data as Step4Data & {
        financialJustification?: unknown;
        rsuDocument?: unknown;
      };
      const [rsuDocumentUrl, financialJustificationUrl] = await Promise.all([
        uploadAdmissionFile(rsuDocument),
        uploadAdmissionFile(financialJustification),
      ]);
      updateFormData({
        ...cleanData,
        ...(rsuDocumentUrl ? { rsuDocumentUrl } : {}),
        ...(financialJustificationUrl ? { financialJustificationUrl } : {}),
      });
      markPendingSubmission();
      nextStep();
    } finally {
      setIsUploading(false);
    }
  };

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
            L'UIB propose des bourses basées sur l'excellence académique et les critères sociaux (RSU).
          </p>
        </div>

        {/* Boutons robustes via setValue */}
        <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
          <button
            type="button"
            onClick={() => setValue("scholarshipRequested", true, { shouldValidate: true })}
            className={`flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all cursor-pointer ${
              scholarshipRequested === true
                ? "bg-white border-[#00599C] shadow-md ring-4 ring-[#00599C]/5"
                : "bg-white border-transparent hover:border-slate-200"
            }`}
          >
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${scholarshipRequested === true ? "border-[#00599C] bg-[#00599C]" : "border-slate-300"}`}>
               {scholarshipRequested === true && <div className="w-2 h-2 bg-white rounded-full" />}
            </div>
            <span className={`font-bold text-sm ${scholarshipRequested === true ? "text-[#00599C]" : "text-slate-600"}`}>Oui, je demande</span>
          </button>

          <button
            type="button"
            onClick={() => setValue("scholarshipRequested", false, { shouldValidate: true })}
            className={`flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all cursor-pointer ${
              scholarshipRequested === false
                ? "bg-white border-slate-400 shadow-md ring-4 ring-slate-400/5"
                : "bg-white border-transparent hover:border-slate-200"
            }`}
          >
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${scholarshipRequested === false ? "border-slate-500 bg-slate-500" : "border-slate-300"}`}>
               {scholarshipRequested === false && <div className="w-2 h-2 bg-white rounded-full" />}
            </div>
            <span className={`font-bold text-sm ${scholarshipRequested === false ? "text-slate-800" : "text-slate-600"}`}>Non, passer</span>
          </button>
        </div>

        {scholarshipRequested && (
          <div className="mt-10 space-y-6 max-w-md mx-auto p-6 bg-white rounded-[24px] border border-slate-200 shadow-sm animate-in zoom-in-95 duration-300">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <FileCheck className="text-[#009B4D] w-5 h-5" />
                <label className="text-[11px] font-black text-slate-600 uppercase tracking-wider">
                  Document RSU (PDF, max 5 Mo) <span className="text-red-500">*</span>
                </label>
              </div>
              <input
                type="file"
                accept=".pdf,application/pdf"
                {...register("rsuDocument")}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#009B4D]/10 file:text-[#009B4D] hover:file:bg-[#009B4D]/20 transition-all cursor-pointer"
              />
              {formData.rsuDocumentUrl && <p className="text-[10px] text-[#009B4D] font-bold mt-2">Document RSU déjà uploadé.</p>}
              <p className="text-[10px] text-slate-400 font-semibold mt-2">Veuillez téléverser l'attestation/document RSU complet en PDF.</p>
              {errors.rsuDocument && <p className="text-red-500 text-[10px] mt-2 font-semibold">{errors.rsuDocument.message}</p>}
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center gap-3 mb-3">
                <FileText className="text-[#00599C] w-5 h-5" />
                <label className="text-[11px] font-black text-slate-600 uppercase tracking-wider">
                  Justificatif de situation financière (PDF, max 5 Mo) <span className="text-red-500">*</span>
                </label>
              </div>
              <input type="file" accept=".pdf" {...register("financialJustification")} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#00599C]/10 file:text-[#00599C] hover:file:bg-[#00599C]/20 transition-all cursor-pointer" />
              {errors.financialJustification && <p className="text-red-500 text-[10px] mt-2 font-semibold">{errors.financialJustification.message}</p>}

              {/* Note d'information */}
              <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex gap-2.5">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                <span className="leading-normal">
                  <strong>Note importante :</strong> Un seul fichier PDF doit contenir tous les justificatifs de votre état financier (attestation de revenu des parents, certificat de non-activité, etc.).
                </span>
              </div>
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
