import React, { useEffect, useMemo, useState } from "react";
import { useForm, useWatch, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MAX_PROGRAM_CHOICES, NIVEAUX_SUPERIEURS, ProgramType, TYPES_FORMATION_PAR_NIVEAU, step5Schema, Step5Data } from "../schemas/admissionSchemas";
import { useAdmissionStore } from "../store/useAdmissionStore";
import { erpApi } from "../../../lib/erpApi";
import { ArrowLeft, ArrowRight, GraduationCap, Building2, BookOpen, Calculator, FileUp, Plus, Trash2, Info } from "lucide-react";
import { uploadAdmissionFile } from "../utils/uploadAdmissionFile";
import { DIPLOME_BAC, MENTIONS, PROVINCE_ETRANGERE, useReferentielsMinistere, valeurOfficielle } from "../utils/referentielsMinistere";
import { SearchableSelect } from "./SearchableSelect";

type FormationType = "PREPA" | "LICENCE" | "MASTER" | "CYCLE_INGENIEUR" | "DOCTORAT";

/** Libellés du dernier diplôme (Bac+3 à Bac+5 : diplôme supérieur saisi dans les champs « bac3 »). */
const NIVEAUX_LIBELLES: Record<string, string> = {
  bac: "Baccalauréat",
  "bac+2": "Bac + 2",
  "bac+3": "Bac + 3 (Licence)",
  "bac+4": "Bac + 4 (Bachelor)",
  "bac+5": "Bac + 5 (Master / Ingénieur)",
};

type FormationOption = {
  id: string;
  name: string;
  code: string;
  schoolId: string;
  type: FormationType;
  /** Campus où la filière est accréditée ("" = accréditation sans campus). */
  campusAccredites: string[];
};

type CampusOption = {
  id: string;
  name: string;
  search: string;
};

type SchoolOption = {
  id: string;
  name: string;
  search: string;
  campusIds: string[];
};

const sidiBennourFormationCodes = new Set([
  "STS-L-LIDSED",
  "STS-L-LIDE-S",
  "STS-L-LGIH",
  "STS-L-LGILH",
  "STS-L-LSG",
  "STE-L-QHSE",
  "STS-L-QHSE",
]);

const normalizeLabel = (value?: string) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const isSanteSchool = (school?: SchoolOption) => school?.search.includes("sante") || false;
const isEnvironmentSchool = (school?: SchoolOption) => school?.search.includes("environnement") || false;
const isEssaouiraCampus = (campus?: CampusOption) => campus?.search.includes("essaouira") || false;
const isSidiBennourCampus = (campus?: CampusOption) => campus?.search.includes("sidi bennour") || false;

const isAllowedSidiBennourFormation = (formation: FormationOption) => {
  const code = formation.code.toUpperCase();
  const name = normalizeLabel(formation.name);

  return (
    formation.type === "LICENCE" &&
    (
      sidiBennourFormationCodes.has(code) ||
      name.includes("informatique decisionnelle") ||
      (name.includes("genie industriel") && name.includes("logistique")) ||
      name.includes("sciences de gestion") ||
      name.includes("qualite") ||
      name.includes("hygiene") ||
      name.includes("securite")
    )
  );
};


const getAllowedProgramTypes = (diplomaType?: string): ProgramType[] =>
  TYPES_FORMATION_PAR_NIVEAU[diplomaType as keyof typeof TYPES_FORMATION_PAR_NIVEAU] ?? TYPES_FORMATION_PAR_NIVEAU.bac;

const programTypeLabel = (programType?: string, diplomaType?: string) => {
  if (programType === "LICENCE") return "Licence";
  if (programType === "MASTER") return "Master";
  if (programType === "DOCTORAT") return "Doctorat";
  if (diplomaType === "bac") return "Ingénierie - classes préparatoires intégrées";
  return "Ingénierie - 1ère année cycle ingénieur";
};

const expectedFormationTypes = (programType?: string, diplomaType?: string): FormationType[] => {
  if (programType === "LICENCE") return ["LICENCE"];
  if (programType === "MASTER") return ["MASTER"];
  if (programType === "DOCTORAT") return ["DOCTORAT"];
  if (programType === "INGENIERIE" && diplomaType === "bac") return ["PREPA"];
  if (programType === "INGENIERIE") return ["CYCLE_INGENIEUR"];
  return [];
};

