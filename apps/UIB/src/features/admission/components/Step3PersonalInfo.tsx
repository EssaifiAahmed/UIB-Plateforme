import React, { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { step3Schema, Step3Data } from "../schemas/admissionSchemas";
import { useAdmissionStore } from "../store/useAdmissionStore";
import { User, Calendar, Flag, Phone, MapPin, CreditCard, FileText, ArrowRight, Camera, ChevronDown, Search, Briefcase, Accessibility } from "lucide-react";
import { uploadAdmissionFile } from "../utils/uploadAdmissionFile";
import { buildInternationalPhone, countryOptions, defaultCountry, findCountryByCode, findCountryByPhone, getNationalPhoneValue, normalizeCountrySearch } from "../utils/countries";
import {
  CNE_HORS_SYSTEME_MAROCAIN,
  HANDICAPS_MINISTERE,
  OUI_NON_MINISTERE,
  PAYS_MINISTERE,
  SEXE_MINISTERE,
} from "../data/ministereNomenclatures";

const normalizeText = (value?: string) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export const Step3PersonalInfo: React.FC = () => {
  const { updateFormData, nextStep, formData } = useAdmissionStore();
  const [isUploading, setIsUploading] = useState(false);
  const [countryMenuOpen, setCountryMenuOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [phoneCodeMenuOpen, setPhoneCodeMenuOpen] = useState(false);
  const [phoneCountrySearch, setPhoneCountrySearch] = useState("");

  const initialNationality =
    formData.nationality && PAYS_MINISTERE.includes(formData.nationality)
      ? formData.nationality
      : "Maroc";
  const initialIsForeignBac =
    Boolean(formData.isForeignBac) ||
    formData.cne?.trim().toLowerCase() === CNE_HORS_SYSTEME_MAROCAIN;
  const initialPhoneCountry = findCountryByCode(formData.phoneCountryCode) || findCountryByPhone(formData.phone) || defaultCountry;
  const [selectedPhoneCountry, setSelectedPhoneCountry] = useState(initialPhoneCountry);

  const { maxBirthDate, minBirthDate } = useMemo(() => {
    const today = new Date();
    const maxDate = new Date(today.getFullYear() - 14, today.getMonth(), today.getDate());
    const minDate = new Date(today.getFullYear() - 70, today.getMonth(), today.getDate());
    return {
      maxBirthDate: maxDate.toISOString().slice(0, 10),
      minBirthDate: minDate.toISOString().slice(0, 10),
    };
  }, []);

  const initialGender = formData.gender === "F" || formData.gender === "M" ? formData.gender : undefined;

  const { register, handleSubmit, watch, control, setValue, formState: { errors } } = useForm<Step3Data>({
    resolver: zodResolver(step3Schema),
    defaultValues: {
      ...formData,
      nom: formData.nom || "",
      prenom: formData.prenom || "",
      nom_arabe: formData.nom_arabe || "",
      prenom_arabe: formData.prenom_arabe || "",
      lieu_naissance: formData.lieu_naissance || "",
      nationality: initialNationality,
      gender: initialGender,
      handicap: formData.handicap || "N",
      fonctionnaire: formData.fonctionnaire || "N",
      situation_familiale: (formData.situation_familiale as Step3Data["situation_familiale"]) || "Célibataire",
      pere_vivant: formData.pere_vivant ?? true,
      nom_pere: formData.nom_pere || "",
      cin_pere: formData.cin_pere || "",
      mere_vivante: formData.mere_vivante ?? true,
      nom_mere: formData.nom_mere || "",
      cin_mere: formData.cin_mere || "",
      documentType: initialNationality.toLowerCase() === "maroc" ? "CNI" : "PASSPORT",
      isForeignBac: initialIsForeignBac,
      cne: initialIsForeignBac ? CNE_HORS_SYSTEME_MAROCAIN : (formData.cne || ""),
      phone: getNationalPhoneValue(formData.phone, initialPhoneCountry),
      phoneCountryCode: initialPhoneCountry?.code || "MA",
    } as Step3Data,
  });

  const selectedNationality = useWatch({ control, name: "nationality" }) || "Maroc";
  const isMoroccan = selectedNationality.trim().toLowerCase() === "maroc";
  const isForeignBac = useWatch({ control, name: "isForeignBac" });
  const pereVivant = useWatch({ control, name: "pere_vivant" });
  const mereVivante = useWatch({ control, name: "mere_vivante" });

  useEffect(() => {
    setValue("documentType", isMoroccan ? "CNI" : "PASSPORT", { shouldValidate: false });
  }, [isMoroccan, setValue]);

  const filteredCountries = useMemo(() => {
    const query = normalizeText(countrySearch);
    if (!query) return PAYS_MINISTERE;
    return PAYS_MINISTERE.filter((countryName) => normalizeText(countryName).includes(query));
  }, [countrySearch]);

  const filteredPhoneCountries = useMemo(() => {
    const query = normalizeCountrySearch(phoneCountrySearch);
    if (!query) return countryOptions;
    return countryOptions.filter((country) =>
      normalizeCountrySearch(country.name).includes(query) ||
      country.code.toLowerCase().includes(query) ||
      country.dialCode.includes(query)
    );
  }, [phoneCountrySearch]);

  useEffect(() => {
    const subscription = watch((value) => {
      const { cniDocument, profilePhoto, ...draftData } = value as Step3Data & { cniDocument?: unknown; profilePhoto?: unknown };
      updateFormData(draftData);
    });

    return () => subscription.unsubscribe();
  }, [watch, updateFormData]);

  useEffect(() => {
    if (!selectedPhoneCountry) return;
    setValue("phoneCountryCode", selectedPhoneCountry.code, { shouldValidate: true, shouldDirty: true });
  }, [selectedPhoneCountry, setValue]);

  const onSubmit = async (data: Step3Data) => {
    setIsUploading(true);
    try {
      const { cniDocument, profilePhoto, ...cleanData } = data as Step3Data & { cniDocument?: unknown; profilePhoto?: unknown };
      const [cniDocumentUrl, profilePhotoUrl] = await Promise.all([
        uploadAdmissionFile(cniDocument),
        uploadAdmissionFile(profilePhoto),
      ]);
      const normalizedCne =
        cleanData.isForeignBac || cleanData.cne.trim().toLowerCase() === CNE_HORS_SYSTEME_MAROCAIN
          ? CNE_HORS_SYSTEME_MAROCAIN
          : cleanData.cne.trim().toUpperCase();

      updateFormData({
        ...cleanData,
        documentType: cleanData.nationality.trim().toLowerCase() === "maroc" ? "CNI" : "PASSPORT",
        cne: normalizedCne,
        identityDocumentNumber: cleanData.identityDocumentNumber.trim().toUpperCase(),
        phone: buildInternationalPhone(cleanData.phone, selectedPhoneCountry?.dialCode),
        ...(cniDocumentUrl ? { cniDocumentUrl } : {}),
        ...(profilePhotoUrl ? { profilePhotoUrl } : {}),
      });
      nextStep();
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <div className="border-b border-slate-100 pb-4 mb-6">
        <h2 className="text-xl font-black text-slate-800">Page 1 : Informations Personnelles</h2>
        <p className="text-xs text-slate-500 mt-1">Veuillez compléter vos informations d'identité conformément à votre document légal (CNIE ou Passeport).</p>
      </div>

      {/* Nom & Prénom en Français et en Arabe */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nom (Français) <span className="text-red-500">*</span></label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <User size={16} />
              </span>
              <input {...register("nom")} placeholder="Nom" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all uppercase" />
            </div>
            {errors.nom && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.nom.message}</p>}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Prénom (Français) <span className="text-red-500">*</span></label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <User size={16} />
              </span>
              <input {...register("prenom")} placeholder="Prénom" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all" />
            </div>
            {errors.prenom && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.prenom.message}</p>}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nom en Arabe (الاسم العائلي) <span className="text-red-500">*</span></label>
            <input
              dir="rtl"
              {...register("nom_arabe")}
              placeholder="الاسم العائلي"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all text-right"
            />
            {errors.nom_arabe && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.nom_arabe.message}</p>}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Prénom en Arabe (الاسم الشخصي) <span className="text-red-500">*</span></label>
            <input
              dir="rtl"
              {...register("prenom_arabe")}
              placeholder="الاسم الشخصي"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all text-right"
            />
            {errors.prenom_arabe && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.prenom_arabe.message}</p>}
          </div>
        </div>
      </div>

      {/* Date de naissance, Lieu de naissance, Sexe */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Date de naissance <span className="text-red-500">*</span></label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
              <Calendar size={16} />
            </span>
            <input type="date" min={minBirthDate} max={maxBirthDate} {...register("birthDate")} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all" />
          </div>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">Âge requis : entre 14 et 70 ans.</p>
          {errors.birthDate && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.birthDate.message}</p>}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Lieu de naissance <span className="text-red-500">*</span></label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
              <MapPin size={16} />
            </span>
            <input {...register("lieu_naissance")} placeholder="Ex: Casablanca" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all" />
          </div>
          {errors.lieu_naissance && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.lieu_naissance.message}</p>}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Sexe <span className="text-red-500">*</span></label>
          <select {...register("gender")} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all">
            <option value="">Sélectionner</option>
            {SEXE_MINISTERE.map((item) => (
              <option key={item.code} value={item.code}>{item.label}</option>
            ))}
          </select>
          {errors.gender && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.gender.message}</p>}
        </div>
      </div>

      {/* Pays d'origine (Nomenclature Ministère) + N° Document (CNIE / Passeport auto) + CNE / Massar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Pays d'origine <span className="text-red-500">*</span></label>
          <div className="relative">
            <input type="hidden" {...register("nationality")} />
            <button
              type="button"
              onClick={() => setCountryMenuOpen((value) => !value)}
              className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Flag size={16} className="text-[#00599C] shrink-0" />
                <span className="truncate">{selectedNationality || "Sélectionner"}</span>
              </span>
              <ChevronDown size={16} className="text-slate-500 shrink-0" />
            </button>
            {countryMenuOpen && (
              <div className="absolute z-40 mt-2 w-full rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                <div className="relative p-2 border-b border-slate-100">
                  <Search size={14} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={countrySearch}
                    onChange={(event) => setCountrySearch(event.target.value)}
                    placeholder="Rechercher un pays"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:bg-white focus:border-[#00599C]"
                  />
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {filteredCountries.map((countryName) => (
                    <button
                      key={countryName}
                      type="button"
                      onClick={() => {
                        setValue("nationality", countryName, { shouldValidate: true, shouldDirty: true });
                        setCountryMenuOpen(false);
                        setCountrySearch("");
                      }}
                      className="w-full px-3.5 py-2 text-left text-sm hover:bg-slate-50 truncate"
                    >
                      {countryName}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">En cas de double nationalité incluant le Maroc, choisir Maroc.</p>
          {errors.nationality && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.nationality.message}</p>}
        </div>

        <div>
          <input type="hidden" {...register("documentType")} />
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
            {isMoroccan ? "N° CNIE (Obligatoire)" : "N° Passeport (Obligatoire)"} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
              <CreditCard size={16} />
            </span>
            <input
              {...register("identityDocumentNumber")}
              placeholder={isMoroccan ? "Ex: AB123456" : "Ex: AB1234567"}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all uppercase"
            />
          </div>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">
            {isMoroccan ? "CNIE requise pour les étudiants marocains." : "Passeport requis pour les étudiants non marocains."}
          </p>
          {errors.identityDocumentNumber && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.identityDocumentNumber.message}</p>}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">N° Massar / CNE <span className="text-red-500">*</span></label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
              <FileText size={16} />
            </span>
            <input
              {...register("cne")}
              maxLength={15}
              readOnly={Boolean(isForeignBac)}
              placeholder="Ex: K123456789"
              className={`w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none transition-all ${
                isForeignBac ? "bg-slate-100 text-slate-600 cursor-not-allowed lowercase" : "bg-slate-50 focus:bg-white focus:border-[#00599C] uppercase"
              }`}
            />
          </div>
          <label className="mt-1.5 flex items-center gap-2 text-[11px] font-semibold text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              {...register("isForeignBac")}
              onChange={(event) => {
                const checked = event.target.checked;
                setValue("isForeignBac", checked, { shouldDirty: true });
                if (checked) {
                  setValue("cne", CNE_HORS_SYSTEME_MAROCAIN, { shouldValidate: true, shouldDirty: true });
                } else {
                  setValue("cne", "", { shouldValidate: true, shouldDirty: true });
                }
              }}
              className="rounded border-slate-300 text-[#00599C] focus:ring-[#00599C]"
            />
            <span>Bac étranger / hors système marocain (code « be »)</span>
          </label>
          {errors.cne && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.cne.message}</p>}
        </div>
      </div>

      {/* Téléphone, Handicap, Fonctionnaire */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">N° Téléphone <span className="text-red-500">*</span></label>
          <input type="hidden" {...register("phoneCountryCode")} />
          <div className="flex bg-slate-50 border border-slate-200 rounded-xl focus-within:bg-white focus-within:border-[#00599C] transition-all">
            <div className="relative z-50">
              <button
                type="button"
                onClick={() => setPhoneCodeMenuOpen((value) => !value)}
                className="h-full flex items-center gap-2 px-3 border-r border-slate-200 text-sm font-bold text-slate-700 bg-white/60 hover:bg-white transition-colors"
              >
                {selectedPhoneCountry && <img src={selectedPhoneCountry.flagUrl} alt={selectedPhoneCountry.name} className="w-5 h-3.5 rounded-sm object-cover ring-1 ring-slate-200" />}
                <span>{selectedPhoneCountry?.dialCode}</span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>
              {phoneCodeMenuOpen && (
                <div className="absolute z-50 left-0 top-full mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                  <div className="relative p-2 border-b border-slate-100">
                    <Search size={14} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={phoneCountrySearch}
                      onChange={(event) => setPhoneCountrySearch(event.target.value)}
                      placeholder="Rechercher un indicatif"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:bg-white focus:border-[#00599C]"
                    />
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {filteredPhoneCountries.map((country) => (
                      <button
                        key={`${country.code}-${country.dialCode}`}
                        type="button"
                        onClick={() => {
                          setSelectedPhoneCountry(country);
                          setValue("phoneCountryCode", country.code, { shouldValidate: true, shouldDirty: true });
                          setPhoneCodeMenuOpen(false);
                          setPhoneCountrySearch("");
                        }}
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left text-sm hover:bg-slate-50"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <img src={country.flagUrl} alt={country.name} className="w-5 h-3.5 rounded-sm object-cover ring-1 ring-slate-200" />
                          <span className="truncate">{country.name}</span>
                        </span>
                        <span className="text-xs font-semibold text-slate-500">{country.dialCode}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Phone size={15} />
              </span>
              <input {...register("phone")} inputMode="tel" placeholder="Téléphone" className="w-full pl-9 pr-3 py-2.5 bg-transparent text-sm outline-none" />
            </div>
          </div>
          {errors.phone && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.phone.message}</p>}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Situation de handicap <span className="text-red-500">*</span></label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
              <Accessibility size={16} />
            </span>
            <select {...register("handicap")} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all">
              {HANDICAPS_MINISTERE.map((item) => (
                <option key={item.code} value={item.code}>{item.label}</option>
              ))}
            </select>
          </div>
          {errors.handicap && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.handicap.message}</p>}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Fonctionnaire <span className="text-red-500">*</span></label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
              <Briefcase size={16} />
            </span>
            <select {...register("fonctionnaire")} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all">
              {OUI_NON_MINISTERE.map((item) => (
                <option key={item.code} value={item.code}>{item.label}</option>
              ))}
            </select>
          </div>
          {errors.fonctionnaire && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.fonctionnaire.message}</p>}
        </div>
      </div>

      <div className="p-6 bg-slate-50 rounded-[24px] border border-slate-100 space-y-5">
        <h3 className="text-xs font-black text-slate-700 uppercase tracking-widest">Situation familiale & Parents</h3>

        <div className="max-w-sm">
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Situation familiale <span className="text-red-500">*</span></label>
          <select {...register("situation_familiale")} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all">
            <option value="Célibataire">Célibataire</option>
            <option value="Marié(e)">Marié(e)</option>
            <option value="Divorcé(e)">Divorcé(e)</option>
          </select>
          {errors.situation_familiale && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.situation_familiale.message}</p>}
        </div>

        <div className="pt-2 border-t border-slate-200/70 space-y-3">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              {...register("pere_vivant")}
              onChange={(e) => {
                const checked = e.target.checked;
                setValue("pere_vivant", checked, { shouldValidate: true, shouldDirty: true });
                if (!checked) {
                  setValue("nom_pere", "", { shouldValidate: false });
                  setValue("cin_pere", "", { shouldValidate: false });
                  clearErrors(["nom_pere", "cin_pere"]);
                }
              }}
              className="h-4 w-4 rounded border-slate-300 text-[#00599C] focus:ring-[#00599C]"
            />
            <span className="text-xs font-bold text-slate-700">Le père est vivant</span>
          </label>

          {pereVivant && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-200">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nom complet du père <span className="text-red-500">*</span></label>
                <input {...register("nom_pere")} placeholder="Nom et prénom" className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
                {errors.nom_pere && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.nom_pere.message}</p>}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">CIN du père <span className="text-red-500">*</span></label>
                <input {...register("cin_pere")} placeholder="Ex: AB123456" className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm uppercase focus:border-[#00599C] outline-none transition-all" />
                {errors.cin_pere && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.cin_pere.message}</p>}
              </div>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-slate-200/70 space-y-3">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              {...register("mere_vivante")}
              onChange={(e) => {
                const checked = e.target.checked;
                setValue("mere_vivante", checked, { shouldValidate: true, shouldDirty: true });
                if (!checked) {
                  setValue("nom_mere", "", { shouldValidate: false });
                  setValue("cin_mere", "", { shouldValidate: false });
                  clearErrors(["nom_mere", "cin_mere"]);
                }
              }}
              className="h-4 w-4 rounded border-slate-300 text-[#00599C] focus:ring-[#00599C]"
            />
            <span className="text-xs font-bold text-slate-700">La mère est vivante</span>
          </label>

          {mereVivante && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-200">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nom complet de la mère <span className="text-red-500">*</span></label>
                <input {...register("nom_mere")} placeholder="Nom et prénom" className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
                {errors.nom_mere && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.nom_mere.message}</p>}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">CIN de la mère <span className="text-red-500">*</span></label>
                <input {...register("cin_mere")} placeholder="Ex: CD654321" className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm uppercase focus:border-[#00599C] outline-none transition-all" />
                {errors.cin_mere && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.cin_mere.message}</p>}
              </div>
            </div>
          )}
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Adresse de résidence <span className="text-red-500">*</span></label>
        <div className="relative">
          <span className="absolute top-3 left-3.5 text-slate-400">
            <MapPin size={16} />
          </span>
          <textarea {...register("address")} rows={2} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all" />
        </div>
        {errors.address && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.address.message}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-slate-50 rounded-[24px] border border-slate-100 space-y-2">
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">
            {isMoroccan ? "CNIE (PDF recto-verso obligatoire)" : "Passeport (PDF)"} <span className="text-red-500">*</span>
          </label>
          <input type="file" accept=".pdf" {...register("cniDocument")} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#00599C]/10 file:text-[#00599C] hover:file:bg-[#00599C]/20 transition-all cursor-pointer" />
          <p className="text-[10px] text-slate-400 font-semibold">
            {isMoroccan
              ? "Obligatoire. Scannez le recto et le verso de votre CIN dans un seul fichier PDF (max 5 Mo)."
              : "Obligatoire. PDF uniquement, taille maximale 5 Mo."}
          </p>
          {formData.cniDocumentUrl && <p className="text-[10px] text-[#009B4D] font-bold">Document déjà uploadé.</p>}
          {errors.cniDocument && <p className="text-red-500 text-[10px] mt-1 font-semibold">{String(errors.cniDocument.message)}</p>}
        </div>

        <div className="p-6 bg-slate-50 rounded-[24px] border border-slate-100 space-y-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-slate-400" />
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider">Photo de profil professionnelle <span className="text-red-500">*</span></label>
          </div>
          <input type="file" accept="image/jpeg,image/png,image/webp" {...register("profilePhoto")} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#00599C]/10 file:text-[#00599C] hover:file:bg-[#00599C]/20 transition-all cursor-pointer" />
          <p className="text-[10px] text-slate-400 font-semibold">Obligatoire. JPG, PNG ou WebP, fond neutre, visage net, taille maximale 5 Mo.</p>
          {formData.profilePhotoUrl && <p className="text-[10px] text-[#009B4D] font-bold">Photo déjà uploadée.</p>}
          {errors.profilePhoto && <p className="text-red-500 text-[10px] mt-1 font-semibold">{String(errors.profilePhoto.message)}</p>}
        </div>
      </div>

      <div className="flex justify-end pt-6">
        <button type="submit" disabled={isUploading} className="flex items-center gap-2 bg-[#00599C] text-white font-bold py-3 px-10 rounded-xl shadow-lg shadow-[#00599C]/20 hover:bg-[#004880] transition-all disabled:opacity-60">
          {isUploading ? "Upload..." : "Suivant"} <ArrowRight size={18} />
        </button>
      </div>
    </form>
  );
};
