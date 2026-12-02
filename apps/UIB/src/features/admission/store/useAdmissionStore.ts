import { create } from "zustand";
import { AdmissionFormData } from "../schemas/admissionSchemas";
import { deleteAdmissionDraft, loadAdmissionDraft, saveAdmissionDraft } from "../utils/admissionDraftApi";

const STORAGE_PREFIX = "admission-storage:";
const LEGACY_STORAGE_KEY = "admission-storage";
const MIN_STEP = 1;
const MAX_STEP = 6;

type AdmissionDraft = {
  currentStep: number;
  leadId: string | null;
  pendingSubmission: boolean;
  formData: Partial<AdmissionFormData>;
};

interface AdmissionState extends AdmissionDraft {
  token: string | null;

  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  updateFormData: (data: Partial<AdmissionFormData>) => void;
  markPendingSubmission: () => void;
  clearPendingSubmission: () => void;
  setLeadId: (id: string) => void;
  setToken: (token: string) => void;
  hydrateForCurrentUser: (seedData?: Partial<AdmissionFormData>, fallbackStep?: number) => boolean;
  hydrateForCurrentUserFromBackend: (seedData?: Partial<AdmissionFormData>, fallbackStep?: number) => Promise<boolean>;
  hydrateSubmittedDossier: (formData: Partial<AdmissionFormData>, fallbackStep?: number) => void;
  flushDraftToBackend: () => Promise<boolean>;
  clearDraft: () => void;
  clearSession: () => void;
  reset: () => void;
}

const emptyDraft: AdmissionDraft = {
  currentStep: 1,
  leadId: null,
  pendingSubmission: false,
  formData: {},
};

const clampStep = (step: number) => Math.min(MAX_STEP, Math.max(MIN_STEP, step));

const getAdmissionOwnerKey = () => {
  if (typeof window === "undefined") {
    return null;
  }

  const compteId = localStorage.getItem("logged_user_compte_id");
  const personneId = localStorage.getItem("logged_user_personne_id");
  const email = localStorage.getItem("logged_user_email")?.trim().toLowerCase();

  if (compteId) return `compte-${compteId}`;
  if (personneId) return `personne-${personneId}`;
  if (email) return `email-${email}`;
  return null;
};

const getAdmissionStorageKey = () => {
  const ownerKey = getAdmissionOwnerKey();
  return ownerKey ? `${STORAGE_PREFIX}${ownerKey}` : null;
};

const readDraft = (key: string | null): AdmissionDraft | null => {
  if (!key || typeof window === "undefined") {
    return null;
  }

  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    const state = parsed?.state || parsed;

    return {
      currentStep: clampStep(Number(state?.currentStep) || 1),
      leadId: state?.leadId || null,
      pendingSubmission: Boolean(state?.pendingSubmission),
      formData: state?.formData || {},
    };
  } catch {
    return null;
  }
};

const writeDraft = (draft: AdmissionDraft) => {
  const key = getAdmissionStorageKey();
  if (!key || typeof window === "undefined") {
    return;
  }

  localStorage.setItem(
    key,
    JSON.stringify({
      version: 1,
      state: {
        currentStep: clampStep(draft.currentStep),
        leadId: draft.leadId,
        pendingSubmission: draft.pendingSubmission,
        formData: draft.formData,
      },
    }),
  );

  scheduleBackendDraftSave(draft);
};

let backendSaveTimer: ReturnType<typeof setTimeout> | null = null;
let latestBackendDraft: AdmissionDraft | null = null;

const scheduleBackendDraftSave = (draft: AdmissionDraft) => {
  if (typeof window === "undefined" || !localStorage.getItem("access_token")) {
    return;
  }

  latestBackendDraft = draft;

  if (backendSaveTimer) {
    clearTimeout(backendSaveTimer);
  }

  backendSaveTimer = setTimeout(() => {
    void flushBackendDraftSave();
  }, 350);
};

