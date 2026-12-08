import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Save,
  SlidersHorizontal,
  TrendingUp,
  Upload,
} from "lucide-react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import styles from "./TeacherCommon.module.css";
import {
  exportGradebookCsv,
  gradebookFilename,
  importGradebookCsv,
  type CsvStudent,
} from "./gradebookCsv";
import {
  buildTeacherOptions,
  emptySelection,
  filterAffectations,
  filterStudents,
  getCurrentInscription,
  getFiliereType,
  loadTeacherWorkspace,
  semesters,
  studentIdOf,
  studentNameOf,
  toArray,
  type TeacherSelection,
} from "./teacherWorkspace";

const assessmentGroups = [
  {
    key: "controleContinu",
    label: "Controle continu",
    shortLabel: "CC",
    count: 4,
    max: 20,
    optional: false,
  },
  {
    key: "travauxPratiques",
    label: "Travaux pratiques",
    shortLabel: "TP",
    count: 4,
    max: 20,
    optional: false,
  },
  {
    key: "activiteParascolaire",
    label: "Activite parascolaire",
    shortLabel: "AP",
    count: 3,
    max: 20,
    optional: true,
  },
  {
    key: "examenFinal",
    label: "Examen final",
    shortLabel: "Examen",
    count: 1,
    max: 20,
    optional: false,
  },
] as const;

const primaryAssessmentGroups = assessmentGroups.filter(
  (group) => group.key === "examenFinal",
);
const secondaryAssessmentGroups = assessmentGroups.filter(
  (group) => group.key !== "examenFinal",
);

type AssessmentKey = (typeof assessmentGroups)[number]["key"];
type GradeRecord = {
  key: string;
  studentId: number;
  filiereId: string;
  niveauId: string;
  groupeId: string;
  semestre: string;
  moduleId: string;
  elementId: string;
  element: string;
  values?: Record<string, number | "">;
  noteIds?: Record<string, number>;
  rattrapage?: number | "";
  retakeExam?: number | "";
  updatedAt?: string;
} & Partial<Record<AssessmentKey, number | "">>;

type Weights = Record<AssessmentKey, number>;

const defaultWeights: Weights = {
  controleContinu: 20,
  travauxPratiques: 20,
  activiteParascolaire: 10,
  examenFinal: 50,
};

const isEntered = (value: unknown) =>
  value !== "" &&
  value !== null &&
  value !== undefined &&
  Number.isFinite(Number(value));

const clampInput = (value: string, max: number) => {
  if (value === "") return "";
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "";
  return Math.max(0, Math.min(max, numeric));
};

const valueKey = (groupKey: AssessmentKey, index: number) =>
  `${groupKey}_${index + 1}`;

const valueKeyFromControle = (controle: any) => {
  const label = String(controle?.libelle || "").toUpperCase();
  const type = String(controle?.type || "").toUpperCase();
  const numericSuffix = Number(label.match(/(\d+)$/)?.[1] || 1);
  if (type === "EXAMEN_RATTRAPAGE") return "retakeExam_1";
  if (label.startsWith("TP"))
    return valueKey("travauxPratiques", numericSuffix - 1);
  if (label.startsWith("AP"))
    return valueKey("activiteParascolaire", numericSuffix - 1);
  if (label.startsWith("EXAM")) return valueKey("examenFinal", 0);
  if (label.startsWith("CC"))
    return valueKey("controleContinu", numericSuffix - 1);
  if (type === "TP_NOTE")
    return valueKey("travauxPratiques", numericSuffix - 1);
  if (type === "EXAMEN_NORMAL") return valueKey("examenFinal", 0);
  return valueKey("controleContinu", numericSuffix - 1);
};

const gradeValue = (
  grade: GradeRecord,
  groupKey: AssessmentKey,
  index: number,
) => {
  const key = valueKey(groupKey, index);
  return grade.values?.[key] ?? (index === 0 ? grade[groupKey] : "");
};

const gradebookValues = (grade: GradeRecord) => {
  const values = assessmentGroups.reduce(
    (acc, group) => {
      Array.from({ length: group.count }).forEach((_, index) => {
        acc[valueKey(group.key, index)] =
          gradeValue(grade, group.key, index) ?? "";
      });
      return acc;
    },
    {} as Record<string, number | "" | null>,
  );
  const retakeExam = grade.retakeExam ?? grade.rattrapage ?? "";
  if (isEntered(retakeExam)) values.retakeExam_1 = retakeExam;
  return values;
};

const groupAverage = (
  grade: GradeRecord,
  group: (typeof assessmentGroups)[number],
) => {
  const values = Array.from({ length: group.count }, (_, index) =>
    gradeValue(grade, group.key, index),
  );
  const enteredValues = values.filter(isEntered);
  if (!enteredValues.length) return null;
  const numericValues = enteredValues.map((value) => Number(value));
  return (
    numericValues.reduce((sum, value) => sum + value, 0) / numericValues.length
  );
};

const activeAssessmentGroups = (grade: GradeRecord) =>
  assessmentGroups.filter(
    (group) => !group.optional || groupAverage(grade, group) !== null,
  );

const weightedAverage = (grade: GradeRecord, weights: Weights) => {
  const requiredGroups = assessmentGroups.filter((group) => !group.optional);
  if (!requiredGroups.every((group) => groupAverage(grade, group) !== null))
    return null;
  const activeGroups = activeAssessmentGroups(grade);
  const totalWeight = activeGroups.reduce(
    (sum, group) => sum + Math.max(0, Number(weights[group.key]) || 0),
    0,
  );
  if (!totalWeight) return null;

  const weighted = activeGroups.reduce((sum, group) => {
    const average = groupAverage(grade, group) || 0;
    return sum + average * Math.max(0, Number(weights[group.key]) || 0);
  }, 0);

  return weighted / totalWeight;
};