export const Step5ProgramChoices: React.FC = () => {
  const { updateFormData, nextStep, prevStep, flushDraftToBackend, formData } = useAdmissionStore();

  const [campuses, setCampuses] = useState<CampusOption[]>([]);
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [allFormations, setAllFormations] = useState<FormationOption[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const { refs } = useReferentielsMinistere();

  useEffect(() => {
    const loadData = async () => {
      try {
        const [campusRes, ecolesRes, filieresRes] = await Promise.all([
          erpApi.get("/campus", { params: { limit: 100 } }),
          erpApi.get("/ecoles", { params: { limit: 100 } }),
          erpApi.get("/filieres", { params: { limit: 100 } }),
        ]);

        setCampuses(campusRes.data.data.map((c: any) => {
          const label = c.ville || c.nom;
          return {
            id: c.id_campus.toString(),
            name: label,
            search: normalizeLabel(`${c.nom || ""} ${c.ville || ""}`),
          };
        }));

        setSchools(ecolesRes.data.data.map((e: any) => ({
          id: e.id_ecole.toString(),
          name: e.nom,
          search: normalizeLabel(e.nom),
          campusIds: (e.campus || []).map((c: any) => String(c.campus_id)),
        })));

        setAllFormations(filieresRes.data.data.map((f: any) => ({
          id: f.id_filiere.toString(),
          name: f.nom,
          code: f.code || "",
          type: f.type,
          schoolId: f.departement?.ecole?.id_ecole?.toString() || "",
          campusAccredites: (f.accreditations || []).map((a: any) => (a.campus_id ? String(a.campus_id) : "")),
        })));
      } catch (err) {
        console.error("Erreur lors de la récupération des options d'admission", err);
      }
    };
    loadData();
  }, []);

  const { register, handleSubmit, control, setValue, watch, setError, formState: { errors } } = useForm<Step5Data>({
    resolver: zodResolver(step5Schema),
    defaultValues: {
      programChoices: formData.programChoices && formData.programChoices.length > 0
        ? formData.programChoices.map((choice: any) => ({ programType: choice.programType || "", ...choice }))
        : [{ programType: "", campusId: "", schoolId: "", formationId: "" }],
      diplomaType: formData.diplomaType || "bac",
      bacType: formData.bacType || "",
      bacTypeOther: formData.bacTypeOther || "",
      bacSerie: formData.bacSerie || "",
      bacAnnee: formData.bacAnnee || "",
      diplomeAcces: formData.diplomeAcces || "",
      mentionDiplome: formData.mentionDiplome || "",
      lieuObtention: formData.lieuObtention || "",
      anneeDiplome: formData.anneeDiplome || "",
      etablissementDiplome: formData.etablissementDiplome || "",
      mentionBac: formData.mentionBac || "",
      provinceBac: formData.provinceBac || "",
      bac2DiplomaType: formData.bac2DiplomaType || "",
      bac2Field: formData.bac2Field || "",
      bac3DiplomaType: formData.bac3DiplomaType || "",
      bac3Field: formData.bac3Field || "",
      noteRegionale: formData.noteRegionale || "",
      noteNationale: formData.noteNationale || "",
      noteBacTotal: formData.noteBacTotal || "",
      notesS1: formData.notesS1 || "",
      notesS2: formData.notesS2 || "",
      notesS3: formData.notesS3 || "",
      notesS4: formData.notesS4 || "",
      notesS5: formData.notesS5 || "",
      notesS6: formData.notesS6 || "",
      releveNotesBacUrl: formData.releveNotesBacUrl || "",
      releveNotesBac2Url: formData.releveNotesBac2Url || "",
      releveNotesBac3Url: formData.releveNotesBac3Url || "",
      diplomeBacUrl: formData.diplomeBacUrl || "",
      diplomeBac2Url: formData.diplomeBac2Url || "",
      diplomeBac3Url: formData.diplomeBac3Url || "",
    } as Step5Data,
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "programChoices",
  });

  useEffect(() => {
    const subscription = watch((value) => {
      const {
        releveNotesBac,
        releveNotesBac2,
        releveNotesBac3,
        diplomeBac,
        diplomeBac2,
        diplomeBac3,
        ...draftData
      } = value as Step5Data & {
        releveNotesBac?: unknown;
        releveNotesBac2?: unknown;
        releveNotesBac3?: unknown;
        diplomeBac?: unknown;
        diplomeBac2?: unknown;
        diplomeBac3?: unknown;
      };

      updateFormData(draftData);
    });

    return () => subscription.unsubscribe();
  }, [watch, updateFormData]);

  const diplomaType = useWatch({ control, name: "diplomaType" });
  const diplomeAccesVal = useWatch({ control, name: "diplomeAcces" });
  const provinceBacVal = useWatch({ control, name: "provinceBac" });
  const lieuObtentionVal = useWatch({ control, name: "lieuObtention" });
  const noteRegionaleVal = useWatch({ control, name: "noteRegionale" });
  const noteNationaleVal = useWatch({ control, name: "noteNationale" });
  const programChoicesWatch = useWatch({ control, name: "programChoices" }) || [];

  useEffect(() => {
    if (diplomaType === "bac") return;
    const liste = refs?.diplomesParNiveau[diplomaType];
    if (liste && diplomeAccesVal && !liste.includes(diplomeAccesVal)) {
      setValue("diplomeAcces", "", { shouldValidate: false });
    }
  }, [diplomaType, diplomeAccesVal, refs, setValue]);

  const niveauDiplome = String(diplomaType).replace("bac", "Bac");
  const allowedProgramTypes = useMemo(() => getAllowedProgramTypes(diplomaType), [diplomaType]);
  const campusById = useMemo(() => new Map(campuses.map((campus) => [campus.id, campus])), [campuses]);
  const schoolById = useMemo(() => new Map(schools.map((school) => [school.id, school])), [schools]);

  const getAllowedProgramTypesForChoice = (index: number): ProgramType[] => {
    const campus = campusById.get(programChoicesWatch[index]?.campusId || "");
    const school = schoolById.get(programChoicesWatch[index]?.schoolId || "");
    if (!campus || !school) return [];
    if (isSidiBennourCampus(campus)) return allowedProgramTypes.includes("LICENCE") ? ["LICENCE"] : [];
    return allowedProgramTypes;
  };

  useEffect(() => {
    const reg = parseFloat(noteRegionaleVal);
    const nat = parseFloat(noteNationaleVal);
    if (!isNaN(reg) && !isNaN(nat)) {
      const total = (nat * 0.75) + (reg * 0.25);
      setValue("noteBacTotal", total.toFixed(2), { shouldValidate: true });
    } else {
      setValue("noteBacTotal", "");
    }
  }, [noteRegionaleVal, noteNationaleVal, setValue]);

  useEffect(() => {
    programChoicesWatch.forEach((choice, index) => {
      if (!choice?.programType) return;
      if (!allowedProgramTypes.includes(choice.programType as ProgramType)) {
        setValue(`programChoices.${index}.programType` as const, "" as ProgramType, { shouldValidate: true });
        setValue(`programChoices.${index}.formationId` as const, "", { shouldValidate: true });
      }
    });
  }, [allowedProgramTypes, programChoicesWatch, setValue]);

  const getFilteredFormations = (index: number) => {
    const choice = programChoicesWatch[index];
    const campus = campusById.get(choice?.campusId || "");
    const selectedSchool = schoolById.get(choice?.schoolId || "");
    if (!campus || !selectedSchool || !choice?.programType) return [];
    const expectedTypes = expectedFormationTypes(choice?.programType, diplomaType);
    // Campus qui a ses propres accréditations : seules les filières accréditées sur ce campus
    // (ou pas encore rattachées au Ministère) sont proposées.
    const campusAccredite = allFormations.some((f) => f.campusAccredites.includes(campus.id));
    return allFormations.filter((formation) => {
      const sameSchool = formation.schoolId === choice.schoolId;

      if (campusAccredite) {
        const accreditee = !formation.campusAccredites.length || formation.campusAccredites.some((c) => c === campus.id || c === "");
        return sameSchool && accreditee && (expectedTypes.length === 0 || expectedTypes.includes(formation.type));
      }

      if (isSidiBennourCampus(campus)) {
        return Boolean(selectedSchool && isSanteSchool(selectedSchool) && sameSchool && isAllowedSidiBennourFormation(formation));
      }

      if (isEssaouiraCampus(campus) && selectedSchool && !isSanteSchool(selectedSchool) && !isEnvironmentSchool(selectedSchool)) {
        return false;
      }

      const matchingType = expectedTypes.length === 0 || expectedTypes.includes(formation.type);
      return sameSchool && matchingType;
    });
  };

  const getFilteredSchools = (index: number) => {
    const campus = campusById.get(programChoicesWatch[index]?.campusId || "");

    if (campus && schools.some((s) => s.campusIds.includes(campus.id))) {
      return schools.filter((school) => school.campusIds.includes(campus.id));
    }

    return schools.filter((school) => {
      if (isSidiBennourCampus(campus)) return isSanteSchool(school);
      if (isEssaouiraCampus(campus)) return isSanteSchool(school) || isEnvironmentSchool(school);
      return true;
    });
  };

  const onSubmit = async (data: Step5Data) => {
    // Valeurs exactes des nomenclatures du Ministère.
    const serie = refs?.seriesBac.find((x) => x.code === data.bacSerie);
    const lieu = valeurOfficielle(refs?.provinces, data.lieuObtention);
    const postBac = data.diplomaType !== "bac";
    const diplome = postBac ? valeurOfficielle(refs?.diplomesParNiveau[data.diplomaType], data.diplomeAcces) : DIPLOME_BAC;
    const provinceBac = postBac ? valeurOfficielle(refs?.provinces, data.provinceBac) : null;
    if (refs) {
      let invalide = false;
      if (!lieu) { setError("lieuObtention", { message: "Choisissez un lieu dans la liste proposée" }); invalide = true; }
      if (!diplome) { setError("diplomeAcces", { message: "Choisissez un diplôme dans la liste proposée" }); invalide = true; }
      if (postBac && !provinceBac) { setError("provinceBac", { message: "Choisissez une province dans la liste proposée" }); invalide = true; }
      if (invalide) return;
    }
    setIsUploading(true);
    try {
      const {
        releveNotesBac,
        releveNotesBac2,
        releveNotesBac3,
        diplomeBac,
        diplomeBac2,
        diplomeBac3,
        ...cleanData
      } = data as Step5Data & {
        releveNotesBac?: unknown;
        releveNotesBac2?: unknown;
        releveNotesBac3?: unknown;
        diplomeBac?: unknown;
        diplomeBac2?: unknown;
        diplomeBac3?: unknown;
      };

      const [releveNotesBacUrl, releveNotesBac2Url, releveNotesBac3Url, diplomeBacUrl, diplomeBac2Url, diplomeBac3Url] = await Promise.all([
        uploadAdmissionFile(releveNotesBac),
        uploadAdmissionFile(releveNotesBac2),
        uploadAdmissionFile(releveNotesBac3),
        uploadAdmissionFile(diplomeBac),
        uploadAdmissionFile(diplomeBac2),
        uploadAdmissionFile(diplomeBac3),
      ]);

      updateFormData({
        ...cleanData,
        bacType: serie?.libelle || cleanData.bacType,
        lieuObtention: lieu || cleanData.lieuObtention,
        diplomeAcces: diplome || cleanData.diplomeAcces,
        provinceBac: provinceBac || cleanData.provinceBac,
        // Type du diplôme Bac+2 / supérieur (Bac+3 à Bac+5) = intitulé officiel choisi.
        bac2DiplomaType: data.diplomaType === "bac+2" ? diplome || cleanData.diplomeAcces : "",
        bac3DiplomaType: NIVEAUX_SUPERIEURS.includes(data.diplomaType) ? diplome || cleanData.diplomeAcces : "",
        ...(releveNotesBacUrl ? { releveNotesBacUrl } : {}),
        ...(releveNotesBac2Url ? { releveNotesBac2Url } : {}),
        ...(releveNotesBac3Url ? { releveNotesBac3Url } : {}),
        ...(diplomeBacUrl ? { diplomeBacUrl } : {}),
        ...(diplomeBac2Url ? { diplomeBac2Url } : {}),
        ...(diplomeBac3Url ? { diplomeBac3Url } : {}),
      });
      nextStep();
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <div className="border-b border-slate-100 pb-4 mb-6">
        <h2 className="text-xl font-black text-slate-800">Page 2 : Choix de Formation & Cursus</h2>
        <p className="text-xs text-slate-500 mt-1">Sélectionnez votre dernier diplôme, saisissez vos notes, puis choisissez jusqu'à {MAX_PROGRAM_CHOICES} vœux.</p>
      </div>

      <div className="p-6 bg-slate-50 rounded-[24px] border border-slate-100 space-y-5">
        <div>
          <label className="block text-xs font-black text-slate-700 uppercase tracking-widest">Informations du Baccalauréat</label>
          <p className="text-[11px] text-slate-500 mt-1">Listes officielles du Ministère : ces informations figurent dans la déclaration des inscrits.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="bacSerie" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Série du baccalauréat <span className="text-red-500">*</span></label>
            <select id="bacSerie" {...register("bacSerie")} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all">
              <option value="">{refs ? "Sélectionner votre série" : "Chargement des séries officielles…"}</option>
              {(formData.bacEtranger ? (["Etranger"] as const) : (["Marocain", "Etranger"] as const)).map((type) => (
                <optgroup key={type} label={type === "Marocain" ? "Baccalauréat marocain" : "Baccalauréat étranger"}>
                  {refs?.seriesBac.filter((x) => x.type === type).map((x) => (
                    <option key={x.code} value={x.code}>{x.libelle}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            {errors.bacSerie && <p className="text-red-500 text-[9px] mt-1">{errors.bacSerie.message}</p>}
          </div>
          <div>
            <label htmlFor="bacAnnee" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Année d'obtention du bac <span className="text-red-500">*</span></label>
            <input id="bacAnnee" type="number" min="1950" max={new Date().getFullYear()} {...register("bacAnnee")} placeholder="Ex : 2025" className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
            {errors.bacAnnee && <p className="text-red-500 text-[9px] mt-1">{errors.bacAnnee.message}</p>}
          </div>
        </div>

        {diplomaType === "bac" ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="mentionDiplome" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mention du bac <span className="text-red-500">*</span></label>
              <select id="mentionDiplome" {...register("mentionDiplome")} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all">
                <option value="">Sélectionner</option>
                {Object.entries(MENTIONS).map(([code, libelle]) => <option key={code} value={code}>{libelle}</option>)}
              </select>
              {errors.mentionDiplome && <p className="text-red-500 text-[9px] mt-1">{errors.mentionDiplome.message}</p>}
            </div>
            <div className="md:col-span-2">
              <label htmlFor="lieuObtention" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Province d'obtention du bac <span className="text-red-500">*</span></label>
              <SearchableSelect
                id="lieuObtention"
                value={lieuObtentionVal || ""}
                onChange={(val) => setValue("lieuObtention", val, { shouldValidate: true, shouldDirty: true })}
                options={refs?.provinces || []}
                placeholder="Province ou préfecture (ex. Rabat)"
              />
              <p className="text-[10px] text-slate-400 font-semibold mt-1">Bac obtenu hors du Maroc : choisissez « {PROVINCE_ETRANGERE} ».</p>
              {errors.lieuObtention && <p className="text-red-500 text-[9px] mt-1">{errors.lieuObtention.message}</p>}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="mentionBac" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mention du bac <span className="text-red-500">*</span></label>
              <select id="mentionBac" {...register("mentionBac")} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all">
                <option value="">Sélectionner</option>
                {Object.entries(MENTIONS).map(([code, libelle]) => <option key={code} value={code}>{libelle}</option>)}
              </select>
              {errors.mentionBac && <p className="text-red-500 text-[9px] mt-1">{errors.mentionBac.message}</p>}
            </div>
            <div className="md:col-span-2">
              <label htmlFor="provinceBac" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Province d'obtention du bac <span className="text-red-500">*</span></label>
              <SearchableSelect
                id="provinceBac"
                value={provinceBacVal || ""}
                onChange={(val) => setValue("provinceBac", val, { shouldValidate: true, shouldDirty: true })}
                options={refs?.provinces || []}
                placeholder="Province ou préfecture (ex. Rabat)"
              />
              <p className="text-[10px] text-slate-400 font-semibold mt-1">Bac obtenu hors du Maroc : choisissez « {PROVINCE_ETRANGERE} ».</p>
              {errors.provinceBac && <p className="text-red-500 text-[9px] mt-1">{errors.provinceBac.message}</p>}
            </div>
          </div>
        )}
      </div>

      <div className="p-6 bg-slate-50 rounded-[24px] border border-slate-100 space-y-5">
        <label className="block text-xs font-black text-slate-700 uppercase tracking-widest">
          Dernier diplôme obtenu
        </label>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Niveau du diplôme</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#00599C]">
                <FileUp size={16} />
              </span>
              <select
                {...register("diplomaType")}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-[#00599C] focus:border-[#00599C] outline-none transition-all"
              >
                {Object.entries(NIVEAUX_LIBELLES).map(([value, libelle]) => <option key={value} value={value}>{libelle}</option>)}
              </select>
            </div>
          </div>

          {diplomaType !== "bac" && (
            <div className="md:col-span-2">
              <label htmlFor="diplomeAcces" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Diplôme obtenu ({niveauDiplome}) <span className="text-red-500">*</span></label>
              <SearchableSelect
                id="diplomeAcces"
                value={diplomeAccesVal || ""}
                onChange={(val) => setValue("diplomeAcces", val, { shouldValidate: true, shouldDirty: true })}
                options={refs?.diplomesParNiveau[diplomaType] || []}
                placeholder="Tapez pour chercher (ex. DEUST, BTS, Licence…)"
              />
              {errors.diplomeAcces && <p className="text-red-500 text-[9px] mt-1">{errors.diplomeAcces.message}</p>}
            </div>
          )}
        </div>

        {diplomaType !== "bac" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="specialiteDiplome" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Filière / spécialité <span className="text-red-500">*</span></label>
                <input id="specialiteDiplome" {...register(diplomaType === "bac+2" ? "bac2Field" : "bac3Field")} placeholder="Ex : Génie informatique, Biologie…" className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
                {(errors.bac2Field || errors.bac3Field) && <p className="text-red-500 text-[9px] mt-1">{(errors.bac2Field || errors.bac3Field)?.message}</p>}
              </div>
              <div>
                <label htmlFor="anneeDiplome" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Année d'obtention <span className="text-red-500">*</span></label>
                <input id="anneeDiplome" type="number" min="1950" max={new Date().getFullYear()} {...register("anneeDiplome")} placeholder="Ex : 2024" className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
                {errors.anneeDiplome && <p className="text-red-500 text-[9px] mt-1">{errors.anneeDiplome.message}</p>}
              </div>
              <div>
                <label htmlFor="etablissementDiplome" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Établissement d'obtention <span className="text-red-500">*</span></label>
                <input id="etablissementDiplome" {...register("etablissementDiplome")} placeholder="Ex : EST Casablanca, FST Mohammedia…" className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
                {errors.etablissementDiplome && <p className="text-red-500 text-[9px] mt-1">{errors.etablissementDiplome.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="mentionDiplome" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mention du dernier diplôme <span className="text-red-500">*</span></label>
                <select id="mentionDiplome" {...register("mentionDiplome")} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all">
                  <option value="">Sélectionner</option>
                  {Object.entries(MENTIONS).map(([code, libelle]) => <option key={code} value={code}>{libelle}</option>)}
                </select>
                {errors.mentionDiplome && <p className="text-red-500 text-[9px] mt-1">{errors.mentionDiplome.message}</p>}
              </div>
              <div className="md:col-span-2">
                <label htmlFor="lieuObtention" className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Lieu d'obtention du dernier diplôme <span className="text-red-500">*</span></label>
                <SearchableSelect
                  id="lieuObtention"
                  value={lieuObtentionVal || ""}
                  onChange={(val) => setValue("lieuObtention", val, { shouldValidate: true, shouldDirty: true })}
                  options={refs?.provinces || []}
                  placeholder="Province ou préfecture (ex. Rabat)"
                />
                <p className="text-[10px] text-slate-400 font-semibold mt-1">Diplôme obtenu hors du Maroc : choisissez « {PROVINCE_ETRANGERE} ».</p>
                {errors.lieuObtention && <p className="text-red-500 text-[9px] mt-1">{errors.lieuObtention.message}</p>}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="p-6 bg-slate-50 rounded-[24px] border border-slate-100 space-y-6">
        <div className="flex items-center gap-3 mb-2">
          <Calculator className="text-[#00599C] w-5 h-5" />
          <h3 className="text-sm font-black text-slate-700 uppercase tracking-widest">Saisie des notes</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Note régionale</label>
            <input type="number" min="0" max="20" step="0.01" {...register("noteRegionale")} placeholder="00.00" className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
            {errors.noteRegionale && <p className="text-red-500 text-[9px] mt-1">{errors.noteRegionale.message}</p>}
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Note nationale</label>
            <input type="number" min="0" max="20" step="0.01" {...register("noteNationale")} placeholder="00.00" className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
            {errors.noteNationale && <p className="text-red-500 text-[9px] mt-1">{errors.noteNationale.message}</p>}
          </div>
          {/* Moyenne du bac calculée et envoyée au dossier, mais non affichée au candidat. */}
          <input type="hidden" {...register("noteBacTotal")} />
        </div>

        {(diplomaType === "bac+2" || diplomaType === "bac+3") && (
          <div className="space-y-4 pt-4 border-t border-slate-200 animate-in fade-in duration-300">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(["notesS1", "notesS2", "notesS3", "notesS4"] as const).map((fieldName, index) => (
                <div key={fieldName}>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Note S{index + 1}</label>
                  <input type="number" min="0" max="20" step="0.01" {...register(fieldName)} placeholder="00.00" className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
                  {errors[fieldName] && <p className="text-red-500 text-[9px] mt-1">{errors[fieldName]?.message}</p>}
                </div>
              ))}
            </div>

            {diplomaType === "bac+3" && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-in fade-in duration-300">
                {(["notesS5", "notesS6"] as const).map((fieldName, index) => (
                  <div key={fieldName}>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Note S{index + 5}</label>
                    <input type="number" min="0" max="20" step="0.01" {...register(fieldName)} placeholder="00.00" className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
                    {errors[fieldName] && <p className="text-red-500 text-[9px] mt-1">{errors[fieldName]?.message}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="p-6 bg-slate-50 rounded-[24px] border border-slate-100 space-y-4">
        <label className="block text-xs font-black text-slate-700 uppercase tracking-widest">
          Documents justificatifs
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">Diplôme du Baccalauréat (PDF, max 5 Mo) <span className="text-red-500">*</span></label>
            <input type="file" accept=".pdf" {...register("diplomeBac")} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#00599C]/10 file:text-[#00599C] hover:file:bg-[#00599C]/20 transition-all cursor-pointer" />
            {formData.diplomeBacUrl && <p className="text-[10px] text-[#009B4D] font-bold mt-1">Document déjà uploadé.</p>}
            {errors.diplomeBac && <p className="text-red-500 text-[9px] mt-1">{errors.diplomeBac.message}</p>}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">Relevé de notes du Bac (PDF, max 5 Mo) <span className="text-red-500">*</span></label>
            <input type="file" accept=".pdf" {...register("releveNotesBac")} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#00599C]/10 file:text-[#00599C] hover:file:bg-[#00599C]/20 transition-all cursor-pointer" />
            {formData.releveNotesBacUrl && <p className="text-[10px] text-[#009B4D] font-bold mt-1">Document déjà uploadé.</p>}
            {errors.releveNotesBac && <p className="text-red-500 text-[9px] mt-1">{errors.releveNotesBac.message}</p>}
          </div>

          {diplomaType === "bac+2" && (
            <div className="animate-in fade-in duration-200">
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">Diplôme / Attestation Bac+2 (PDF, max 5 Mo) <span className="text-red-500">*</span></label>
              <input type="file" accept=".pdf" {...register("diplomeBac2")} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#00599C]/10 file:text-[#00599C] hover:file:bg-[#00599C]/20 transition-all cursor-pointer" />
              {formData.diplomeBac2Url && <p className="text-[10px] text-[#009B4D] font-bold mt-1">Document déjà uploadé.</p>}
              {errors.diplomeBac2 && <p className="text-red-500 text-[9px] mt-1">{errors.diplomeBac2.message}</p>}
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mt-4 mb-2">Notes Bac+2 - un seul PDF (S1 a S4, max 5 Mo) <span className="text-red-500">*</span></label>
              <input type="file" accept=".pdf" {...register("releveNotesBac2")} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#00599C]/10 file:text-[#00599C] hover:file:bg-[#00599C]/20 transition-all cursor-pointer" />
              {formData.releveNotesBac2Url && <p className="text-[10px] text-[#009B4D] font-bold mt-1">Document déjà uploadé.</p>}
              {errors.releveNotesBac2 && <p className="text-red-500 text-[9px] mt-1">{errors.releveNotesBac2.message}</p>}
            </div>
          )}

          {NIVEAUX_SUPERIEURS.includes(diplomaType) && (
            <div className="animate-in fade-in duration-200">
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">Diplôme / Attestation {niveauDiplome} (PDF, max 5 Mo) <span className="text-red-500">*</span></label>
              <input type="file" accept=".pdf" {...register("diplomeBac3")} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#00599C]/10 file:text-[#00599C] hover:file:bg-[#00599C]/20 transition-all cursor-pointer" />
              {formData.diplomeBac3Url && <p className="text-[10px] text-[#009B4D] font-bold mt-1">Document déjà uploadé.</p>}
              {errors.diplomeBac3 && <p className="text-red-500 text-[9px] mt-1">{errors.diplomeBac3.message}</p>}
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mt-4 mb-2">Relevés de notes {niveauDiplome} - un seul PDF ({diplomaType === "bac+3" ? "S1 a S6" : "toutes les années"}, max 5 Mo) <span className="text-red-500">*</span></label>
              <input type="file" accept=".pdf" {...register("releveNotesBac3")} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#00599C]/10 file:text-[#00599C] hover:file:bg-[#00599C]/20 transition-all cursor-pointer" />
              {formData.releveNotesBac3Url && <p className="text-[10px] text-[#009B4D] font-bold mt-1">Document déjà uploadé.</p>}
              {errors.releveNotesBac3 && <p className="text-red-500 text-[9px] mt-1">{errors.releveNotesBac3.message}</p>}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <label className="block text-xs font-black text-slate-700 uppercase tracking-widest">
              Vœux de formation
            </label>
            <div className="mt-1 flex items-center gap-2 text-[11px] font-semibold text-slate-500">
              <Info size={13} />
              <span>Maximum {MAX_PROGRAM_CHOICES} choix. Les formations proposées changent selon le dernier diplôme obtenu.</span>
            </div>
          </div>
          {fields.length < MAX_PROGRAM_CHOICES && (
            <button
              type="button"
              onClick={() => append({ programType: "" as ProgramType, campusId: "", schoolId: "", formationId: "" })}
              className="flex items-center gap-1.5 text-xs font-bold text-[#00599C] hover:text-[#004880] transition-colors py-1.5 px-3 bg-[#00599C]/5 rounded-lg border border-[#00599C]/10"
            >
              <Plus size={14} /> Ajouter un vœu
            </button>
          )}
        </div>

        <div className="space-y-4">
          {fields.map((field, index) => {
            const choice = programChoicesWatch[index];
            const filteredFormations = getFilteredFormations(index);
            const filteredSchools = getFilteredSchools(index);
            const choiceAllowedProgramTypes = getAllowedProgramTypesForChoice(index);

            return (
              <div key={field.id} className="p-6 bg-slate-50 rounded-[24px] border border-slate-150 relative animate-in slide-in-from-top-4 duration-300">
                <div className="absolute top-4 right-4 flex items-center gap-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase bg-slate-200/50 px-2 py-0.5 rounded-md">
                    Vœu {index + 1}
                  </span>
                  {fields.length > 1 && (
                    <button type="button" onClick={() => remove(index)} className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-lg transition-colors">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Campus</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                        <Building2 size={14} />
                      </span>
                      <select
                        {...register(`programChoices.${index}.campusId` as const)}
                        onChange={(event) => {
                          setValue(`programChoices.${index}.campusId` as const, event.target.value, { shouldValidate: true, shouldDirty: true });
                          setValue(`programChoices.${index}.schoolId` as const, "", { shouldValidate: true });
                          setValue(`programChoices.${index}.programType` as const, "" as ProgramType, { shouldValidate: true });
                          setValue(`programChoices.${index}.formationId` as const, "", { shouldValidate: true });
                        }}
                        className="w-full pl-8 pr-3 py-2 bg-white border border-slate-250 rounded-xl text-xs focus:border-[#00599C] outline-none transition-all"
                      >
                        <option value="">Sélectionner</option>
                        {campuses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    {errors.programChoices?.[index]?.campusId && (
                      <p className="text-red-500 text-[9px] mt-1">{errors.programChoices[index]?.campusId?.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">École / Faculté</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                        <GraduationCap size={14} />
                      </span>
                      <select
                        {...register(`programChoices.${index}.schoolId` as const)}
                        disabled={!choice?.campusId}
                        onChange={(event) => {
                          setValue(`programChoices.${index}.schoolId` as const, event.target.value, { shouldValidate: true, shouldDirty: true });
                          setValue(`programChoices.${index}.programType` as const, "" as ProgramType, { shouldValidate: true });
                          setValue(`programChoices.${index}.formationId` as const, "", { shouldValidate: true });
                        }}
                        className="w-full pl-8 pr-3 py-2 bg-white border border-slate-250 rounded-xl text-xs focus:border-[#00599C] outline-none transition-all disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        <option value="">{choice?.campusId ? "Sélectionner" : "Choisissez le campus"}</option>
                        {filteredSchools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    {errors.programChoices?.[index]?.schoolId && (
                      <p className="text-red-500 text-[9px] mt-1">{errors.programChoices[index]?.schoolId?.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Type</label>
                    <select
                      {...register(`programChoices.${index}.programType` as const)}
                      disabled={!choice?.campusId || !choice?.schoolId}
                      onChange={(event) => {
                        setValue(`programChoices.${index}.programType` as const, event.target.value as ProgramType, { shouldValidate: true, shouldDirty: true });
                        setValue(`programChoices.${index}.formationId` as const, "", { shouldValidate: true });
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-250 rounded-xl text-xs focus:border-[#00599C] outline-none transition-all disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      <option value="">{choice?.campusId && choice?.schoolId ? "Sélectionner" : "Choisissez l'école"}</option>
                      {choiceAllowedProgramTypes.map((type) => (
                        <option key={type} value={type}>{programTypeLabel(type, diplomaType)}</option>
                      ))}
                    </select>
                    {errors.programChoices?.[index]?.programType && (
                      <p className="text-red-500 text-[9px] mt-1">{errors.programChoices[index]?.programType?.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Formation</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                        <BookOpen size={14} />
                      </span>
                      <select {...register(`programChoices.${index}.formationId` as const)} disabled={!choice?.campusId || !choice?.schoolId || !choice?.programType} className="w-full pl-8 pr-3 py-2 bg-white border border-slate-250 rounded-xl text-xs focus:border-[#00599C] outline-none transition-all disabled:bg-slate-100 disabled:text-slate-400">
                        <option value="">{choice?.campusId && choice?.schoolId && choice?.programType ? "Sélectionner" : "Choisissez le type"}</option>
                        {filteredFormations.map(f => (
                          <option key={f.id} value={f.id} disabled={choice?.formationId !== f.id && programChoicesWatch.some((c) => c?.formationId === f.id && c?.campusId === choice?.campusId)}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {errors.programChoices?.[index]?.formationId && (
                      <p className="text-red-500 text-[9px] mt-1">{errors.programChoices[index]?.formationId?.message}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-between items-center pt-6">
        <button type="button" onClick={() => { void flushDraftToBackend(); prevStep(); }} className="flex items-center gap-2 px-8 py-3 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors">
          <ArrowLeft size={18} /> Retour
        </button>
        <button type="submit" disabled={isUploading} className="flex items-center gap-2 bg-[#009B4D] text-white font-bold py-3 px-10 rounded-xl shadow-lg shadow-[#009B4D]/20 hover:bg-[#008040] transition-all disabled:opacity-60">
          {isUploading ? "Upload..." : "Valider mon Dossier"} <ArrowRight size={18} />
        </button>
      </div>
    </form>
  );
};
