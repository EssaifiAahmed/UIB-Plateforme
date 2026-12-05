import React, { useEffect, useMemo, useState } from "react";
import { useForm, useWatch, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MAX_PROGRAM_CHOICES, step5Schema, Step5Data } from "../schemas/admissionSchemas";
import { useAdmissionStore } from "../store/useAdmissionStore";
import { erpApi } from "../../../lib/erpApi";
import { ArrowLeft, ArrowRight, GraduationCap, Building2, BookOpen, Calculator, FileUp, Plus, Trash2, Info, ChevronDown, Search } from "lucide-react";
import { uploadAdmissionFile } from "../utils/uploadAdmissionFile";
import {
  DIPLOMES_MINISTERE,
  MENTIONS_DIPLOME_MINISTERE,
  PROVINCES_MINISTERE,
  SERIES_BAC_MINISTERE,
} from "../data/ministereNomenclatures";

type FormationType = "PREPA" | "LICENCE" | "MASTER" | "CYCLE_INGENIEUR";
type ProgramType = "LICENCE" | "MASTER" | "INGENIERIE";

type FormationOption = {
  id: string;
  name: string;
  code: string;
  codeMinistere?: string | null;
  schoolId: string;
  type: FormationType;
  accreditedCampusIds: string[];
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

const normalizeLabel = (value?: string) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const getSchoolDisplayLabel = (school: SchoolOption, campus?: CampusOption) => {
  if (campus?.search.includes("essaouira") && school.search.includes("suptech") && school.search.includes("sante")) {
    return "Ecole Supérieure en Génie Biomédical et des Techniques de Santé – Essaouira";
  }
  return school.name;
};

const BAC_ACADEMIC_YEARS = Array.from({ length: 32 }, (_, idx) => {
  const start = new Date().getFullYear() - idx;
  return `${start}/${start + 1}`;
});

const getAllowedAccessDiplomas = (diplomaType?: string) => {
  if (diplomaType === "bac") {
    return DIPLOMES_MINISTERE.filter((d) => d.accessCategory === "BAC");
  }
  if (diplomaType === "bac+2") {
    return DIPLOMES_MINISTERE.filter((d) => d.accessCategory === "BAC_2");
  }
  if (diplomaType === "bac+3") {
    return DIPLOMES_MINISTERE.filter((d) => d.accessCategory === "BAC_3");
  }
  return DIPLOMES_MINISTERE;
};

const getAllowedProgramTypes = (diplomaType?: string): ProgramType[] => {
  if (diplomaType === "bac+3") return ["MASTER", "INGENIERIE"];
  return ["LICENCE", "INGENIERIE"];
};

const programTypeLabel = (programType?: string, diplomaType?: string) => {
  if (programType === "LICENCE") return "Licence";
  if (programType === "MASTER") return "Master";
  if (diplomaType === "bac") return "Ingénierie - classes préparatoires intégrées";
  return "Ingénierie - 1ère année cycle ingénieur";
};

const expectedFormationTypes = (programType?: string, diplomaType?: string): FormationType[] => {
  if (programType === "LICENCE") return ["LICENCE"];
  if (programType === "MASTER") return ["MASTER"];
  if (programType === "INGENIERIE" && diplomaType === "bac") return ["PREPA"];
  if (programType === "INGENIERIE") return ["CYCLE_INGENIEUR"];
  return [];
};

export const Step5ProgramChoices: React.FC = () => {
  const { updateFormData, nextStep, prevStep, formData } = useAdmissionStore();

  const [campuses, setCampuses] = useState<CampusOption[]>([]);
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [allFormations, setAllFormations] = useState<FormationOption[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [serieMenuOpen, setSerieMenuOpen] = useState(false);
  const [serieSearch, setSerieSearch] = useState("");
  const [provinceMenuOpen, setProvinceMenuOpen] = useState(false);
  const [bacProvinceMenuOpen, setBacProvinceMenuOpen] = useState(false);
  const [provinceSearch, setProvinceSearch] = useState("");

  useEffect(() => {
    const loadData = async () => {
      const [campusRes, ecolesRes, filieresRes] = await Promise.allSettled([
        erpApi.get("/campus", { params: { limit: 100 } }),
        erpApi.get("/ecoles", { params: { limit: 100 } }),
        erpApi.get("/filieres", { params: { limit: 100 } }),
      ]);

      if (campusRes.status === "fulfilled") {
        setCampuses((campusRes.value.data.data || []).map((c: any) => ({
          id: c.id_campus.toString(),
          name: c.ville || c.nom,
          search: normalizeLabel(`${c.nom || ""} ${c.ville || ""}`),
        })));
      }

      if (ecolesRes.status === "fulfilled") {
        setSchools((ecolesRes.value.data.data || []).map((e: any) => ({
          id: e.id_ecole.toString(),
          name: e.nom,
          search: normalizeLabel(e.nom),
          campusIds: Array.isArray(e.campus)
            ? e.campus
                .map((link: any) => (link?.campus?.id_campus ?? link?.campus_id)?.toString())
                .filter(Boolean)
            : [],
        })));
      }

      if (filieresRes.status === "fulfilled") {
        setAllFormations(
          (filieresRes.value.data.data || [])
            .filter((f: any) => !f.est_suspendue)
            .map((f: any) => ({
              id: f.id_filiere.toString(),
              name: f.nom,
              code: f.code || "",
              codeMinistere: f.code_ministere || null,
              type: f.type,
              schoolId: f.departement?.ecole?.id_ecole?.toString() || "",
              accreditedCampusIds: Array.isArray(f.accreditations)
                ? Array.from(
                    new Set(
                      f.accreditations
                        .filter((acc: any) => acc?.est_active !== false && acc?.campus_id)
                        .map((acc: any) => String(acc.campus_id)),
                    ),
                  )
                : [],
            })),
        );
        setCatalogError(null);
      } else {
        console.error("Erreur lors du chargement des filières:", filieresRes.reason);
        setCatalogError("Impossible de charger les filières. Vérifiez que l'API a été redémarrée après 'prisma generate'.");
      }
    };
    loadData();
  }, []);

  const { register, handleSubmit, control, setValue, clearErrors, watch, formState: { errors } } = useForm<Step5Data>({
    resolver: zodResolver(step5Schema),
    reValidateMode: "onChange",
    defaultValues: {
      programChoices: formData.programChoices && formData.programChoices.length > 0
        ? formData.programChoices.map((choice: any) => ({ programType: choice.programType || "", ...choice }))
        : [{ programType: "", campusId: "", schoolId: "", formationId: "" }],
      diplomaType: formData.diplomaType || "bac",
      diplome_acces: formData.diplome_acces || "Baccalauréat",
      bac_serie: formData.bac_serie || "",
      bac_annee: formData.bac_annee || "",
      bac_mention: formData.bac_mention || "",
      bac_province: formData.bac_province || "",
      mention_acces: formData.mention_acces || "",
      lieu_obtention_diplome: formData.lieu_obtention_diplome || "",
      annee_dernier_diplome: formData.annee_dernier_diplome || "",
      ecole_dernier_diplome: formData.ecole_dernier_diplome || "",
      bacType: formData.bacType || "",
      bacTypeOther: formData.bacTypeOther || "",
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
  const selectedDiplomeAcces = useWatch({ control, name: "diplome_acces" });
  const selectedBacSerie = useWatch({ control, name: "bac_serie" });
  const selectedProvince = useWatch({ control, name: "lieu_obtention_diplome" });
  const selectedBacProvince = useWatch({ control, name: "bac_province" });

  const allowedAccessDiplomas = useMemo(() => getAllowedAccessDiplomas(diplomaType), [diplomaType]);

  useEffect(() => {
    const allowedCodes = new Set(allowedAccessDiplomas.map((d) => d.code));
    if (!selectedDiplomeAcces || !allowedCodes.has(selectedDiplomeAcces)) {
      const defaultDiploma = allowedAccessDiplomas[0]?.code || "";
      setValue("diplome_acces", defaultDiploma, { shouldValidate: false });
    }
  }, [allowedAccessDiplomas, selectedDiplomeAcces, setValue]);

  const selectedSerieObj = useMemo(
    () => SERIES_BAC_MINISTERE.find((s) => s.code === selectedBacSerie),
    [selectedBacSerie],
  );

  const filteredSeries = useMemo(() => {
    const q = normalizeLabel(serieSearch);
    if (!q) return SERIES_BAC_MINISTERE;
    return SERIES_BAC_MINISTERE.filter(
      (s) =>
        normalizeLabel(s.labelFr).includes(q) ||
        normalizeLabel(s.code).includes(q) ||
        normalizeLabel(s.type).includes(q),
    );
  }, [serieSearch]);

  const filteredProvinces = useMemo(() => {
    const q = normalizeLabel(provinceSearch);
    if (!q) return PROVINCES_MINISTERE;
    return PROVINCES_MINISTERE.filter((p) => normalizeLabel(p).includes(q));
  }, [provinceSearch]);
  const programChoicesWatch = useWatch({ control, name: "programChoices" }) || [];
  const selectedCampusFormationKeys = programChoicesWatch
    .map((choice) => (choice?.campusId && choice?.formationId ? `${choice.campusId}:${choice.formationId}` : ""))
    .filter(Boolean);

  const allowedProgramTypes = useMemo(() => getAllowedProgramTypes(diplomaType), [diplomaType]);
  const campusById = useMemo(() => new Map(campuses.map((campus) => [campus.id, campus])), [campuses]);

  const getAllowedProgramTypesForChoice = (index: number): ProgramType[] => {
    const choice = programChoicesWatch[index];
    const campusId = choice?.campusId || "";
    const schoolId = choice?.schoolId || "";
    if (!campusId || !schoolId) return [];

    // Ne proposer que les types (Licence / Master / Ingénierie) ayant au moins une filière ouverte dans cette école sur ce campus
    return allowedProgramTypes.filter((progType) => {
      const expectedTypes = expectedFormationTypes(progType, diplomaType);
      return allFormations.some((formation) => {
        const sameSchool = formation.schoolId === schoolId;
        const onCampus =
          formation.accreditedCampusIds.length === 0 ||
          formation.accreditedCampusIds.includes(campusId);
        const matchingType = expectedTypes.length === 0 || expectedTypes.includes(formation.type);
        return sameSchool && onCampus && matchingType;
      });
    });
  };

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
    const campusId = choice?.campusId || "";
    const schoolId = choice?.schoolId || "";
    if (!campusId || !schoolId || !choice?.programType) return [];
    const expectedTypes = expectedFormationTypes(choice?.programType, diplomaType);
    return allFormations.filter((formation) => {
      const sameSchool = formation.schoolId === schoolId;
      const onCampus =
        formation.accreditedCampusIds.length === 0 ||
        formation.accreditedCampusIds.includes(campusId);
      const matchingType = expectedTypes.length === 0 || expectedTypes.includes(formation.type);
      return sameSchool && onCampus && matchingType;
    });
  };

  const getFilteredSchools = (index: number) => {
    const campusId = programChoicesWatch[index]?.campusId || "";
    if (!campusId) return [];
    return schools.filter((school) =>
      school.campusIds.length > 0 ? school.campusIds.includes(campusId) : true,
    );
  };

  const onSubmit = async (data: Step5Data) => {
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <label className="block text-xs font-black text-slate-700 uppercase tracking-widest">
              1. Baccalauréat
            </label>
          </div>
          <div className="w-full sm:w-64">
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Niveau du dernier diplôme <span className="text-red-500">*</span></label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#00599C]">
                <FileUp size={16} />
              </span>
              <select
                {...register("diplomaType")}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-[#00599C] focus:border-[#00599C] outline-none transition-all"
              >
                <option value="bac">Baccalauréat uniquement</option>
                <option value="bac+2">Bac + 2</option>
                <option value="bac+3">Bac + 3</option>
              </select>
            </div>
          </div>
        </div>

        {/* Série du Bac (tous candidats), Province d'obtention, Année Bac, Mention Bac */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Série du Baccalauréat <span className="text-red-500">*</span></label>
            <div className="relative">
              <input type="hidden" {...register("bac_serie")} />
              <button
                type="button"
                onClick={() => setSerieMenuOpen((v) => !v)}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all"
              >
                <span className="truncate text-left">
                  {selectedSerieObj ? `${selectedSerieObj.labelFr} (${selectedSerieObj.type})` : "Sélectionner la série du Bac"}
                </span>
                <ChevronDown size={16} className="text-slate-500 shrink-0" />
              </button>
              {serieMenuOpen && (
                <div className="absolute z-40 mt-2 w-full rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                  <div className="relative p-2 border-b border-slate-100">
                    <Search size={14} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={serieSearch}
                      onChange={(e) => setSerieSearch(e.target.value)}
                      placeholder="Rechercher une série (ex: Sciences Physiques, Etranger...)"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:bg-white focus:border-[#00599C]"
                    />
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {filteredSeries.map((s) => (
                      <button
                        key={s.code}
                        type="button"
                        onClick={() => {
                          setValue("bac_serie", s.code, { shouldValidate: true, shouldDirty: true });
                          setSerieMenuOpen(false);
                          setSerieSearch("");
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left text-xs hover:bg-slate-50"
                      >
                        <span className="truncate font-medium text-slate-700">{s.labelFr}</span>
                        <span className="text-[10px] font-bold text-slate-400 shrink-0">{s.type}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {errors.bac_serie && <p className="text-red-500 text-[9px] mt-1">{errors.bac_serie.message}</p>}
          </div>

          {(() => {
            const bacProvinceField = diplomaType === "bac" ? "lieu_obtention_diplome" : "bac_province";
            const bacProvinceValue = diplomaType === "bac" ? selectedProvince : selectedBacProvince;
            const bacProvinceError = diplomaType === "bac" ? errors.lieu_obtention_diplome : errors.bac_province;
            return (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Province d'obtention du Baccalauréat <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input type="hidden" {...register(bacProvinceField)} />
                  <button
                    type="button"
                    onClick={() => setBacProvinceMenuOpen((v) => !v)}
                    className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all"
                  >
                    <span className="truncate text-left">{bacProvinceValue || "Sélectionner une province"}</span>
                    <ChevronDown size={16} className="text-slate-500 shrink-0" />
                  </button>
                  {bacProvinceMenuOpen && (
                    <div className="absolute z-40 mt-2 w-full rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                      <div className="relative p-2 border-b border-slate-100">
                        <Search size={14} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          value={provinceSearch}
                          onChange={(e) => setProvinceSearch(e.target.value)}
                          placeholder="Rechercher une province (ou Province étrangère)"
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:bg-white focus:border-[#00599C]"
                        />
                      </div>
                      <div className="max-h-64 overflow-y-auto">
                        {filteredProvinces.map((prov) => (
                          <button
                            key={prov}
                            type="button"
                            onClick={() => {
                              setValue(bacProvinceField, prov, { shouldValidate: true, shouldDirty: true });
                              setBacProvinceMenuOpen(false);
                              setProvinceSearch("");
                            }}
                            className="w-full px-3.5 py-2 text-left text-xs hover:bg-slate-50 truncate font-medium text-slate-700"
                          >
                            {prov}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {bacProvinceError && <p className="text-red-500 text-[9px] mt-1">{bacProvinceError.message}</p>}
              </div>
            );
          })()}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Année d'obtention du Baccalauréat <span className="text-red-500">*</span></label>
            <select {...register("bac_annee")} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all">
              <option value="">Sélectionner (AAAA/AAAA+1)</option>
              {BAC_ACADEMIC_YEARS.map((yr) => (
                <option key={yr} value={yr}>{yr}</option>
              ))}
            </select>
            {errors.bac_annee && <p className="text-red-500 text-[9px] mt-1">{errors.bac_annee.message}</p>}
          </div>

          {(() => {
            const bacMentionField = diplomaType === "bac" ? "mention_acces" : "bac_mention";
            const bacMentionError = diplomaType === "bac" ? errors.mention_acces : errors.bac_mention;
            return (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mention du Baccalauréat <span className="text-red-500">*</span></label>
                <select {...register(bacMentionField)} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all">
                  <option value="">Sélectionner</option>
                  {MENTIONS_DIPLOME_MINISTERE.map((m) => (
                    <option key={m.code} value={m.code}>{m.label}</option>
                  ))}
                </select>
                {bacMentionError && <p className="text-red-500 text-[9px] mt-1">{bacMentionError.message}</p>}
              </div>
            );
          })()}
        </div>

        {(diplomaType === "bac+2" || diplomaType === "bac+3") && (
          <div className="pt-5 border-t border-slate-200 space-y-4 animate-in fade-in duration-300">
            <label className="block text-xs font-black text-[#00599C] uppercase tracking-widest">
              2. Dernier diplôme obtenu ({diplomaType.toUpperCase()})
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Diplôme obtenu <span className="text-red-500">*</span></label>
                <select {...register("diplome_acces")} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all">
                  <option value="">Sélectionner</option>
                  {allowedAccessDiplomas.map((d) => (
                    <option key={d.code} value={d.code}>{d.label}</option>
                  ))}
                </select>
                {errors.diplome_acces && <p className="text-red-500 text-[9px] mt-1">{errors.diplome_acces.message}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Année d'obtention du diplôme <span className="text-red-500">*</span></label>
                <select {...register("annee_dernier_diplome")} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all">
                  <option value="">Sélectionner (AAAA/AAAA+1)</option>
                  {BAC_ACADEMIC_YEARS.map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
                {errors.annee_dernier_diplome && <p className="text-red-500 text-[9px] mt-1">{errors.annee_dernier_diplome.message}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">École / Établissement d'obtention <span className="text-red-500">*</span></label>
                <input {...register("ecole_dernier_diplome")} placeholder="Ex: EST Casablanca, FST Mohammedia..." className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
                {errors.ecole_dernier_diplome && <p className="text-red-500 text-[9px] mt-1">{errors.ecole_dernier_diplome.message}</p>}
              </div>

              {diplomaType === "bac+2" ? (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Filière / Spécialité du diplôme <span className="text-red-500">*</span></label>
                  <input {...register("bac2Field")} placeholder="Ex: Génie informatique, Gestion, Biologie..." className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
                  {errors.bac2Field && <p className="text-red-500 text-[9px] mt-1">{errors.bac2Field.message}</p>}
                </div>
              ) : (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Filière / Spécialité du diplôme <span className="text-red-500">*</span></label>
                  <input {...register("bac3Field")} placeholder="Ex: Biologie, Informatique, Gestion..." className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all" />
                  {errors.bac3Field && <p className="text-red-500 text-[9px] mt-1">{errors.bac3Field.message}</p>}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Province d'obtention du diplôme d'accès <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input type="hidden" {...register("lieu_obtention_diplome")} />
                  <button
                    type="button"
                    onClick={() => setProvinceMenuOpen((v) => !v)}
                    className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all"
                  >
                    <span className="truncate text-left">{selectedProvince || "Sélectionner une province"}</span>
                    <ChevronDown size={16} className="text-slate-500 shrink-0" />
                  </button>
                  {provinceMenuOpen && (
                    <div className="absolute z-40 mt-2 w-full rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                      <div className="relative p-2 border-b border-slate-100">
                        <Search size={14} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          value={provinceSearch}
                          onChange={(e) => setProvinceSearch(e.target.value)}
                          placeholder="Rechercher une province (ou Province étrangère)"
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:bg-white focus:border-[#00599C]"
                        />
                      </div>
                      <div className="max-h-64 overflow-y-auto">
                        {filteredProvinces.map((prov) => (
                          <button
                            key={prov}
                            type="button"
                            onClick={() => {
                              setValue("lieu_obtention_diplome", prov, { shouldValidate: true, shouldDirty: true });
                              setProvinceMenuOpen(false);
                              setProvinceSearch("");
                            }}
                            className="w-full px-3.5 py-2 text-left text-xs hover:bg-slate-50 truncate font-medium text-slate-700"
                          >
                            {prov}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {errors.lieu_obtention_diplome && <p className="text-red-500 text-[9px] mt-1">{errors.lieu_obtention_diplome.message}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mention du diplôme d'accès <span className="text-red-500">*</span></label>
                <select {...register("mention_acces")} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#00599C] outline-none transition-all">
                  <option value="">Sélectionner</option>
                  {MENTIONS_DIPLOME_MINISTERE.map((m) => (
                    <option key={m.code} value={m.code}>{m.label}</option>
                  ))}
                </select>
                {errors.mention_acces && <p className="text-red-500 text-[9px] mt-1">{errors.mention_acces.message}</p>}
              </div>
            </div>
          </div>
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

          {diplomaType === "bac+3" && (
            <div className="animate-in fade-in duration-200">
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">Diplôme / Attestation Bac+3 (PDF, max 5 Mo) <span className="text-red-500">*</span></label>
              <input type="file" accept=".pdf" {...register("diplomeBac3")} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-[#00599C]/10 file:text-[#00599C] hover:file:bg-[#00599C]/20 transition-all cursor-pointer" />
              {formData.diplomeBac3Url && <p className="text-[10px] text-[#009B4D] font-bold mt-1">Document déjà uploadé.</p>}
              {errors.diplomeBac3 && <p className="text-red-500 text-[9px] mt-1">{errors.diplomeBac3.message}</p>}
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mt-4 mb-2">Notes Bac+3 - un seul PDF (S1 a S6, max 5 Mo) <span className="text-red-500">*</span></label>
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
            {catalogError && (
              <p className="mt-2 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {catalogError}
              </p>
            )}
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
                          setValue(`programChoices.${index}.schoolId` as const, "", { shouldValidate: false });
                          setValue(`programChoices.${index}.programType` as const, "" as ProgramType, { shouldValidate: false });
                          setValue(`programChoices.${index}.formationId` as const, "", { shouldValidate: false });
                          clearErrors([
                            `programChoices.${index}.schoolId`,
                            `programChoices.${index}.programType`,
                            `programChoices.${index}.formationId`,
                          ]);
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
                          setValue(`programChoices.${index}.programType` as const, "" as ProgramType, { shouldValidate: false });
                          setValue(`programChoices.${index}.formationId` as const, "", { shouldValidate: false });
                          clearErrors([
                            `programChoices.${index}.programType`,
                            `programChoices.${index}.formationId`,
                          ]);
                        }}
                        className="w-full pl-8 pr-3 py-2 bg-white border border-slate-250 rounded-xl text-xs focus:border-[#00599C] outline-none transition-all disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        <option value="">{choice?.campusId ? "Sélectionner" : "Choisissez le campus"}</option>
                        {filteredSchools.map(s => (
                          <option key={s.id} value={s.id}>
                            {getSchoolDisplayLabel(s, campusById.get(choice?.campusId || ""))}
                          </option>
                        ))}
                      </select>
                    </div>
                    {errors.programChoices?.[index]?.schoolId && (
                      <p className="text-red-500 text-[9px] mt-1">{errors.programChoices[index]?.schoolId?.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Type de formation</label>
                    <select
                      {...register(`programChoices.${index}.programType` as const)}
                      disabled={!choice?.campusId || !choice?.schoolId}
                      onChange={(event) => {
                        setValue(`programChoices.${index}.programType` as const, event.target.value as ProgramType, { shouldValidate: true, shouldDirty: true });
                        setValue(`programChoices.${index}.formationId` as const, "", { shouldValidate: false });
                        clearErrors(`programChoices.${index}.formationId` as const);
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
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Filière</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                        <BookOpen size={14} />
                      </span>
                      <select
                        {...register(`programChoices.${index}.formationId` as const)}
                        disabled={!choice?.campusId || !choice?.schoolId || !choice?.programType}
                        onChange={(event) => {
                          setValue(`programChoices.${index}.formationId` as const, event.target.value, { shouldValidate: true, shouldDirty: true });
                          if (event.target.value) {
                            clearErrors(`programChoices.${index}.formationId` as const);
                          }
                        }}
                        className="w-full pl-8 pr-3 py-2 bg-white border border-slate-250 rounded-xl text-xs focus:border-[#00599C] outline-none transition-all disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        <option value="">{choice?.campusId && choice?.schoolId && choice?.programType ? "Sélectionner" : "Choisissez le type de formation"}</option>
                        {filteredFormations.map(f => {
                          const choiceKey = choice?.campusId ? `${choice.campusId}:${f.id}` : "";
                          const isAlreadySelectedOnSameCampus =
                            Boolean(choiceKey) &&
                            selectedCampusFormationKeys.includes(choiceKey) &&
                            choice?.formationId !== f.id;
                          return (
                            <option key={f.id} value={f.id} disabled={isAlreadySelectedOnSameCampus}>
                              {f.name}
                            </option>
                          );
                        })}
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
        <button type="button" onClick={prevStep} className="flex items-center gap-2 px-8 py-3 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors">
          <ArrowLeft size={18} /> Retour
        </button>
        <button type="submit" disabled={isUploading} className="flex items-center gap-2 bg-[#009B4D] text-white font-bold py-3 px-10 rounded-xl shadow-lg shadow-[#009B4D]/20 hover:bg-[#008040] transition-all disabled:opacity-60">
          {isUploading ? "Upload..." : "Valider mon Dossier"} <ArrowRight size={18} />
        </button>
      </div>
    </form>
  );
};