const retakeWeightedAverage = (
  grade: GradeRecord,
  weights: Weights,
  retakeExam: number,
) => {
  const activeGroups = activeAssessmentGroups(grade);
  const tpAverage = groupAverage(grade, assessmentGroups[1]);
  if (tpAverage === null) return null;

  const totalWeight = activeGroups.reduce(
    (sum, group) => sum + Math.max(0, Number(weights[group.key]) || 0),
    0,
  );
  const tpWeight = Math.max(0, Number(weights.travauxPratiques) || 0);
  if (!totalWeight || tpWeight >= totalWeight) return retakeExam;

  const retakeExamWeight = totalWeight - tpWeight;
  return (tpAverage * tpWeight + retakeExam * retakeExamWeight) / totalWeight;
};

const formationThreshold = (filiere?: any) => {
  const type = String(
    filiere?.type_formation ||
      filiere?.formation_type ||
      filiere?.type_filiere ||
      filiere?.cycle ||
      filiere?.type ||
      "",
  ).toUpperCase();

  return type.includes("INGEN") || type.includes("INGENIEUR") ? 12 : 10;
};

type GradeSummary = {
  initialAverage: number | null;
  retakeAverage: number | null;
  officialAverage: number | null;
  needsRetake: boolean;
  decision: string;
};

const gradeSummary = (
  grade: GradeRecord,
  weights: Weights,
  threshold: number,
): GradeSummary => {
  const initialAverage = weightedAverage(grade, weights);
  const needsRetake = initialAverage !== null && initialAverage < threshold;
  const retakeExam = grade.retakeExam ?? grade.rattrapage ?? "";
  const hasRetake = needsRetake && isEntered(retakeExam);
  const retakeAverage = hasRetake
    ? retakeWeightedAverage(grade, weights, Number(retakeExam))
    : null;

  if (initialAverage === null) {
    return {
      initialAverage,
      retakeAverage,
      officialAverage: null,
      needsRetake: false,
      decision: "Non saisie",
    };
  }
  if (initialAverage >= threshold) {
    return {
      initialAverage,
      retakeAverage: null,
      officialAverage: initialAverage,
      needsRetake: false,
      decision: "Valide",
    };
  }
  if (!hasRetake) {
    return {
      initialAverage,
      retakeAverage: null,
      officialAverage: initialAverage,
      needsRetake: true,
      decision: "Rattrapage a saisir",
    };
  }
  if ((retakeAverage || 0) >= threshold) {
    return {
      initialAverage,
      retakeAverage,
      officialAverage: retakeAverage,
      needsRetake: true,
      decision: "Valide apres rattrapage",
    };
  }
  return {
    initialAverage,
    retakeAverage,
    officialAverage: retakeAverage,
    needsRetake: true,
    decision: "Non valide",
  };
};

