import React, { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { step3Schema, Step3Data } from "../schemas/admissionSchemas";
import { useAdmissionStore } from "../store/useAdmissionStore";
import { User, Calendar, Flag, Phone, MapPin, CreditCard, FileText, ArrowRight, Camera, ChevronDown, Search, Briefcase, Accessibility } from "lucide-react";
import { uploadAdmissionFile } from "../utils/uploadAdmissionFile";
import { buildInternationalPhone, countryOptions, defaultCountry, findCountryByCode, findCountryByName, findCountryByPhone, getNationalPhoneValue, normalizeCountrySearch } from "../utils/countries";
import { HANDICAPS, PAYS_MAROC, PieceIdentite, pieceIdentitePour, useReferentielsMinistere, valeurOfficielle } from "../utils/referentielsMinistere";

const PIECES: Record<PieceIdentite, { libelle: string; exemple: string; aide: string; document: string }> = {
  CNI: { libelle: "N° CNIE", exemple: "Ex : AB123456", aide: "CNIE requise pour les candidats marocains.", document: "CNIE (PDF recto-verso)" },
  // Ancienne règle (dossiers déjà déposés) : le formulaire demande désormais le passeport aux étrangers.
  TITRE_SEJOUR: { libelle: "N° Titre de séjour", exemple: "Ex : AL123456", aide: "", document: "Titre de séjour et passeport (un seul PDF)" },
  PASSPORT: { libelle: "N° Passeport", exemple: "Ex : AB1234567", aide: "Candidats étrangers : le passeport est votre pièce d'identité.", document: "Passeport, et titre de séjour si vous en avez un (un seul PDF)" },
};

export const Step3PersonalInfo: React.FC = () => {
  const { updateFormData, nextStep, formData } = useAdmissionStore();
  const [isUploading, setIsUploading] = useState(false);
  const [countryMenuOpen, setCountryMenuOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [phoneCodeMenuOpen, setPhoneCodeMenuOpen] = useState(false);
  const [phoneCountrySearch, setPhoneCountrySearch] = useState("");
  const initialPhoneCountry = findCountryByCode(formData.phoneCountryCode) || findCountryByPhone(formData.phone) || defaultCountry;
  const [selectedPhoneCountry, setSelectedPhoneCountry] = useState(initialPhoneCountry);
  const [minBirthDate, maxBirthDate] = useMemo(() => {
    const ilYa = (ans: number) => {
      const date = new Date();
      date.setFullYear(date.getFullYear() - ans);
      return date.toISOString().slice(0, 10);
    };
    return [ilYa(70), ilYa(14)];
  }, []);
  const { refs, erreur: erreurReferentiels } = useReferentielsMinistere();
  const { register, handleSubmit, watch, control, setValue, setError, formState: { errors } } = useForm<Step3Data>({
    resolver: zodResolver(step3Schema),
    defaultValues: {
      ...formData,
      nom: formData.nom || "",
      prenom: formData.prenom || "",
      gender: formData.gender === "F" || formData.gender === "M" ? formData.gender : undefined,
      lieuNaissance: formData.lieuNaissance || "",
      phone: getNationalPhoneValue(formData.phone, initialPhoneCountry),
      phoneCountryCode: initialPhoneCountry?.code || "MA",
      // Un seul pays : le pays d'origine (liste officielle) sert aussi de nationalité.
      paysOrigine: formData.paysOrigine || formData.nationality || PAYS_MAROC,
      nationality: formData.paysOrigine || formData.nationality || PAYS_MAROC,
      documentType: pieceIdentitePour(formData.paysOrigine || formData.nationality || PAYS_MAROC),
      titreSejour: formData.titreSejour || "",
      handicap: formData.handicap || "N",
      fonctionnaire: formData.fonctionnaire || "N",
      situationFamiliale: formData.situationFamiliale || "Célibataire",
      pereVivant: formData.pereVivant ?? true,
      mereVivante: formData.mereVivante ?? true,
    } as Step3Data,
  });

  const paysOrigine = useWatch({ control, name: "paysOrigine" });
  const marocain = paysOrigine === PAYS_MAROC;
  const piece = pieceIdentitePour(paysOrigine);
  const bacEtranger = useWatch({ control, name: "bacEtranger" });
  const pereVivant = useWatch({ control, name: "pereVivant" });
  const mereVivante = useWatch({ control, name: "mereVivante" });
  const drapeauPays = findCountryByName(paysOrigine);
  const filteredCountries = useMemo(() => {
    const query = normalizeCountrySearch(countrySearch);
    const liste = refs?.pays ?? [PAYS_MAROC];
    return query ? liste.filter((nom) => normalizeCountrySearch(nom).includes(query)) : liste;
  }, [countrySearch, refs]);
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

  // Pièce d'identité selon le pays (CNIE ou passeport) ; la nationalité suit le pays d'origine.
  useEffect(() => {
    if (!paysOrigine) return;
    setValue("documentType", pieceIdentitePour(paysOrigine));
    setValue("nationality", paysOrigine);
  }, [paysOrigine, setValue]);

  useEffect(() => {
    if (!selectedPhoneCountry) return;
    setValue("phoneCountryCode", selectedPhoneCountry.code, { shouldValidate: true, shouldDirty: true });
  }, [selectedPhoneCountry, setValue]);

  const onSubmit = async (data: Step3Data) => {
    // Le pays d'origine doit figurer dans la liste officielle du Ministère.
    const pays = valeurOfficielle(refs?.pays, data.paysOrigine);
    if (refs && !pays) {
      setError("paysOrigine", { message: "Choisissez un pays dans la liste proposée" });
      return;
    }
    setIsUploading(true);
    try {
      const { cniDocument, profilePhoto, ...cleanData } = data as Step3Data & { cniDocument?: unknown; profilePhoto?: unknown };
      const [cniDocumentUrl, profilePhotoUrl] = await Promise.all([
        uploadAdmissionFile(cniDocument),
        uploadAdmissionFile(profilePhoto),
      ]);
      updateFormData({
        ...cleanData,
        identityDocumentNumber: cleanData.identityDocumentNumber.trim().toUpperCase(),
        lieuNaissance: cleanData.lieuNaissance.trim(),
        nomPere: cleanData.pereVivant ? cleanData.nomPere?.trim() || "" : "",
        cinPere: cleanData.pereVivant ? cleanData.cinPere?.trim().toUpperCase() || "" : "",
        nomMere: cleanData.mereVivante ? cleanData.nomMere?.trim() || "" : "",
        cinMere: cleanData.mereVivante ? cleanData.cinMere?.trim().toUpperCase() || "" : "",
        cne: cleanData.bacEtranger ? "be" : cleanData.cne?.trim().toUpperCase() || "",
        nomAr: cleanData.nomAr?.trim() || "",
        prenomAr: cleanData.prenomAr?.trim() || "",
        paysOrigine: pays || cleanData.paysOrigine,
        nationality: pays || cleanData.paysOrigine,
        documentType: pieceIdentitePour(pays || cleanData.paysOrigine),
        titreSejour: marocain ? "" : cleanData.titreSejour?.trim().toUpperCase() || "",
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
        <p className="text-xs text-slate-500 mt-1">Veuillez compléter vos informations d'identité conformément à votre document légal (CNIE, titre de séjour ou passeport).</p>
      </div>

      {/* Nom & Prénom en français et en arabe */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label htmlFor="nom" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nom (Français) <span className="text-red-500">*</span></label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <User size={16} />
              </span>
              <input id="nom" {...register("nom")} placeholder="Nom" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all uppercase" />
            </div>
            {errors.nom && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.nom.message}</p>}
          </div>
          <div>
            <label htmlFor="prenom" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Prénom (Français) <span className="text-red-500">*</span></label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <User size={16} />
              </span>
              <input id="prenom" {...register("prenom")} placeholder="Prénom" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all" />
            </div>
            {errors.prenom && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.prenom.message}</p>}
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <label htmlFor="nomAr" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nom en arabe (الاسم العائلي) {marocain && <span className="text-red-500">*</span>}</label>
            <input id="nomAr" {...register("nomAr")} dir="rtl" lang="ar" placeholder="الاسم العائلي" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all text-right" />
            {errors.nomAr && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.nomAr.message}</p>}
          </div>
          <div>
            <label htmlFor="prenomAr" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Prénom en arabe (الاسم الشخصي) {marocain && <span className="text-red-500">*</span>}</label>
            <input id="prenomAr" {...register("prenomAr")} dir="rtl" lang="ar" placeholder="الاسم الشخصي" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all text-right" />
            {errors.prenomAr && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.prenomAr.message}</p>}
          </div>
        </div>
      </div>

      {/* Date de naissance, lieu de naissance, sexe */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label htmlFor="birthDate" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Date de naissance <span className="text-red-500">*</span></label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Calendar size={16} />
              </span>
            <input id="birthDate" type="date" min={minBirthDate} max={maxBirthDate} {...register("birthDate")} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all" />
          </div>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">Âge requis : entre 14 et 70 ans.</p>
          {errors.birthDate && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.birthDate.message}</p>}
        </div>
        <div>
          <label htmlFor="lieuNaissance" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Lieu de naissance <span className="text-red-500">*</span></label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <MapPin size={16} />
              </span>
            <input id="lieuNaissance" {...register("lieuNaissance")} placeholder="Ex : Casablanca" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all" />
          </div>
          {errors.lieuNaissance && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.lieuNaissance.message}</p>}
        </div>
        <div>
          <label htmlFor="gender" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Sexe <span className="text-red-500">*</span></label>
          <select id="gender" {...register("gender")} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all">
            <option value="">Sélectionner</option>
            <option value="F">Féminin</option>
            <option value="M">Masculin</option>
          </select>
          {errors.gender && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.gender.message}</p>}
        </div>
      </div>

      {/* Pays d'origine (liste officielle) + pièce d'identité (CNIE / passeport selon le pays) + CNE / Massar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Pays d'origine <span className="text-red-500">*</span></label>
          <div className="relative">
            <input type="hidden" {...register("paysOrigine")} />
            <input type="hidden" {...register("nationality")} />
            <input type="hidden" {...register("documentType")} />
            <button
              type="button"
              aria-label="Pays d'origine"
              onClick={() => { setPhoneCodeMenuOpen(false); setCountryMenuOpen((value) => !value); }}
              className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all"
            >
              <span className="flex items-center gap-2 min-w-0">
                {drapeauPays ? (
                  <img src={drapeauPays.flagUrl} alt="" className="w-5 h-3.5 rounded-sm object-cover ring-1 ring-slate-200" />
                ) : (
                  <Flag size={16} className="text-[#00599C] shrink-0" />
                )}
                <span className="truncate">{paysOrigine || "Sélectionner"}</span>
              </span>
              <ChevronDown size={16} className="text-slate-500 shrink-0" />
            </button>
            {countryMenuOpen && (
              <div className="absolute z-50 mt-2 w-full rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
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
                  {filteredCountries.map((nomPays) => (
                    <button
                      key={nomPays}
                      type="button"
                      onClick={() => {
                        setValue("paysOrigine", nomPays, { shouldValidate: true, shouldDirty: true });
                        setCountryMenuOpen(false);
                        setCountrySearch("");
                      }}
                      className="w-full px-3.5 py-2 text-left text-sm hover:bg-slate-50 truncate"
                    >
                      {nomPays}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">En cas de double nationalité incluant le Maroc, choisir Maroc.</p>
          {erreurReferentiels && (
            <p className="text-amber-700 text-[10px] font-semibold mt-1">Liste officielle momentanément indisponible : votre saisie sera vérifiée à l'envoi du dossier.</p>
          )}
          {errors.paysOrigine && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.paysOrigine.message}</p>}
        </div>

        <div>
          <label htmlFor="identityDocumentNumber" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">{PIECES[piece].libelle} <span className="text-red-500">*</span></label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <CreditCard size={16} />
              </span>
            <input id="identityDocumentNumber" {...register("identityDocumentNumber")} placeholder={PIECES[piece].exemple} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all uppercase" />
          </div>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">{PIECES[piece].aide}</p>
          {errors.identityDocumentNumber && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.identityDocumentNumber.message}</p>}
          {!marocain && (
            <div className="mt-3">
              <label htmlFor="titreSejour" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">N° Titre de séjour <span className="text-slate-400 normal-case font-semibold">(si vous résidez au Maroc)</span></label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <CreditCard size={16} />
                </span>
                <input id="titreSejour" {...register("titreSejour")} placeholder="Ex : AL123456" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all uppercase" />
              </div>
              {errors.titreSejour && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.titreSejour.message}</p>}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="cne" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">N° Massar / CNE <span className="text-red-500">*</span></label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <FileText size={16} />
              </span>
            {/* Bac hors système marocain : le champ contient « be » (code du Ministère) et ne se modifie plus. */}
            <input id="cne" {...register("cne")} readOnly={bacEtranger} maxLength={10} placeholder="Ex : R130000000" className={`w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none transition-all ${bacEtranger ? "bg-slate-100 text-slate-600 cursor-not-allowed lowercase" : "bg-slate-50 focus:bg-white focus:border-[#00599C] uppercase"}`} />
          </div>
          <label className="mt-1.5 flex items-center gap-2 text-[11px] font-semibold text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              {...register("bacEtranger", {
                onChange: (event) => setValue("cne", event.target.checked ? "be" : "", { shouldValidate: true, shouldDirty: true }),
              })}
              className="h-4 w-4 accent-[#00599C]"
            />
            Bac étranger / hors système marocain (code « be »)
          </label>
          {errors.cne && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.cne.message}</p>}
        </div>
      </div>

      {/* Téléphone, handicap, fonctionnaire */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">N° Téléphone <span className="text-red-500">*</span></label>
          <input type="hidden" {...register("phoneCountryCode")} />
          <div className="flex bg-slate-50 border border-slate-200 rounded-xl focus-within:bg-white focus-within:border-[#00599C] transition-all">
            <div className="relative">
              <button
                type="button"
                onClick={() => { setCountryMenuOpen(false); setPhoneCodeMenuOpen((value) => !value); }}
                className="h-full flex items-center gap-2 px-3.5 border-r border-slate-200 text-sm font-bold text-slate-700 bg-white/60 hover:bg-white transition-colors"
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
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Phone size={16} />
              </span>
              <input {...register("phone")} inputMode="tel" placeholder="Téléphone" className="w-full pl-10 pr-4 py-2.5 bg-transparent text-sm outline-none" />
            </div>
          </div>
          {errors.phone && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.phone.message}</p>}
        </div>

        <div>
          <label htmlFor="handicap" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Situation de handicap <span className="text-red-500">*</span></label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Accessibility size={16} />
              </span>
            <select id="handicap" {...register("handicap")} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all">
              {Object.entries(HANDICAPS).map(([code, libelle]) => <option key={code} value={code}>{libelle}</option>)}
            </select>
          </div>
          {errors.handicap && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.handicap.message}</p>}
        </div>
        <div>
          <label htmlFor="fonctionnaire" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Fonctionnaire <span className="text-red-500">*</span></label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Briefcase size={16} />
              </span>
            <select id="fonctionnaire" {...register("fonctionnaire")} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] outline-none transition-all">
              <option value="N">Non</option>
              <option value="O">Oui</option>
            </select>
          </div>
          {errors.fonctionnaire && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.fonctionnaire.message}</p>}
        </div>
      </div>

      <div className="p-6 bg-slate-50 rounded-[24px] border border-slate-100 space-y-4">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest">Situation familiale & parents</h3>
        <div className="max-w-xs">
          <label htmlFor="situationFamiliale" className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Situation familiale <span className="text-red-500">*</span></label>
          <select id="situationFamiliale" {...register("situationFamiliale")} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all">
            {["Célibataire", "Marié(e)", "Divorcé(e)", "Veuf(ve)"].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {errors.situationFamiliale && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors.situationFamiliale.message}</p>}
        </div>
        {([
          { cle: "Pere", vivant: "pereVivant", estVivant: pereVivant, libelle: "Le père est vivant", qui: "du père", exemple: "AB123456" },
          { cle: "Mere", vivant: "mereVivante", estVivant: mereVivante, libelle: "La mère est vivante", qui: "de la mère", exemple: "CD654321" },
        ] as const).map((p) => (
          <div key={p.cle} className="pt-3 border-t border-slate-200/70 space-y-3">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <input type="checkbox" {...register(p.vivant)} className="h-4 w-4 rounded border-slate-300 text-[#00599C]" />
              <span className="text-xs font-bold text-slate-700">{p.libelle}</span>
            </label>
            {p.estVivant && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor={`nom${p.cle}`} className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nom complet {p.qui} <span className="text-red-500">*</span></label>
                  <input id={`nom${p.cle}`} {...register(`nom${p.cle}`)} placeholder="Nom et prénom" className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
                  {errors[`nom${p.cle}`] && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors[`nom${p.cle}`]?.message}</p>}
                </div>
                <div>
                  <label htmlFor={`cin${p.cle}`} className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">CIN {p.qui} <span className="text-red-500">*</span></label>
                  <input id={`cin${p.cle}`} {...register(`cin${p.cle}`)} placeholder={`Ex : ${p.exemple}`} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm uppercase focus:border-[#00599C] outline-none transition-all" />
                  {errors[`cin${p.cle}`] && <p className="text-red-500 text-[10px] mt-1 font-semibold">{errors[`cin${p.cle}`]?.message}</p>}
                </div>
              </div>
            )}
          </div>
        ))}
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
            {PIECES[piece].document} <span className="text-red-500">*</span>
          </label>
          <input type="file" accept=".pdf" {...register("cniDocument")} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#00599C]/10 file:text-[#00599C] hover:file:bg-[#00599C]/20 transition-all cursor-pointer" />
          <p className="text-[10px] text-slate-400 font-semibold">Obligatoire. PDF uniquement, taille maximale 5 Mo.</p>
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