const flushBackendDraftSave = async (draft = latestBackendDraft) => {
  if (typeof window === "undefined" || !localStorage.getItem("access_token") || !draft) {
    return false;
  }

  if (backendSaveTimer) {
    clearTimeout(backendSaveTimer);
    backendSaveTimer = null;
  }

  try {
    await saveAdmissionDraft({
      currentStep: clampStep(draft.currentStep),
      pendingSubmission: draft.pendingSubmission,
      formData: draft.formData,
    });
    return true;
  } catch (error) {
    console.warn("Impossible de sauvegarder le brouillon de pré-inscription.", error);
    return false;
  }
};

const removeCurrentDraft = () => {
  const key = getAdmissionStorageKey();
  if (key && typeof window !== "undefined") {
    localStorage.removeItem(key);
  }
};

const initialDraft = readDraft(getAdmissionStorageKey()) || emptyDraft;

export const useAdmissionStore = create<AdmissionState>()((set, get) => ({
  ...initialDraft,
  token: null,

  setStep: (step) => {
    set({ currentStep: clampStep(step) });
    writeDraft(get());
  },
  nextStep: () => {
    set((state) => ({ currentStep: clampStep(state.currentStep + 1) }));
    writeDraft(get());
  },
  prevStep: () => {
    set((state) => ({ currentStep: clampStep(state.currentStep - 1) }));
    writeDraft(get());
  },
  updateFormData: (data) => {
    set((state) => ({
      formData: { ...state.formData, ...data },
    }));
    writeDraft(get());
  },
  markPendingSubmission: () => {
    set({ pendingSubmission: true });
    writeDraft(get());
  },
  clearPendingSubmission: () => {
    set({ pendingSubmission: false });
    writeDraft(get());
  },
  setLeadId: (id) => {
    set({ leadId: id });
    writeDraft(get());
  },
  setToken: (token) => set({ token }),
  hydrateForCurrentUser: (seedData = {}, fallbackStep = 3) => {
    const draft = readDraft(getAdmissionStorageKey());

    if (draft) {
      set({
        currentStep: clampStep(draft.currentStep),
        leadId: draft.leadId,
        pendingSubmission: draft.pendingSubmission,
        formData: {
          ...seedData,
          ...draft.formData,
        },
      });
      writeDraft(get());
      return true;
    }

    set({
      currentStep: clampStep(fallbackStep),
      leadId: null,
      pendingSubmission: false,
      formData: seedData,
    });
    writeDraft(get());
    return false;
  },
  hydrateForCurrentUserFromBackend: async (seedData = {}, fallbackStep = 3) => {
    try {
      const backendDraft = await loadAdmissionDraft();

      if (backendDraft) {
        set({
          currentStep: clampStep(backendDraft.currentStep),
          leadId: null,
          pendingSubmission: Boolean(backendDraft.pendingSubmission),
          formData: {
            ...seedData,
            ...(backendDraft.formData || {}),
          },
        });
        writeDraft(get());
        return true;
      }
    } catch (error) {
      console.warn("Impossible de charger le brouillon de pré-inscription.", error);
    }

    return get().hydrateForCurrentUser(seedData, fallbackStep);
  },
  hydrateSubmittedDossier: (formData, fallbackStep = 3) => {
    set({
      currentStep: clampStep(fallbackStep),
      leadId: null,
      pendingSubmission: false,
      formData,
    });
    writeDraft(get());
  },
  flushDraftToBackend: () => {
    const state = get();
    const draft = {
      currentStep: state.currentStep,
      leadId: state.leadId,
      pendingSubmission: state.pendingSubmission,
      formData: state.formData,
    };
    return flushBackendDraftSave(draft);
  },
  clearDraft: () => {
    deleteAdmissionDraft().catch(() => undefined);
    removeCurrentDraft();
    set({
      currentStep: 3,
      leadId: null,
      pendingSubmission: false,
      formData: {},
    });
  },
  clearSession: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    set({ ...emptyDraft, token: null });
  },
  reset: () => {
    deleteAdmissionDraft().catch(() => undefined);
    removeCurrentDraft();
    set({ ...emptyDraft, token: null });
  },
}));