const TeacherGrades: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [roster, setRoster] = useState<{ key: string; students: any[] } | null>(null);
  const [rosterError, setRosterError] = useState("");
  const [workspace, setWorkspace] = useState<any>({
    professor: null,
    academicYear: null,
    academicYears: [],
    affectations: [],
  });
  const [selectedYearId, setSelectedYearId] = useState("");
  const [selection, setSelection] = useState<TeacherSelection>({
    ...emptySelection,
    semestre: "S1",
  });
  const [grades, setGrades] = useState<Record<string, GradeRecord>>({});
  const [weights, setWeights] = useState<Weights>(defaultWeights);
  const [weightsSource, setWeightsSource] = useState("DEFAULT");
  const [elementDispenses, setElementDispenses] = useState<Record<number, any>>(
    {},
  );
  const [moduleFinalAverages, setModuleFinalAverages] = useState<
    Record<string, number | null>
  >({});
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "pending" | "saving" | "saved" | "error"
  >("idle");
  const [normalLockedStudentIds, setNormalLockedStudentIds] = useState<
    Set<number>
  >(new Set());
  const [retakeLockedStudentIds, setRetakeLockedStudentIds] = useState<
    Set<number>
  >(new Set());
  const [savingAll, setSavingAll] = useState(false);
  const importInput = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [transferMessage, setTransferMessage] = useState<{
    error: boolean;
    text: string;
  } | null>(null);
  const [loadedGradebookKey, setLoadedGradebookKey] = useState("");
  const rosterKey = `${user?.prof_id ?? ""}-${selectedYearId}-${selection.filiereId}-${selection.niveauId}`;

  const handleSaveAll = async () => {
    if (!activeAnneeId || !selection.filiereId || !selection.elementId) return;
    const profId = Number(workspace.professor?.id_prof);
    if (!profId) return;

    try {
      const recordsToSave = filteredStudents
        .filter((student) => !isStudentDispensed(studentIdOf(student)))
        .map((student) => {
          const studentId = studentIdOf(student);
          const grade = grades[`${baseKey}-${studentId}`];
          const values = Object.fromEntries(
            Object.entries(grade ? gradebookValues(grade) : {}).filter(
              ([key, value]) => {
                if (!isEntered(value)) return false;
                return key === "retakeExam_1"
                  ? !retakeLockedStudentIds.has(studentId)
                  : !normalLockedStudentIds.has(studentId);
              },
            ),
          );
          return {
            etudiant_id: Number(studentId),
            values,
          };
        })
        .filter((record) => Object.keys(record.values).length > 0);

      if (!recordsToSave.length) {
        window.alert(
          "Aucune nouvelle note à enregistrer. Les notes verrouillées restent consultables.",
        );
        return;
      }

      setSavingAll(true);
      setSaveStatus("saving");
      await api.saveGradebook({
        annee_id: Number(activeAnneeId),
        filiere_id: Number(selection.filiereId),
        niveau_id: selection.niveauId
          ? Number(selection.niveauId)
          : selectedAffectation?.niveau_id ||
            selectedAffectation?.niveau?.id_niveau,
        ...(selectedAffectation?.section_id
          ? { section_id: Number(selectedAffectation.section_id) }
          : {}),
        ...(selectedAffectation?.groupe_id
          ? { groupe_id: Number(selectedAffectation.groupe_id) }
          : {}),
        element_id: Number(selection.elementId),
        affectation_id: selectedAffectation?.id_affectation,
        prof_id: profId,
        semestre: selection.semestre,
        records: recordsToSave,
      });

      const refreshedGradebook = await api.getGradebook({
        anneeId: Number(activeAnneeId),
        filiereId: Number(selection.filiereId),
        ...(selection.niveauId ? { niveauId: Number(selection.niveauId) } : {}),
        elementId: Number(selection.elementId),
        semestre: selection.semestre,
        profId: profId,
      });

      setModuleFinalAverages(refreshedGradebook?.moduleFinalAverages || {});
      setNormalLockedStudentIds(
        new Set((refreshedGradebook?.normalLockedStudentIds || []).map(Number)),
      );
      setRetakeLockedStudentIds(
        new Set((refreshedGradebook?.retakeLockedStudentIds || []).map(Number)),
      );
      setSaveStatus("saved");
      alert("Notes enregistrées avec succès !");
    } catch (error) {
      console.error("Failed to save gradebook:", error);
      setSaveStatus("error");
      alert("Échec de l'enregistrement des notes.");
    } finally {
      setSavingAll(false);
    }
  };

  const hydrateWorkspace = async (yearId?: string) => {
    const ws = await loadTeacherWorkspace(
      user?.prof_id,
      yearId ? Number(yearId) : undefined,
    );
    const options = buildTeacherOptions(ws.affectations);
    const initialFormationType = options.formationTypes[0]?.type || "";
    const initialFiliereId = options.filieres[0]?.id_filiere
      ? String(options.filieres[0].id_filiere)
      : "";
    const initialNiveauOptions = buildTeacherOptions(
      filterAffectations(ws.affectations, {
        formationType: initialFormationType,
        filiereId: initialFiliereId,
      }),
    ).niveaux;
    const initialNiveauId = initialNiveauOptions[0]?.id_niveau
      ? String(initialNiveauOptions[0].id_niveau)
      : "";
    const initialSemestre = options.semestres[0] || "S1";
    const initialScopedAffectations = filterAffectations(ws.affectations, {
      formationType: initialFormationType,
      filiereId: initialFiliereId,
      niveauId: initialNiveauId,
      semestre: initialSemestre,
    });
    const initialScopedOptions = buildTeacherOptions(initialScopedAffectations);
    const initialSelection = {
      ...emptySelection,
      formationType: initialFormationType,
      filiereId: initialFiliereId,
      niveauId: initialNiveauId,
      groupeId: "",
      moduleId: initialScopedOptions.modules[0]?.id_module
        ? String(initialScopedOptions.modules[0].id_module)
        : "",
      elementId: initialScopedOptions.elements[0]?.id_element
        ? String(initialScopedOptions.elements[0].id_element)
        : "",
      semestre: initialSemestre,
    };

    setWorkspace(ws);
    setSelectedYearId(
      ws.academicYear?.id_annee ? String(ws.academicYear.id_annee) : "",
    );
    setSelection(initialSelection);
    setElementDispenses({});
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        await hydrateWorkspace();
        setGrades({});
      } catch (error) {
        console.error("Failed to load teacher grades:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user?.prof_id]);

  useEffect(() => {
    if (loading || !selectedYearId || !selection.filiereId) return;
    let cancelled = false;
    setRoster(null);
    setRosterError("");

    const refreshStudents = async () => {
      try {
        const filters = {
          limit: 500,
          anneeId: Number(selectedYearId),
          filiereId: Number(selection.filiereId),
          ...(selection.niveauId
            ? { niveauId: Number(selection.niveauId) }
            : {}),
        };
        const firstPage = await api.getEtudiants(filters);
        const students = [...toArray(firstPage)];
        const totalPages = firstPage.meta?.totalPages ?? 1;
        for (let page = 2; page <= totalPages && !cancelled; page++) {
          students.push(...toArray(await api.getEtudiants({ ...filters, page })));
        }
        if (!cancelled) setRoster({ key: rosterKey, students });
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load gradebook roster:", error);
        setRosterError(rosterKey);
      }
    };
    refreshStudents();
    return () => { cancelled = true; };
  }, [rosterKey, selectedYearId, selection.filiereId, selection.niveauId, loading]);

  const allOptions = useMemo(
    () => buildTeacherOptions(workspace.affectations),
    [workspace.affectations],
  );
  const filiereOptions = useMemo(
    () =>
      allOptions.filieres.filter(
        (filiere: any) =>
          !selection.formationType ||
          getFiliereType(filiere) === selection.formationType,
      ),
    [allOptions.filieres, selection.formationType],
  );
  const niveauOptions = useMemo(
    () =>
      buildTeacherOptions(
        filterAffectations(workspace.affectations, {
          formationType: selection.formationType,
          filiereId: selection.filiereId,
        }),
      ).niveaux,
    [workspace.affectations, selection.formationType, selection.filiereId],
  );
  const scopedForModules = useMemo(
    () =>
      filterAffectations(workspace.affectations, {
        formationType: selection.formationType,
        filiereId: selection.filiereId,
        niveauId: selection.niveauId,
        semestre: selection.semestre,
      }),
    [
      workspace.affectations,
      selection.formationType,
      selection.filiereId,
      selection.niveauId,
      selection.semestre,
    ],
  );
  const moduleOptions = useMemo(
    () => buildTeacherOptions(scopedForModules).modules,
    [scopedForModules],
  );
  const scopedForElements = useMemo(
    () =>
      filterAffectations(workspace.affectations, {
        filiereId: selection.filiereId,
        niveauId: selection.niveauId,
        semestre: selection.semestre,
        moduleId: selection.moduleId,
      }),
    [
      workspace.affectations,
      selection.filiereId,
      selection.niveauId,
      selection.semestre,
      selection.moduleId,
    ],
  );
  const elementOptions = useMemo(
    () => buildTeacherOptions(scopedForElements).elements,
    [scopedForElements],
  );

  useEffect(() => {
    if (loading) return;
    const currentFormationExists = allOptions.formationTypes.some(
      (item: any) => item.type === selection.formationType,
    );
    const nextFormationType = currentFormationExists
      ? selection.formationType
      : allOptions.formationTypes[0]?.type || "";
    const currentFiliereExists = filiereOptions.some(
      (item: any) => String(item.id_filiere) === selection.filiereId,
    );
    const nextFiliereId = currentFiliereExists
      ? selection.filiereId
      : filiereOptions[0]?.id_filiere
        ? String(filiereOptions[0].id_filiere)
        : "";
    const currentNiveauExists = niveauOptions.some(
      (item: any) => String(item.id_niveau) === selection.niveauId,
    );
    const nextNiveauId = currentNiveauExists
      ? selection.niveauId
      : niveauOptions[0]?.id_niveau
        ? String(niveauOptions[0].id_niveau)
        : "";
    const currentModuleExists = moduleOptions.some(
      (item: any) => String(item.id_module) === selection.moduleId,
    );
    const nextModuleId = currentModuleExists
      ? selection.moduleId
      : moduleOptions[0]?.id_module
        ? String(moduleOptions[0].id_module)
        : "";
    const currentElementExists = elementOptions.some(
      (item: any) => String(item.id_element) === selection.elementId,
    );
    const nextElementId = currentElementExists
      ? selection.elementId
      : elementOptions[0]?.id_element
        ? String(elementOptions[0].id_element)
        : "";

    if (
      nextFormationType !== selection.formationType ||
      nextFiliereId !== selection.filiereId ||
      nextNiveauId !== selection.niveauId ||
      nextModuleId !== selection.moduleId ||
      nextElementId !== selection.elementId
    ) {
      setSelection((prev) => ({
        ...prev,
        formationType: nextFormationType,
        filiereId: nextFiliereId,
        niveauId: nextNiveauId,
        moduleId: nextModuleId,
        elementId: nextElementId,
      }));
    }
  }, [
    loading,
    allOptions.formationTypes,
    filiereOptions,
    niveauOptions,
    moduleOptions,
    elementOptions,
    selection.formationType,
    selection.filiereId,
    selection.niveauId,
    selection.moduleId,
    selection.elementId,
  ]);

  const filteredStudents = useMemo(
    () => roster?.key === rosterKey ? filterStudents(roster.students, selection) : [],
    [roster, rosterKey, selection],
  );
  const selectedFiliere = allOptions.filieres.find(
    (filiere: any) => String(filiere.id_filiere) === selection.filiereId,
  );
  const selectedElement = elementOptions.find(
    (element: any) => String(element.id_element) === selection.elementId,
  );
  const selectedAffectation = scopedForElements.find(
    (affectation: any) =>
      String(affectation.element_id || affectation.element?.id_element) ===
      selection.elementId,
  );
  const academicYears = workspace.academicYears || [];
  const activeAnneeId = selectedYearId || workspace.academicYear?.id_annee;
  const threshold = formationThreshold(selectedFiliere);
  const baseKey = `${activeAnneeId || "annee"}-${selection.filiereId}-${selection.niveauId || "niveau"}-${selection.semestre}-${selection.elementId}`;
  const totalWeight = assessmentGroups.reduce(
    (sum, group) => sum + (Number(weights[group.key]) || 0),
    0,
  );
  const isStudentDispensed = (studentId: number) =>
    Boolean(elementDispenses[Number(studentId)]?.active);

  useEffect(() => {
    let cancelled = false;
    setLoadedGradebookKey("");
    setTransferMessage(null);
    const loadBackendGradebook = async () => {
      if (!activeAnneeId || !selection.filiereId || !selection.elementId) {
        setElementDispenses({});
        setModuleFinalAverages({});
        return;
      }
      setModuleFinalAverages({});
      try {
        const [weightsRes, gradebook, dispensesRes] = await Promise.all([
          api.getGradeWeights({
            anneeId: Number(activeAnneeId),
            filiereId: Number(selection.filiereId),
            elementId: Number(selection.elementId),
            ...(workspace.professor?.id_prof
              ? { profId: Number(workspace.professor.id_prof) }
              : {}),
          }),
          api.getGradebook({
            anneeId: Number(activeAnneeId),
            filiereId: Number(selection.filiereId),
            ...(selection.niveauId
              ? { niveauId: Number(selection.niveauId) }
              : {}),
            elementId: Number(selection.elementId),
            semestre: selection.semestre,
            ...(workspace.professor?.id_prof
              ? { profId: Number(workspace.professor.id_prof) }
              : {}),
          }),
          api.getElementDispenses({
            anneeId: Number(activeAnneeId),
            filiereId: Number(selection.filiereId),
            ...(selection.niveauId
              ? { niveauId: Number(selection.niveauId) }
              : {}),
            elementId: Number(selection.elementId),
          }),
        ]);

        if (cancelled) return;
        setLoadedGradebookKey(baseKey);
        setWeights({ ...defaultWeights, ...weightsRes?.weights });
        setWeightsSource(weightsRes?.source || "DEFAULT");
        setElementDispenses(
          Object.fromEntries(
            toArray(dispensesRes)
              .filter(
                (dispense: any) =>
                  Number(dispense.element_id) === Number(selection.elementId),
              )
              .map((dispense: any) => [Number(dispense.etudiant_id), dispense]),
          ),
        );
        setModuleFinalAverages(gradebook?.moduleFinalAverages || {});
        setNormalLockedStudentIds(
          new Set((gradebook?.normalLockedStudentIds || []).map(Number)),
        );
        setRetakeLockedStudentIds(
          new Set((gradebook?.retakeLockedStudentIds || []).map(Number)),
        );
        if (!gradebook?.notes?.length) return;

        setGrades((prev) => {
          const next = { ...prev };
          for (const note of gradebook.notes) {
            const key = `${baseKey}-${note.etudiant_id}`;
            const fieldKey = valueKeyFromControle(note.controle);
            const isRetakeNote = fieldKey === "retakeExam_1";
            const value =
              note.valeur === null || note.valeur === undefined
                ? ""
                : Number(note.valeur);
            next[key] = {
              ...(next[key] || {}),
              key,
              studentId: note.etudiant_id,
              filiereId: selection.filiereId,
              niveauId: selection.niveauId,
              groupeId: "",
              semestre: selection.semestre,
              moduleId: selection.moduleId,
              elementId: selection.elementId,
              element: selectedElement?.nom || "-",
              ...(isRetakeNote
                ? { retakeExam: value }
                : {
                    values: {
                      ...(next[key]?.values || {}),
                      [fieldKey]: value,
                    },
                  }),
              noteIds: {
                ...(next[key]?.noteIds || {}),
                [fieldKey]: note.id_note,
              },
              updatedAt: note.date_saisie || new Date().toISOString(),
            };
          }
          return next;
        });
      } catch (error) {
        console.error("Failed to load backend gradebook:", error);
        if (!cancelled)
          setTransferMessage({
            error: true,
            text: "Impossible de charger le carnet. Rechargez la page avant d’importer des notes.",
          });
      }
    };

    loadBackendGradebook();
    return () => {
      cancelled = true;
    };
  }, [
    activeAnneeId,
    selection.filiereId,
    selection.niveauId,
    selection.moduleId,
    selection.elementId,
    selection.semestre,
    workspace.professor?.id_prof,
    baseKey,
    selectedElement?.nom,
  ]);

  const updateGrade = (
    studentId: number,
    field: AssessmentKey | "retakeExam",
    value: string,
    index = 0,
  ) => {
    if (isStudentDispensed(studentId)) return;
    if (
      field === "retakeExam"
        ? retakeLockedStudentIds.has(studentId)
        : normalLockedStudentIds.has(studentId)
    )
      return;
    const group = assessmentGroups.find((item) => item.key === field);
    const max = field === "retakeExam" ? 20 : group?.max || 20;
    const key = `${baseKey}-${studentId}`;
    const currentGrade = grades[key] || {};
    const nextGrade = {
      ...currentGrade,
      key,
      studentId,
      filiereId: selection.filiereId,
      niveauId: selection.niveauId,
      groupeId: "",
      semestre: selection.semestre,
      moduleId: selection.moduleId,
      elementId: selection.elementId,
      element: selectedElement?.nom || "-",
      ...(field === "retakeExam"
        ? { [field]: clampInput(value, max) }
        : {
            values: {
              ...(currentGrade.values || {}),
              [valueKey(field, index)]: clampInput(value, max),
            },
          }),
      updatedAt: new Date().toISOString(),
    } as GradeRecord;

    const nextGrades = { ...grades, [key]: nextGrade };
    setGrades(nextGrades);
    setSaveStatus("pending");
  };

  const rows = filteredStudents.map((student) => {
    const id = studentIdOf(student);
    const grade = (grades[`${baseKey}-${id}`] || {}) as GradeRecord;
    const dispensed = isStudentDispensed(id);
    const summary = dispensed
      ? {
          initialAverage: null,
          retakeAverage: null,
          officialAverage: null,
          needsRetake: false,
          decision: "Dispense",
        }
      : gradeSummary(grade as GradeRecord, weights, threshold);
    const moduleFinalAverage = moduleFinalAverages[String(id)] ?? null;
    return { student, grade, dispensed, moduleFinalAverage, ...summary };
  });

  const gradedRows = rows.filter(
    (row) => !row.dispensed && row.officialAverage !== null,
  );
  const retakeRows = rows.filter(
    (row) =>
      row.needsRetake && normalLockedStudentIds.has(studentIdOf(row.student)),
  );
  const classAverage =
    gradedRows.reduce((sum, row) => sum + Number(row.officialAverage), 0) /
    Math.max(1, gradedRows.length);

  const csvStudents: CsvStudent[] = rows.map((row) => {
    const id = Number(studentIdOf(row.student));
    return {
      id,
      codeApogee: String(row.student.code_apogee ?? ""),
      name: studentNameOf(row.student),
      values: row.dispensed ? {} : gradebookValues(row.grade),
      dispensed: row.dispensed,
      normalLocked: normalLockedStudentIds.has(id),
      retakeLocked: retakeLockedStudentIds.has(id),
      canRetake: row.needsRetake && normalLockedStudentIds.has(id),
    };
  });
  const editingDisabled =
    savingAll ||
    importing ||
    loadedGradebookKey !== baseKey;
  const transferDisabled = editingDisabled || !filteredStudents.length;
  const csvContext = {
    key: baseKey,
    filiere: selectedFiliere?.nom || "",
    semestre: selection.semestre,
    module:
      moduleOptions.find(
        (module: any) => String(module.id_module) === selection.moduleId,
      )?.nom || "",
    element: selectedElement?.nom || "",
  };

  const handleExportTemplate = () => {
    let csv: string;
    try {
      csv = exportGradebookCsv(csvContext, csvStudents);
    } catch (error) {
      setTransferMessage({
        error: true,
        text:
          error instanceof Error
            ? error.message
            : "Impossible d’exporter le modèle.",
      });
      return;
    }
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = gradebookFilename(csvContext);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const currentScope = useRef(baseKey);
  currentScope.current = baseKey;

  const handleImportNotes = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || transferDisabled) return;
    const scope = baseKey;
    setImporting(true);
    setTransferMessage(null);
    try {
      if (!file.name.toLowerCase().endsWith(".csv"))
        throw new Error("Sélectionnez un fichier CSV issu du modèle exporté.");
      if (file.size > 5 * 1024 * 1024)
        throw new Error("Le fichier ne doit pas dépasser 5 Mo.");
      const text = await file.text();
      if (currentScope.current !== scope)
        throw new Error(
          "La sélection a changé. Importez le fichier dans le carnet correspondant.",
        );
      const result = importGradebookCsv(text, csvContext, csvStudents);
      setGrades((previous) => {
        const next = { ...previous };
        for (const record of result.records) {
          const key = `${scope}-${record.studentId}`;
          const { retakeExam_1: retakeExam, ...normalValues } = record.values;
          next[key] = {
            ...next[key],
            key,
            studentId: record.studentId,
            filiereId: selection.filiereId,
            niveauId: selection.niveauId,
            groupeId: "",
            semestre: selection.semestre,
            moduleId: selection.moduleId,
            elementId: selection.elementId,
            element: selectedElement?.nom || "-",
            values: { ...next[key]?.values, ...normalValues },
            ...(retakeExam !== undefined ? { retakeExam } : {}),
            updatedAt: new Date().toISOString(),
          };
        }
        return next;
      });
      setSaveStatus("pending");
      setTransferMessage({
        error: false,
        text: `${result.count} note(s) importée(s) pour ${result.records.length} étudiant(s). Vérifiez le tableau puis cliquez sur « Enregistrer les notes » pour les conserver.`,
      });
    } catch (error) {
      setTransferMessage({
        error: true,
        text:
          error instanceof Error
            ? error.message
            : "Impossible de lire le fichier.",
      });
    } finally {
      setImporting(false);
    }
  };

  const handleAcademicYearChange = async (value: string) => {
    if (!value || value === selectedYearId) return;
    try {
      setLoading(true);
      await hydrateWorkspace(value);
    } catch (error) {
      console.error("Failed to switch teacher grade year:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading)
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement du carnet de notes...</p>
      </div>
    );

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Notes</h1>
          <p className={styles.subtitle}>
            Saisissez les notes puis enregistrez-les. La saisie normale se
            verrouille après CC, TP et examen final.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            onClick={handleExportTemplate}
            disabled={transferDisabled}
            className={styles.primaryBtn}
          >
            <Download size={16} /> Exporter le modèle
          </button>
          <button
            type="button"
            onClick={() => importInput.current?.click()}
            disabled={transferDisabled}
            className={styles.primaryBtn}
          >
            {importing ? (
              <Loader2 size={16} className={styles.spinnerSmall} />
            ) : (
              <Upload size={16} />
            )}{" "}
            Importer les notes
          </button>
          <input
            ref={importInput}
            type="file"
            accept=".csv,text/csv"
            hidden
            aria-label="Importer un fichier de notes CSV"
            onChange={handleImportNotes}
          />
          <span
            className={`${styles.autoSaveStatus} ${saveStatus === "error" ? styles.autoSaveError : saveStatus === "saved" ? styles.autoSaveSuccess : ""}`}
          >
            {saveStatus === "saving" && (
              <Loader2 size={15} className={styles.spinnerSmall} />
            )}
            {saveStatus === "saved" && <CheckCircle2 size={15} />}
            {saveStatus === "error" && <AlertCircle size={15} />}
            {saveStatus === "idle" && "Saisie non enregistrée"}
            {saveStatus === "pending" && "Modifications à enregistrer"}
            {saveStatus === "saving" && "Enregistrement..."}
            {saveStatus === "saved" && "Notes enregistrées"}
            {saveStatus === "error" && "Échec de l’enregistrement"}
          </span>
          <button
            onClick={handleSaveAll}
            disabled={transferDisabled}
            className={styles.primaryBtn}
          >
            {savingAll ? (
              <Loader2 size={16} className={styles.spinnerSmall} />
            ) : (
              <Save size={16} />
            )}
            {savingAll ? "Enregistrement..." : "Enregistrer les notes"}
          </button>
        </div>
      </header>

      <section className={styles.panel}>
        {rosterError === rosterKey && (
          <p role="alert" className={styles.autoSaveError}>
            Impossible de charger la liste des étudiants. Rechargez la page pour réessayer.
          </p>
        )}
        <p className={styles.subtitle}>
          Exportez le modèle CSV « {csvContext.filiere} - {csvContext.semestre}{" "}
          » avec les codes Apogée, les noms complets et les colonnes de notes.
          Remplissez les notes sur 20 dans Excel ou
          LibreOffice, puis importez-le. Conservez les colonnes et les codes
          Apogée. Les cellules vides préservent les notes existantes ; les notes
          verrouillées ne peuvent pas être modifiées.
        </p>
        {transferMessage && (
          <p
            role={transferMessage.error ? "alert" : "status"}
            className={
              transferMessage.error
                ? styles.autoSaveError
                : styles.autoSaveSuccess
            }
          >
            {transferMessage.text}
          </p>
        )}
      </section>

      <section className={styles.panel}>
        <div className={styles.formGrid}>
          <Field label="Annee universitaire">
            <select
              value={selectedYearId}
              disabled={savingAll || importing}
              onChange={(e) => handleAcademicYearChange(e.target.value)}
              className={styles.select}
            >
              {!academicYears.length && <option value="">Aucune annee</option>}
              {academicYears.map((year: any) => (
                <option key={year.id_annee} value={year.id_annee}>
                  {year.libelle}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Filiere">
            <select
              value={selection.filiereId}
              disabled={savingAll || importing}
              onChange={(e) =>
                setSelection({
                  ...selection,
                  filiereId: e.target.value,
                  niveauId: "",
                  moduleId: "",
                  elementId: "",
                })
              }
              className={styles.select}
            >
              {!filiereOptions.length && (
                <option value="">Aucune filiere affectee</option>
              )}
              {filiereOptions.map((item: any) => (
                <option key={item.id_filiere} value={item.id_filiere}>
                  {item.nom}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Type de formation">
            <select
              value={selection.formationType}
              disabled={savingAll || importing}
              onChange={(e) =>
                setSelection({
                  ...selection,
                  formationType: e.target.value,
                  filiereId: "",
                  niveauId: "",
                  moduleId: "",
                  elementId: "",
                })
              }
              className={styles.select}
            >
              {!allOptions.formationTypes.length && (
                <option value="">Aucun type</option>
              )}
              {allOptions.formationTypes.map((item: any) => (
                <option key={item.type} value={item.type}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Niveau">
            <select
              value={selection.niveauId}
              disabled={savingAll || importing}
              onChange={(e) =>
                setSelection({
                  ...selection,
                  niveauId: e.target.value,
                  moduleId: "",
                  elementId: "",
                })
              }
              className={styles.select}
            >
              {!niveauOptions.length && (
                <option value="">Aucun niveau affecte</option>
              )}
              {niveauOptions.map((item: any) => (
                <option key={item.id_niveau} value={item.id_niveau}>
                  {item.nom}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Semestre">
            <select
              value={selection.semestre}
              disabled={savingAll || importing}
              onChange={(e) =>
                setSelection({
                  ...selection,
                  semestre: e.target.value,
                  moduleId: "",
                  elementId: "",
                })
              }
              className={styles.select}
            >
              {semesters.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Module">
            <select
              value={selection.moduleId}
              disabled={savingAll || importing}
              onChange={(e) =>
                setSelection({
                  ...selection,
                  moduleId: e.target.value,
                  elementId: "",
                })
              }
              className={styles.select}
            >
              {!moduleOptions.length && <option value="">Aucun module</option>}
              {moduleOptions.map((item: any) => (
                <option key={item.id_module} value={item.id_module}>
                  {item.nom}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Element">
            <select
              value={selection.elementId}
              disabled={savingAll || importing}
              onChange={(e) =>
                setSelection({ ...selection, elementId: e.target.value })
              }
              className={styles.select}
            >
              {!elementOptions.length && (
                <option value="">Aucun element</option>
              )}
              {elementOptions.map((item: any) => (
                <option key={item.id_element} value={item.id_element}>
                  {item.nom}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.cardHeader}>
          <h2>
            <SlidersHorizontal size={18} /> Ponderation des notes
          </h2>
          <div className={styles.inlineActions}>
            <span className={`${styles.badge} ${styles.badgeInfo}`}>
              {weightsSource === "DIRECTEUR_PEDAGOGIQUE"
                ? "Definie par le DP"
                : "Ponderation par defaut"}
            </span>
            <span
              className={`${styles.badge} ${totalWeight === 100 ? styles.badgeSuccess : styles.badgeWarning}`}
            >
              Total {totalWeight}%
            </span>
          </div>
        </div>
        <div className={styles.weightsGrid}>
          {assessmentGroups.map((group) => (
            <Field
              key={group.key}
              label={`${group.label} (${group.count} note${group.count > 1 ? "s" : ""})${group.optional ? " - optionnel" : ""}`}
            >
              <div className={styles.weightBox}>
                <input
                  className={styles.input}
                  type="number"
                  min="0"
                  max="100"
                  value={weights[group.key]}
                  disabled
                  readOnly
                />
                <span>%</span>
              </div>
            </Field>
          ))}
        </div>
      </section>

      <div className={styles.statGrid}>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{filteredStudents.length}</span>
          <span className={styles.statLabel}>Etudiants</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{threshold}/20</span>
          <span className={styles.statLabel}>Seuil de validation</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{retakeRows.length}</span>
          <span className={styles.statLabel}>Rattrapages requis</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>
            {gradedRows.length ? classAverage.toFixed(2) : "-"}
          </span>
          <span className={styles.statLabel}>Moyenne officielle</span>
        </div>
      </div>

      <section className={styles.tableCard}>
        <div className={styles.cardHeader}>
          <h2>Saisie normale des notes</h2>
          <div className={styles.inlineActions}>
            <TrendingUp size={20} />
          </div>
        </div>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Etudiant</th>
              <th>Niveau</th>
              {primaryAssessmentGroups.flatMap((group) =>
                Array.from({ length: group.count }, (_, index) => (
                  <th key={`${group.key}-${index}`}>
                    {group.count > 1
                      ? `${group.shortLabel}${index + 1}`
                      : group.shortLabel}{" "}
                    / {group.max}
                  </th>
                )),
              )}
              <th className={styles.gradeBeforeHeader}>Avant ratt.</th>
              <th className={styles.gradeAfterHeader}>Après ratt.</th>
              <th className={styles.gradeFinalHeader}>Note finale</th>
              <th className={styles.gradeModuleHeader}>Note module finale</th>
              {secondaryAssessmentGroups.flatMap((group) =>
                Array.from({ length: group.count }, (_, index) => (
                  <th key={`${group.key}-${index}`}>
                    {group.count > 1
                      ? `${group.shortLabel}${index + 1}`
                      : group.shortLabel}{" "}
                    / {group.max}
                  </th>
                )),
              )}
              <th>Decision</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(
              ({
                student,
                grade,
                initialAverage,
                retakeAverage,
                officialAverage,
                moduleFinalAverage,
                decision,
                dispensed,
              }) => {
                const id = studentIdOf(student);
                const inscription = getCurrentInscription(student);
                const badgeClass = dispensed
                  ? styles.badgeInfo
                  : decision === "Valide"
                    ? styles.badgeSuccess
                    : decision.includes("Rattrapage")
                      ? styles.badgeWarning
                      : styles.badgeDanger;

                return (
                  <tr key={id}>
                    <td>
                      <strong>{studentNameOf(student)}</strong>
                    </td>
                    <td>{inscription.niveau?.nom || "-"}</td>
                    {primaryAssessmentGroups.flatMap((group) =>
                      Array.from({ length: group.count }, (_, index) => (
                        <td key={`${group.key}-${index}`}>
                          <input
                            className={styles.gradeInput}
                            type="number"
                            min="0"
                            max={group.max}
                            step="0.01"
                            disabled={
                              editingDisabled || dispensed || normalLockedStudentIds.has(id)
                            }
                            value={
                              gradeValue(
                                grade as GradeRecord,
                                group.key,
                                index,
                              ) ?? ""
                            }
                            onChange={(e) =>
                              updateGrade(id, group.key, e.target.value, index)
                            }
                          />
                        </td>
                      )),
                    )}
                    <td className={styles.gradeBeforeCell}>
                      <strong>
                        {dispensed
                          ? "Dispense"
                          : initialAverage === null
                            ? "-"
                            : initialAverage.toFixed(2)}
                      </strong>
                    </td>
                    <td className={styles.gradeAfterCell}>
                      <strong>
                        {dispensed
                          ? "Dispense"
                          : retakeAverage === null
                            ? "-"
                            : retakeAverage.toFixed(2)}
                      </strong>
                    </td>
                    <td className={styles.gradeFinalCell}>
                      <strong>
                        {dispensed
                          ? "Dispense"
                          : officialAverage === null
                            ? "-"
                            : officialAverage.toFixed(2)}
                      </strong>
                      {decision === "Valide apres rattrapage" && (
                        <p className={styles.muted}>Rattrapage valide</p>
                      )}
                    </td>
                    <td className={styles.gradeModuleCell}>
                      <strong>
                        {dispensed
                          ? "Dispense"
                          : moduleFinalAverage === null
                            ? "-"
                            : Number(moduleFinalAverage).toFixed(2)}
                      </strong>
                    </td>
                    {secondaryAssessmentGroups.flatMap((group) =>
                      Array.from({ length: group.count }, (_, index) => (
                        <td key={`${group.key}-${index}`}>
                          <input
                            className={styles.gradeInput}
                            type="number"
                            min="0"
                            max={group.max}
                            step="0.01"
                            disabled={
                              editingDisabled || dispensed || normalLockedStudentIds.has(id)
                            }
                            value={
                              gradeValue(
                                grade as GradeRecord,
                                group.key,
                                index,
                              ) ?? ""
                            }
                            onChange={(e) =>
                              updateGrade(id, group.key, e.target.value, index)
                            }
                          />
                        </td>
                      )),
                    )}
                    <td>
                      <span className={`${styles.badge} ${badgeClass}`}>
                        {decision}
                      </span>
                    </td>
                  </tr>
                );
              },
            )}
            {!rows.length && (
              <tr>
                <td
                  colSpan={
                    assessmentGroups.reduce(
                      (sum, group) => sum + group.count,
                      0,
                    ) + 7
                  }
                  className={styles.emptyCell}
                >
                  Aucun etudiant trouve pour cet element.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {retakeRows.length > 0 && (
        <section className={styles.tableCard}>
          <div className={styles.cardHeader}>
            <h2>Etudiants en rattrapage</h2>
            <span
              className={`${styles.badge} ${retakeRows.length ? styles.badgeWarning : styles.badgeSuccess}`}
            >
              {retakeRows.length} etudiant{retakeRows.length > 1 ? "s" : ""}
            </span>
          </div>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Etudiant</th>
                <th>Niveau</th>
                <th>TP conserve</th>
                <th>Examen ratt. / 20</th>
                <th className={styles.gradeAfterHeader}>Après ratt.</th>
                <th className={styles.gradeFinalHeader}>Note officielle</th>
                <th className={styles.gradeModuleHeader}>Note module finale</th>
                <th>Decision</th>
              </tr>
            </thead>
            <tbody>
              {retakeRows.map(
                ({
                  student,
                  grade,
                  retakeAverage,
                  officialAverage,
                  moduleFinalAverage,
                  decision,
                }) => {
                  const id = studentIdOf(student);
                  const inscription = getCurrentInscription(student);
                  const tpAverage = groupAverage(
                    grade as GradeRecord,
                    assessmentGroups[1],
                  );
                  const badgeClass = decision.includes("Valide")
                    ? styles.badgeSuccess
                    : decision.includes("saisir")
                      ? styles.badgeWarning
                      : styles.badgeDanger;

                  return (
                    <tr key={`retake-${id}`}>
                      <td>
                        <strong>{studentNameOf(student)}</strong>
                      </td>
                      <td>{inscription.niveau?.nom || "-"}</td>
                      <td>{tpAverage === null ? "-" : tpAverage.toFixed(2)}</td>
                      <td>
                        <input
                          className={styles.gradeInput}
                          type="number"
                          min="0"
                          max={20}
                          step="0.01"
                          disabled={editingDisabled || retakeLockedStudentIds.has(id)}
                          value={grade.retakeExam ?? grade.rattrapage ?? ""}
                          onChange={(e) =>
                            updateGrade(id, "retakeExam", e.target.value)
                          }
                        />
                      </td>
                      <td className={styles.gradeAfterCell}>
                        <strong>
                          {retakeAverage === null
                            ? "-"
                            : retakeAverage.toFixed(2)}
                        </strong>
                      </td>
                      <td className={styles.gradeFinalCell}>
                        <strong>
                          {officialAverage === null
                            ? "-"
                            : officialAverage.toFixed(2)}
                        </strong>
                        {decision === "Valide apres rattrapage" && (
                          <p className={styles.muted}>Rattrapage valide</p>
                        )}
                      </td>
                      <td className={styles.gradeModuleCell}>
                        <strong>
                          {moduleFinalAverage === null
                            ? "-"
                            : Number(moduleFinalAverage).toFixed(2)}
                        </strong>
                      </td>
                      <td>
                        <span className={`${styles.badge} ${badgeClass}`}>
                          {decision}
                        </span>
                      </td>
                    </tr>
                  );
                },
              )}
              {!retakeRows.length && (
                <tr>
                  <td colSpan={8} className={styles.emptyCell}>
                    Aucun etudiant en rattrapage apres la saisie normale.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
};

const Field = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <label className={styles.field}>
    <span>{label}</span>
    {children}
  </label>
);

export default TeacherGrades;
