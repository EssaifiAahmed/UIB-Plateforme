import { erpApi } from "@/lib/erpApi";
import { AdmissionFormData } from "../schemas/admissionSchemas";

export type AdmissionDraftPayload = {
  currentStep: number;
  pendingSubmission: boolean;
  formData: Partial<AdmissionFormData>;
};

const isFileLike = (value: unknown) =>
  typeof File !== "undefined" && value instanceof File;

const isFileListLike = (value: unknown) =>
  typeof FileList !== "undefined" && value instanceof FileList;

const stripUnsavedFileValues = (value: unknown): unknown => {
  if (isFileLike(value) || isFileListLike(value)) {
    return undefined;
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => stripUnsavedFileValues(item))
      .filter((item) => item !== undefined);
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .map(([key, item]) => [key, stripUnsavedFileValues(item)])
        .filter(([, item]) => item !== undefined),
    );
  }

  return value;
};

export const serializeAdmissionDraft = (draft: AdmissionDraftPayload): AdmissionDraftPayload => ({
  currentStep: draft.currentStep,
  pendingSubmission: draft.pendingSubmission,
  formData: stripUnsavedFileValues(draft.formData) as Partial<AdmissionFormData>,
});

export const loadAdmissionDraft = async () => {
  const { data } = await erpApi.get<AdmissionDraftPayload | null>("/admissions/my-draft");
  return data;
};

export const saveAdmissionDraft = async (draft: AdmissionDraftPayload) => {
  const { data } = await erpApi.put<AdmissionDraftPayload>(
    "/admissions/my-draft",
    serializeAdmissionDraft(draft),
  );
  return data;
};

export const deleteAdmissionDraft = async () => {
  await erpApi.delete("/admissions/my-draft");
};
