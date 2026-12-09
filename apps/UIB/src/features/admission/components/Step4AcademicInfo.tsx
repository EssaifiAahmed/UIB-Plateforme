import React, { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BOURSE_STATUTS, BourseStatut, PIECES_BOURSE, step4Schema, Step4Data } from "../schemas/admissionSchemas";
import { useAdmissionStore } from "../store/useAdmissionStore";
import { ArrowLeft, ArrowRight, HelpCircle, FileCheck } from "lucide-react";
import { uploadAdmissionFile } from "../utils/uploadAdmissionFile";
import { useReferentielsMinistere, valeurOfficielle } from "../utils/referentielsMinistere";
import { SearchableSelect } from "./SearchableSelect";

const FICHIERS_BOURSE = ["financialJustification", ...PIECES_BOURSE.map((p) => p.fichier)] as const;
type FichiersBourse = Partial<Record<(typeof FICHIERS_BOURSE)[number], unknown>>;
const sansFichiers = <T extends object>(data: T) =>
  Object.fromEntries(Object.entries(data).filter(([k]) => !(FICHIERS_BOURSE as readonly string[]).includes(k))) as T;

const champ = "w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all";
const etiquette = "block text-[10px] font-bold text-slate-500 uppercase mb-1";

export const Step4AcademicInfo: React.FC = () => {
  const { updateFormData, markPendingSubmission, nextStep, prevStep, flushDraftToBackend, formData } = useAdmissionStore();
  const [isUploading, setIsUploading] = useState(false);
  const { refs } = useReferentielsMinistere();

  const initialStatut: BourseStatut =
    formData.bourseStatut || (formData.scholarshipRequested ? "DEMANDE" : "NON");

  const { register, handleSubmit, control, setValue, setError, getValues, watch, formState: { errors } } = useForm<Step4Data>({
    resolver: zodResolver(step4Schema),
    defaultValues: {
      bourseStatut: initialStatut,
      scholarshipRequested: initialStatut !== "NON",
      bourseType: formData.bourseType || "",
      bourseEtablissement: formData.bourseEtablissement || "",
      bourseProvince: formData.bourseProvince || "",
      bourseRegion: formData.bourseRegion || "",
      bourseRsu: formData.bourseRsu || "",
      parentsSepares: formData.parentsSepares ?? false,
      pereVivant: formData.pereVivant ?? true,
      nomPere: formData.nomPere || "",
      cinPere: formData.cinPere || "",
      professionPere: formData.professionPere || "",
      revenuBrutPere: formData.revenuBrutPere ?? "",
      mereVivante: formData.mereVivante ?? true,
      nomMere: formData.nomMere || "",
      cinMere: formData.cinMere || "",
      professionMere: formData.professionMere || "",
      revenuBrutMere: formData.revenuBrutMere ?? "",
      financialJustificationUrl: formData.financialJustificationUrl || "",
      rsuDocumentUrl: formData.rsuDocumentUrl || "",
      attestationRevenuUrl: formData.attestationRevenuUrl || "",
      attestationTravailUrl: formData.attestationTravailUrl || "",
      releveBancaireUrl: formData.releveBancaireUrl || "",
      bourseAutreDocumentUrl: formData.bourseAutreDocumentUrl || "",
    } as Step4Data,
  });

  useEffect(() => {
    const subscription = watch((value) => updateFormData(sansFichiers(value as Step4Data)));
    return () => subscription.unsubscribe();
  }, [watch, updateFormData]);

  const bourseStatut = useWatch({ control, name: "bourseStatut" });
  const bourseProvince = useWatch({ control, name: "bourseProvince" });
  const pereVivant = useWatch({ control, name: "pereVivant" });
  const mereVivante = useWatch({ control, name: "mereVivante" });
  const parentsSepares = useWatch({ control, name: "parentsSepares" });

  const handlePrev = () => {
    updateFormData(sansFichiers(getValues()));
    void flushDraftToBackend();
    prevStep();
  };

  const selectionnerStatut = (statut: BourseStatut) => {
    setValue("bourseStatut", statut, { shouldValidate: true });
    setValue("scholarshipRequested", statut !== "NON", { shouldValidate: true });
  };

  const onSubmit = async (data: Step4Data) => {
    let provinceOfficielle = data.bourseProvince;
    if (data.bourseStatut === "DEJA_ATTRIBUEE") {
      const province = valeurOfficielle(refs?.provinces, data.bourseProvince);
      if (refs && !province) {
        setError("bourseProvince", { message: "Choisissez une province dans la liste proposée" });
        return;
      }
      provinceOfficielle = province || data.bourseProvince;
    }

    setIsUploading(true);
    try {
      const dossierBourseUrl =
        data.bourseStatut === "DEJA_ATTRIBUEE"
          ? await uploadAdmissionFile(data.financialJustification)
          : undefined;
      const pieceUrls =
        data.bourseStatut === "DEMANDE"
          ? await Promise.all(PIECES_BOURSE.map((p) => uploadAdmissionFile((data as FichiersBourse)[p.fichier])))
          : [];

      updateFormData({
        ...sansFichiers(data),
        scholarshipRequested: data.bourseStatut !== "NON",
        bourseProvince: provinceOfficielle,
        ...(dossierBourseUrl ? { financialJustificationUrl: dossierBourseUrl } : {}),
        ...(data.bourseStatut === "DEMANDE"
          ? {
              ...Object.fromEntries(PIECES_BOURSE.flatMap((p, i) => (pieceUrls[i] ? [[p.url, pieceUrls[i]]] : []))),
              nomPere: data.pereVivant ? data.nomPere?.trim() || "" : "",
              cinPere: data.pereVivant ? data.cinPere?.trim().toUpperCase() || "" : "",
              professionPere: data.pereVivant ? data.professionPere?.trim() || "" : "",
              revenuBrutPere: data.pereVivant ? data.revenuBrutPere?.trim() || "0" : "",
              nomMere: data.mereVivante ? data.nomMere?.trim() || "" : "",
              cinMere: data.mereVivante ? data.cinMere?.trim().toUpperCase() || "" : "",
              professionMere: data.mereVivante ? data.professionMere?.trim() || "" : "",
              revenuBrutMere: data.mereVivante ? data.revenuBrutMere?.trim() || "0" : "",
            }
          : {}),
      });
      markPendingSubmission();
      void flushDraftToBackend();
      nextStep();
    } finally {
      setIsUploading(false);
    }
  };

  const choixBouton = (valeur: BourseStatut, libelle: string) => {
    const actif = bourseStatut === valeur;
    return (
      <button
        key={valeur}
        type="button"
        onClick={() => selectionnerStatut(valeur)}
        className={`flex flex-col items-center justify-center gap-3 p-5 rounded-2xl border-2 transition-all cursor-pointer bg-white ${
          actif ? "border-[#00599C] shadow-md ring-4 ring-[#00599C]/5" : "border-transparent hover:border-slate-200"
        }`}
      >
        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${actif ? "border-[#00599C] bg-[#00599C]" : "border-slate-300"}`}>
          {actif && <div className="w-2 h-2 bg-white rounded-full" />}
        </div>
        <span className={`font-bold text-sm text-center ${actif ? "text-[#00599C]" : "text-slate-600"}`}>{libelle}</span>
      </button>
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <input type="hidden" {...register("bourseStatut")} />
      <input type="hidden" {...register("scholarshipRequested")} />

      <div className="border-b border-slate-100 pb-4 mb-6">
        <h2 className="text-xl font-black text-slate-800">Page 3 : Bourse d'études</h2>
        <p className="text-xs text-slate-500 mt-1">Indiquez votre situation vis-à-vis de la bourse d'études.</p>
      </div>

      <div className="bg-slate-50 rounded-[32px] p-8 border border-slate-100">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 bg-white rounded-2xl shadow-sm flex items-center justify-center text-[#00599C] mb-4">
            <HelpCircle size={28} />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Situation de bourse</h3>
          <p className="text-sm text-slate-500 max-w-md mt-1">
            Avez-vous déjà une bourse attribuée, souhaitez-vous faire une demande de bourse ou passer cette étape ?
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
          {choixBouton("DEJA_ATTRIBUEE", BOURSE_STATUTS.DEJA_ATTRIBUEE)}
          {choixBouton("DEMANDE", BOURSE_STATUTS.DEMANDE)}
          {choixBouton("NON", BOURSE_STATUTS.NON)}
        </div>

        {bourseStatut === "DEJA_ATTRIBUEE" && (
          <div className="mt-10 space-y-6 max-w-2xl mx-auto p-6 bg-white rounded-[24px] border border-slate-200 shadow-sm animate-in zoom-in-95 duration-300">
            <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider">Bourse déjà attribuée</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="bourseEtablissement" className={etiquette}>
                  Fondation / Organisme qui a attribué la bourse <span className="text-red-500">*</span>
                </label>
                <input
                  id="bourseEtablissement"
                  {...register("bourseEtablissement")}
                  placeholder="Ex : Fondation, organisme, ministère…"
                  className={champ}
                />
                {errors.bourseEtablissement && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.bourseEtablissement.message}</p>}
              </div>

              <div>
                <label htmlFor="bourseProvince" className={etiquette}>
                  Province <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  id="bourseProvince"
                  value={bourseProvince || ""}
                  onChange={(val) => setValue("bourseProvince", val, { shouldValidate: true, shouldDirty: true })}
                  options={refs?.provinces || []}
                  placeholder="Province ou préfecture (ex. Rabat)"
                />
                {errors.bourseProvince && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.bourseProvince.message}</p>}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <label htmlFor="financialJustification" className="flex items-center gap-2 text-[11px] font-bold text-slate-700 mb-2">
                <FileCheck className="text-[#009B4D] w-4 h-4 shrink-0" />
                Copie du dossier de bourse (PDF, max 5 Mo) <span className="text-red-500">*</span>
              </label>
              <input
                id="financialJustification"
                type="file"
                accept=".pdf,application/pdf"
                {...register("financialJustification")}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#009B4D]/10 file:text-[#009B4D] hover:file:bg-[#009B4D]/20 transition-all cursor-pointer"
              />
              {formData.financialJustificationUrl && (
                <p className="text-[10px] text-[#009B4D] font-bold mt-1">Document déjà déposé.</p>
              )}
              {typeof errors.financialJustification?.message === "string" && (
                <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.financialJustification.message}</p>
              )}
            </div>
          </div>
        )}

        {bourseStatut === "DEMANDE" && (
          <div className="mt-10 space-y-6 max-w-2xl mx-auto p-6 bg-white rounded-[24px] border border-slate-200 shadow-sm animate-in zoom-in-95 duration-300">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              <div>
                <label htmlFor="bourseRsu" className={etiquette}>
                  Identifiant / Score RSU (Registre Social Unifié) <span className="text-red-500">*</span>
                </label>
                <input
                  id="bourseRsu"
                  {...register("bourseRsu")}
                  placeholder="Ex : RSU-123456 ou score"
                  className={champ}
                />
                {errors.bourseRsu && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.bourseRsu.message}</p>}
              </div>

              <label className="flex items-center gap-3 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(parentsSepares)}
                  onChange={(e) => setValue("parentsSepares", e.target.checked, { shouldValidate: true })}
                  className="w-4 h-4 accent-[#00599C]"
                />
                <span className="text-xs font-bold text-slate-700">Les parents sont séparés / divorcés</span>
              </label>
            </div>

            <div className="border-t border-slate-100 pt-5 space-y-4">
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Renseignements personnels des parents</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    titre: "Père",
                    vivantField: "pereVivant" as const,
                    estVivant: pereVivant !== false,
                    libelleVivant: "Le père est vivant",
                    nomField: "nomPere" as const,
                    cinField: "cinPere" as const,
                    profField: "professionPere" as const,
                    revField: "revenuBrutPere" as const,
                    exempleCin: "AB123456",
                  },
                  {
                    titre: "Mère",
                    vivantField: "mereVivante" as const,
                    estVivant: mereVivante !== false,
                    libelleVivant: "La mère est vivante",
                    nomField: "nomMere" as const,
                    cinField: "cinMere" as const,
                    profField: "professionMere" as const,
                    revField: "revenuBrutMere" as const,
                    exempleCin: "CD654321",
                  },
                ].map((parent) => (
                  <div key={parent.titre} className="p-4 bg-slate-50/70 rounded-2xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#00599C] uppercase">{parent.titre}</span>
                      <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={parent.estVivant}
                          onChange={(e) => setValue(parent.vivantField, e.target.checked, { shouldValidate: true })}
                          className="w-4 h-4 accent-[#00599C]"
                        />
                        {parent.libelleVivant}
                      </label>
                    </div>

                    {parent.estVivant ? (
                      <div className="space-y-3">
                        <div>
                          <label htmlFor={parent.nomField} className={etiquette}>Nom complet <span className="text-red-500">*</span></label>
                          <input id={parent.nomField} {...register(parent.nomField)} placeholder="Prénom et nom" className={champ} />
                          {errors[parent.nomField] && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors[parent.nomField]?.message}</p>}
                        </div>
                        <div>
                          <label htmlFor={parent.cinField} className={etiquette}>CIN <span className="text-red-500">*</span></label>
                          <input id={parent.cinField} {...register(parent.cinField)} placeholder={parent.exempleCin} className={`${champ} uppercase`} />
                          {errors[parent.cinField] && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors[parent.cinField]?.message}</p>}
                        </div>
                        <div>
                          <label htmlFor={parent.profField} className={etiquette}>Profession <span className="text-red-500">*</span></label>
                          <input id={parent.profField} {...register(parent.profField)} placeholder="Ex : Fonctionnaire, Commerçant, Sans emploi…" className={champ} />
                          {errors[parent.profField] && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors[parent.profField]?.message}</p>}
                        </div>
                        <div>
                          <label htmlFor={parent.revField} className={etiquette}>
                            Revenu brut annuel (année précédente, DH) <span className="text-red-500">*</span>
                          </label>
                          <input
                            id={parent.revField}
                            type="number"
                            min="0"
                            step="any"
                            {...register(parent.revField)}
                            placeholder="Saisissez 0 si néant"
                            className={champ}
                          />
                          <p className="text-[10px] text-slate-400 mt-1">Indiquez 0 en cas de néant.</p>
                          {errors[parent.revField] && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors[parent.revField]?.message}</p>}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">Décédé(e) — aucun renseignement requis.</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5 space-y-5">
              <p className="text-[11px] font-black text-slate-700 uppercase tracking-wider">
                Pièces justificatives (un PDF par pièce, max 5 Mo)
              </p>

              {PIECES_BOURSE.map((piece) => {
                const erreur = errors[piece.fichier]?.message;
                return (
                  <div key={piece.fichier}>
                    <label htmlFor={piece.fichier} className="flex items-center gap-2 text-[11px] font-bold text-slate-600 mb-2">
                      <FileCheck className="text-[#009B4D] w-4 h-4 shrink-0" />
                      {piece.libelle}
                      {piece.obligatoire && <span className="text-red-500">*</span>}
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
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-between items-center pt-6">
        <button type="button" onClick={handlePrev} className="flex items-center gap-2 px-8 py-3 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors">
          <ArrowLeft size={18} /> Retour
        </button>
        <button type="submit" disabled={isUploading} className="flex items-center gap-2 bg-[#00599C] text-white font-bold py-3 px-10 rounded-xl shadow-lg shadow-[#00599C]/20 hover:bg-[#004880] transition-all disabled:opacity-60">
          {isUploading ? "Upload..." : "Suivant"} <ArrowRight size={18} />
        </button>
      </div>
    </form>
  );
};
