import React, { useEffect, useState, useMemo } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { detectAcademicYear } from '../../lib/academicYear';
import { 
  Scale, 
  Plus, 
  Trash2, 
  Eye, 
  Calendar, 
  ArrowLeft, 
  ArrowRight, 
  Check, 
  Clock, 
  ChevronRight, 
  AlertCircle, 
  FileText, 
  Loader2,
  X,
  FileCheck,
  Download,
  Edit3,
  Save
} from 'lucide-react';

interface Deliberation {
  id_deliberation: number;
  campus_id: number;
  annee_id: number;
  filiere_id: number;
  niveau_id: number;
  semestre: string;
  date_deliberation: string | null;
  pv_contenu: string | null;
  est_validee: boolean;
  validee_par: number | null;
  annee?: { libelle: string };
  filiere?: { nom: string; code: string };
  niveau?: { nom: string };
  campus?: { nom: string };
  _count?: { resultats: number };
}

interface NotesReviewControle {
  note_id?: number | null;
  controle_id: number;
  controle_libelle: string;
  type: string;
  session_type?: string | null;
  session_libelle?: string | null;
  coefficient: number;
  valeur: number | null;
  est_absent: boolean;
  est_justifie: boolean;
}

interface NotesReviewElement {
  element_id: number;
  element_code: string;
  element_nom: string;
  moyenne: number | null;
  notes: NotesReviewControle[];
}

interface NotesReviewModule {
  module_id: number;
  module_code: string;
  module_nom: string;
  semestre: string;
  moyenne: number | null;
  moyenne_calculee?: number | null;
  moyenne_modifiee?: boolean;
  elements: NotesReviewElement[];
}

interface NotesReviewStudent {
  etudiant_id: number;
  rang?: number;
  code_apogee?: string | null;
  code_massar?: string | null;
  nom?: string | null;
  prenom?: string | null;
  moyenne_totale: number | null;
  moyenne_generale?: number | null;
  moyennes_semestres?: Record<string, number | null>;
  semestres_complets?: boolean;
  modules_count: number;
  seuil_validation?: number;
  est_valide_calcule?: boolean;
  eligible_deliberation?: boolean;
  resultat?: {
    id_resultat: number;
    decision: string;
    moyenne_annuelle?: number | null;
    est_compense?: boolean;
  } | null;
  modules: NotesReviewModule[];
}

interface NotesReview {
  deliberation: {
    id_deliberation: number | null;
    semestre: string;
    semestres_affiches?: string[];
    annee?: { libelle: string };
    filiere?: { nom: string; code: string };
    niveau?: { nom: string };
    campus?: { nom: string };
  };
  thresholds: { minAverage: number; maxAverage: number };
  validationThreshold?: number;
  totalStudents: number;
  rankedStudents?: NotesReviewStudent[];
  data: NotesReviewStudent[];
}

let deliberationPdfLogoPromise: Promise<string | null> | null = null;

const getDeliberationPdfLogo = () => {
  if (!deliberationPdfLogoPromise) {
    deliberationPdfLogoPromise = fetch('/uib.png')
      .then((response) => {
        if (!response.ok) throw new Error('Logo UIB introuvable');
        return response.blob();
      })
      .then((blob) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      }))
      .catch((error) => {
        console.warn('Impossible de charger le logo UIB pour le PV.', error);
        return null;
      });
  }

  return deliberationPdfLogoPromise;
};

// detectAcademicYear is now imported from '../../lib/academicYear'

type FormationType = 'PREPA' | 'LICENCE' | 'MASTER' | 'CYCLE_INGENIEUR';

type ModuleAverageEdit = {
  source: 'create' | 'details';
  studentId: number;
  moduleId: number;
  value: string;
};

const FORMATION_LABELS: Record<FormationType, string> = {
  PREPA: 'Classes preparatoires',
  LICENCE: 'Licence',
  MASTER: 'Master',
  CYCLE_INGENIEUR: 'Cycle ingenieur',
};

const FORMATION_ORDER: FormationType[] = ['PREPA', 'LICENCE', 'MASTER', 'CYCLE_INGENIEUR'];

const getFiliereFormationType = (filiere: any): FormationType | '' => {
  const raw = String(filiere?.type || filiere?.type_filiere || filiere?.type_formation || filiere?.formation_type || '').toUpperCase();
  if (raw.includes('PREPA') || raw.includes('PREPARATOIRE')) return 'PREPA';
  if (raw.includes('LICENCE')) return 'LICENCE';
  if (raw.includes('MASTER')) return 'MASTER';
  if (raw.includes('INGEN')) return 'CYCLE_INGENIEUR';
  return '';
};

const normalizeAcademicText = (value?: string) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const getLevelOrder = (level: any) => {
  const source = normalizeAcademicText(`${level?.code || ''} ${level?.nom || ''}`);
  const directMatch = source.match(/(?:an|annee|niveau|n)\s*([1-6])/i);
  if (directMatch) return Number(directMatch[1]);
  const ordinalMatch = source.match(/\b([1-6])\s*(?:ere|er|e|eme)?\b/i);
  if (ordinalMatch) return Number(ordinalMatch[1]);
  if (source.includes('ci1')) return 1;
  if (source.includes('ci2')) return 2;
  if (source.includes('ci3')) return 3;
  if (source.includes('cp1') || source.includes('prepa 1')) return 1;
  if (source.includes('cp2') || source.includes('prepa 2')) return 2;
  if (source.includes('l1') || source.includes('m1') || source.includes('prem')) return 1;
  if (source.includes('l2') || source.includes('m2') || source.includes('deux')) return 2;
  if (source.includes('l3') || source.includes('trois')) return 3;
  return Number.MAX_SAFE_INTEGER;
};

const getRelativeLevelOrder = (level: any, type?: string) => {
  const order = getLevelOrder(level);
  if (order === Number.MAX_SAFE_INTEGER) return 1;

  if (type === 'MASTER') {
    if (order === 4) return 1;
    if (order === 5) return 2;
  }
  if (type === 'CYCLE_INGENIEUR') {
    if (order === 3) return 1;
    if (order === 4) return 2;
    if (order === 5) return 3;
  }
  return order;
};

const getDurationForFormationType = (type?: string) => {
  switch (type) {
    case 'PREPA':
    case 'MASTER':
      return 2;
    case 'LICENCE':
    case 'CYCLE_INGENIEUR':
      return 3;
    default:
      return 6;
  }
};

const niveauMatchesFormationType = (niveau: any, type?: string) => {
  if (!type) return true;
  const label = normalizeAcademicText(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const keywordMap: Record<string, string[]> = {
    PREPA: ['prepa', 'preparatoire', 'classe preparatoire', 'cycle preparatoire', 'cp1', 'cp2'],
    LICENCE: ['licence'],
    MASTER: ['master'],
    CYCLE_INGENIEUR: ['ingenieur', 'engineering', 'cycle ingenieur', 'ci1', 'ci2', 'ci3'],
  };
  const hasCycleKeyword = (keywordMap[type] || []).some((keyword) => label.includes(keyword));
  if (hasCycleKeyword) {
    const order = getLevelOrder(niveau);
    return order === Number.MAX_SAFE_INTEGER || order <= getDurationForFormationType(type);
  }
  const mentionsOtherCycle = ['prepa', 'preparatoire', 'licence', 'master', 'ingenieur'].some((keyword) => label.includes(keyword));
  if (mentionsOtherCycle) return false;
  return getLevelOrder(niveau) <= getDurationForFormationType(type);
};

export default function DeliberationsManage() {
  const { user } = useAuth();
  const ecoleId = user?.ecole_id;
  const campusId = user?.campus_id;

  // View state: 'list' or 'create'
  const [view, setView] = useState<'list' | 'create'>('list');
  const [loading, setLoading] = useState(true);
  const [deliberations, setDeliberations] = useState<Deliberation[]>([]);
  const [historyYear, setHistoryYear] = useState('ALL');
  const [historySearch, setHistorySearch] = useState('');
  
  // Creation flow: parameters, then review and registration.
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Step 1: Deliberation Setup
  const [anneeId, setAnneeId] = useState('');
  const [formationType, setFormationType] = useState<FormationType | ''>('');
  const [filiereId, setFiliereId] = useState('');
  const [niveauId, setNiveauId] = useState('');
  const [semestre, setSemestre] = useState('S1');
  const [sectionId, setSectionId] = useState('');
  const [dateDeliberation, setDateDeliberation] = useState(new Date().toISOString().split('T')[0]);

  // Step 2: PV content and notes review
  const [pvContenu, setPvContenu] = useState('');

  // Dropdowns lists
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [niveaux, setNiveaux] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);

  // Selected deliberation for detailed Modal view
  const [selectedDelib, setSelectedDelib] = useState<any | null>(null);
  const [notesReview, setNotesReview] = useState<NotesReview | null>(null);
  const [createNotesPreview, setCreateNotesPreview] = useState<NotesReview | null>(null);
  const [loadingCreateNotesPreview, setLoadingCreateNotesPreview] = useState(false);
  const [createNotesPreviewError, setCreateNotesPreviewError] = useState('');
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [reviewDecisionStudentId, setReviewDecisionStudentId] = useState<number | null>(null);
  const [editingModuleAverage, setEditingModuleAverage] = useState<ModuleAverageEdit | null>(null);
  const [savingModuleAverage, setSavingModuleAverage] = useState(false);
  const [editingDeliberation, setEditingDeliberation] = useState(false);
  const [editDeliberationDate, setEditDeliberationDate] = useState('');
  const [editDeliberationPv, setEditDeliberationPv] = useState('');
  const [savingDeliberation, setSavingDeliberation] = useState(false);

  const formationTypeOptions = useMemo(() => {
    const available = new Set(filieres.map(getFiliereFormationType).filter(Boolean));
    return FORMATION_ORDER.filter((type) => available.has(type));
  }, [filieres]);

  const filteredDeliberations = useMemo(() => {
    const search = historySearch.trim().toLowerCase();
    return deliberations.filter((item) => {
      const matchesYear = historyYear === 'ALL' || String(item.annee_id) === historyYear;
      const haystack = `${item.filiere?.nom || ''} ${item.filiere?.code || ''} ${item.niveau?.nom || ''} ${item.semestre || ''}`.toLowerCase();
      return matchesYear && (!search || haystack.includes(search));
    });
  }, [deliberations, historySearch, historyYear]);

  const filteredFilieres = useMemo(() => {
    if (!formationType) return [];
    return filieres.filter((filiere) => getFiliereFormationType(filiere) === formationType);
  }, [filieres, formationType]);

  // Find selected filiere object
  const selectedFiliereObj = useMemo(() => {
    if (!filiereId) return null;
    return filieres.find(f => String(f.id_filiere) === filiereId);
  }, [filieres, filiereId]);

  // Dynamically filter study levels (niveaux) based on chosen filiere
  const filteredNiveaux = useMemo(() => {
    if (!selectedFiliereObj) {
      return formationType ? niveaux.filter((niveau) => niveauMatchesFormationType(niveau, formationType)) : [];
    }
    
    const type = formationType || getFiliereFormationType(selectedFiliereObj) || selectedFiliereObj.type; // PREPA, LICENCE, MASTER, CYCLE_INGENIEUR
    return niveaux.filter((niveau) => niveauMatchesFormationType(niveau, type));
    
    return niveaux.filter(n => {
      const code = String(n.code || '').toUpperCase();
      const nom = String(n.nom || '').toUpperCase();
      
      if (type === 'PREPA') {
        if (code.includes('L3') || code.includes('AN3') || nom.includes('3') || nom.includes('TROISIÈME') || nom.includes('TROISIEME')) return false;
        if (code.includes('M1') || code.includes('M2') || nom.includes('4') || nom.includes('5') || nom.includes('MASTER')) return false;
        return (
          code.includes('L1') || code.includes('L2') ||
          code.includes('AN1') || code.includes('AN2') ||
          nom.includes('1') || nom.includes('2') ||
          nom.includes('PREMIÈRE') || nom.includes('PREMIERE') ||
          nom.includes('DEUXIÈME') || nom.includes('DEUXIEME')
        );
      }
      
      if (type === 'MASTER') {
        return (
          code.includes('M1') || code.includes('M2') ||
          code.includes('AN4') || code.includes('AN5') ||
          nom.includes('4') || nom.includes('5') ||
          nom.includes('MASTER 1') || nom.includes('MASTER 2') ||
          nom.includes('QUATRIÈME') || nom.includes('QUATRIEME') ||
          nom.includes('CINQUIÈME') || nom.includes('CINQUIEME')
        );
      }
      
      if (type === 'LICENCE') {
        if (code.includes('M1') || code.includes('M2') || nom.includes('4') || nom.includes('5') || nom.includes('MASTER')) return false;
        return (
          code.includes('L1') || code.includes('L2') || code.includes('L3') ||
          code.includes('AN1') || code.includes('AN2') || code.includes('AN3') ||
          nom.includes('1') || nom.includes('2') || nom.includes('3') ||
          nom.includes('PREMIÈRE') || nom.includes('PREMIERE') ||
          nom.includes('DEUXIÈME') || nom.includes('DEUXIEME') ||
          nom.includes('TROISIÈME') || nom.includes('TROISIEME')
        );
      }
      
      if (type === 'CYCLE_INGENIEUR') {
        return (
          code.includes('CI') ||
          code.includes('L3') || code.includes('M1') || code.includes('M2') ||
          code.includes('AN3') || code.includes('AN4') || code.includes('AN5') ||
          nom.includes('3') || nom.includes('4') || nom.includes('5') ||
          nom.includes('TROISIÈME') || nom.includes('TROISIEME') ||
          nom.includes('QUATRIÈME') || nom.includes('QUATRIEME') ||
          nom.includes('CINQUIÈME') || nom.includes('CINQUIEME') ||
          nom.includes('INGÉNIEUR') || nom.includes('INGENIEUR')
        );
      }
      
      return true;
    });
  }, [niveaux, formationType, selectedFiliereObj]);

  // Allowed semesters list based on selected study level order (N)
  const allowedSemesters = useMemo(() => {
    if (!niveauId) return [];
    const selectedNiveau = niveaux.find(n => String(n.id_niveau) === niveauId);
    if (!selectedNiveau) return [];

    const type = formationType || (selectedFiliereObj ? getFiliereFormationType(selectedFiliereObj) || selectedFiliereObj.type : '');
    const order = getRelativeLevelOrder(selectedNiveau, type);

    return [`S${2 * order - 1}`, `S${2 * order}`];
  }, [niveauId, niveaux, formationType, selectedFiliereObj]);

  // Fetch initial list and dropdown values
  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [delibsRes, yearsRes, filieresRes, niveauxRes] = await Promise.all([
        api.getDeliberations(),
        api.getAnneesUniversitaires().catch(() => ({ data: [] })),
        api.getFilieres({ limit: 100, ...(ecoleId ? { ecoleId } : {}) }),
        api.getNiveauxEtude().catch(() => ({ data: [] })),
      ]);

      setDeliberations(delibsRes.data || []);
      setAcademicYears(yearsRes.data || yearsRes || []);
      setFilieres(filieresRes.data || filieresRes || []);
      const fetchedNiveaux = niveauxRes.data || niveauxRes || [];
      const dummyNiveaux = [
        { id_niveau: 1, nom: "1ère Année (L1)", code: "L1" },
        { id_niveau: 2, nom: "2ème Année (L2)", code: "L2" },
        { id_niveau: 3, nom: "3ème Année (L3)", code: "L3" },
        { id_niveau: 4, nom: "4ème Année (M1)", code: "M1" },
        { id_niveau: 5, nom: "5ème Année (M2)", code: "M2" }
      ];
      setNiveaux(fetchedNiveaux.length > 0 ? fetchedNiveaux : dummyNiveaux);

      // Auto-detect academic year based on current date
      const years = yearsRes.data || yearsRes || [];
      const detectedId = detectAcademicYear(years);
      if (detectedId !== null) {
        setAnneeId(String(detectedId));
      }

    } catch (error) {
      console.error('Failed to load deliberation data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, [ecoleId, campusId]);

  useEffect(() => {
    if (filiereId && !filteredFilieres.some((filiere) => String(filiere.id_filiere) === filiereId)) {
      setFiliereId('');
      setNiveauId('');
      setSectionId('');
    }
  }, [filteredFilieres, filiereId]);

  useEffect(() => {
    if (niveauId && !filteredNiveaux.some((niveau) => String(niveau.id_niveau) === niveauId)) {
      setNiveauId('');
      setSectionId('');
    }
  }, [filteredNiveaux, niveauId]);

  useEffect(() => {
    if (allowedSemesters.length > 0) {
      if (!allowedSemesters.includes(semestre)) {
        setSemestre(allowedSemesters[0]);
      }
    } else {
      setSemestre('');
    }
  }, [allowedSemesters, semestre]);

  const loadCreateNotesPreview = async () => {
    if (!anneeId || !filiereId || !niveauId || !semestre) {
      setCreateNotesPreview(null);
      return null;
    }

    setLoadingCreateNotesPreview(true);
    setCreateNotesPreviewError('');

    try {
      const review = await api.getDeliberationNotesReviewByScope({
        anneeId: Number(anneeId),
        filiereId: Number(filiereId),
        niveauId: Number(niveauId),
        semestre,
        ...(campusId ? { campusId } : {}),
      });
      setCreateNotesPreview(review);
      return review;
    } catch (error: any) {
      console.error('Failed to load creation notes preview:', error);
      setCreateNotesPreview(null);
      setCreateNotesPreviewError(error?.message || "Impossible de charger les notes avant création.");
      return null;
    } finally {
      setLoadingCreateNotesPreview(false);
    }
  };

  useEffect(() => {
    setCreateNotesPreview(null);
    setCreateNotesPreviewError('');
    setEditingModuleAverage(null);
    if (view === 'create' && step === 2) {
      loadCreateNotesPreview();
    }
  }, [view, step, anneeId, filiereId, niveauId, semestre, campusId]);

  // Load sections when filiere/niveau/annee changes
  useEffect(() => {
    if (filiereId && niveauId && anneeId) {
      api.getSections({ filiereId: Number(filiereId), niveauId: Number(niveauId), anneeId: Number(anneeId) })
        .then((res: any) => {
          const fetchedSections = res.data || res || [];
          const dummySections = [
            { id_section: 1, numero: 1, capacite_max: 30 },
            { id_section: 2, numero: 2, capacite_max: 30 },
            { id_section: 3, numero: 3, capacite_max: 35 }
          ];
          setSections(fetchedSections.length > 0 ? fetchedSections : dummySections);
        })
        .catch((err) => {
          console.error('Failed to fetch sections:', err);
          const dummySections = [
            { id_section: 1, numero: 1, capacite_max: 30 },
            { id_section: 2, numero: 2, capacite_max: 30 },
            { id_section: 3, numero: 3, capacite_max: 35 }
          ];
          setSections(dummySections);
        });
    } else {
      setSections([]);
    }
  }, [filiereId, niveauId, anneeId]);

  const handleCreateNew = () => {
    // Reset state
    setStep(1);
    const detectedId = detectAcademicYear(academicYears);
    setAnneeId(detectedId !== null ? String(detectedId) : '');
    setFormationType('');
    setFiliereId('');
    setNiveauId('');
    setSemestre('');
    setSectionId('');
    setDateDeliberation(new Date().toISOString().split('T')[0]);
    setPvContenu('');
    setErrorMsg('');
    setSelectedDelib(null);
    setNotesReview(null);
    setEditingModuleAverage(null);
    setView('create');
  };

  const handleNextStep = () => {
    setErrorMsg('');
    if (step === 1) {
      if (!anneeId || !formationType || !filiereId || !niveauId || !semestre) {
        setErrorMsg('Veuillez remplir tous les champs obligatoires.');
        return;
      }
      setStep(2);
    }
  };

  const handlePrevStep = () => {
    setErrorMsg('');
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campusId) {
      setErrorMsg("Votre compte n'est pas associé à un campus.");
      return;
    }

    if (!anneeId || !formationType || !filiereId || !niveauId || !semestre) {
      setErrorMsg('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    if (editingModuleAverage?.source === 'create') {
      setErrorMsg("Veuillez enregistrer ou annuler la modification de moyenne en cours avant de créer la session.");
      return;
    }

    const review = createNotesPreview || await loadCreateNotesPreview();
    const reviewBlockReason = (() => {
      if (!review) return "Les notes doivent être chargées avant de créer la session.";
      const students = review.rankedStudents?.length ? review.rankedStudents : (review.data || []);
      if (!students.length) return "Aucun étudiant n'est disponible dans ce périmètre.";
      if (!reviewHasModules(review)) {
        return "Aucun module ou contrôle n'a été trouvé pour cette année, cette filière, ce niveau et ce semestre.";
      }
      if (!reviewHasEditableNotes(review)) {
        return "Aucune note saisie par les professeurs n'a été trouvée dans ce périmètre.";
      }
      return '';
    })();

    if (reviewBlockReason) {
      setErrorMsg(reviewBlockReason);
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      // 1. Create Deliberation
      await api.createDeliberation({
        campus_id: campusId,
        annee_id: Number(anneeId),
        filiere_id: Number(filiereId),
        niveau_id: Number(niveauId),
        semestre,
        date_deliberation: dateDeliberation,
        pv_contenu: pvContenu || undefined,
        est_validee: false,
        module_final_overrides: getCreateModuleFinalOverrides(review),
      });

      // Refresh and reset
      await loadInitialData();
      setView('list');
    } catch (error: any) {
      console.error('Failed to submit deliberation:', error);
      setErrorMsg(error.message || 'Une erreur est survenue lors de la création de la délibération.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette délibération ?')) return;

    try {
      await api.deleteDeliberation(id);
      await loadInitialData();
    } catch (error: any) {
      console.error('Failed to delete deliberation:', error);
      alert(error?.message || 'Erreur lors de la suppression de la délibération.');
    }
  };

  const refreshDeliberationDetails = async (id: number) => {
      const [data, review] = await Promise.all([
        api.getDeliberation(id),
        api.getDeliberationNotesReview(id).catch((error) => {
          console.error('Failed to load deliberation notes review:', error);
          return null;
        }),
      ]);
      setSelectedDelib(data);
      setNotesReview(review);
      setEditDeliberationDate(data.date_deliberation ? String(data.date_deliberation).slice(0, 10) : '');
      setEditDeliberationPv(data.pv_contenu || '');
  };

  const handleViewDetails = async (id: number) => {
    setLoadingDetails(true);
    setDetailsModalOpen(true);
    setSelectedDelib(null);
    setNotesReview(null);
    setEditingModuleAverage(null);
    setEditingDeliberation(false);
    setEditingModuleAverage(null);
    try {
      await refreshDeliberationDetails(id);
    } catch (error) {
      console.error('Failed to load deliberation details:', error);
      setDetailsModalOpen(false);
    } finally {
      setLoadingDetails(false);
    }
  };

  const saveDeliberationDetails = async () => {
    if (!selectedDelib) return;
    if (!editDeliberationDate) {
      alert('La date de délibération est obligatoire.');
      return;
    }
    try {
      setSavingDeliberation(true);
      await api.updateDeliberation(selectedDelib.id_deliberation, {
        date_deliberation: editDeliberationDate,
        pv_contenu: editDeliberationPv,
      });
      await Promise.all([
        refreshDeliberationDetails(selectedDelib.id_deliberation),
        loadInitialData(),
      ]);
      setEditingDeliberation(false);
    } catch (error: any) {
      alert(error?.message || "Impossible de modifier la délibération.");
    } finally {
      setSavingDeliberation(false);
    }
  };

  const applyReviewDecision = async (student: NotesReviewStudent, decision: 'VALIDE' | 'NON_VALIDE') => {
    if (!selectedDelib) return;
    const threshold = notesReview?.validationThreshold || notesReview?.thresholds?.maxAverage || 10;
    const studentName = getStudentDisplayIdentity(student).fullName;
    const message = decision === 'VALIDE'
      ? `Valider ${studentName} par délibération et fixer sa moyenne officielle à ${threshold} ?`
      : `Laisser ${studentName} tel quel avec sa moyenne actuelle (${formatAverage(student.moyenne_totale)}) ?`;
    if (!confirm(message)) return;

    try {
      setReviewDecisionStudentId(student.etudiant_id);
      await api.decideDeliberationReviewStudent(selectedDelib.id_deliberation, student.etudiant_id, {
        decision,
        reason: decision === 'VALIDE'
          ? 'Validation par decision du directeur pedagogique apres deliberation.'
          : 'Maintien de la note calculee apres deliberation.',
      });
      await refreshDeliberationDetails(selectedDelib.id_deliberation);
    } catch (error: any) {
      alert(error?.message || "Impossible d'enregistrer la decision de deliberation.");
    } finally {
      setReviewDecisionStudentId(null);
    }
  };

  const formatAverage = (value: number | string | null | undefined) => {
    if (value === null || value === undefined || value === '') return 'N/A';
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric.toFixed(2) : 'N/A';
  };

  const getStudentDisplayIdentity = (student: Pick<NotesReviewStudent, 'nom' | 'prenom' | 'etudiant_id'>) => {
    let nom = String(student.nom || '').trim();
    let prenom = String(student.prenom || '').trim();

    if (!prenom && nom.includes(' ')) {
      const parts = nom.split(/\s+/).filter(Boolean);
      prenom = parts.shift() || '';
      nom = parts.join(' ');
    } else if (!nom && prenom.includes(' ')) {
      const parts = prenom.split(/\s+/).filter(Boolean);
      prenom = parts.shift() || '';
      nom = parts.join(' ');
    }

    const fullName = [prenom, nom].filter(Boolean).join(' ').trim() || `Étudiant #${student.etudiant_id}`;
    return {
      nom: nom || '-',
      prenom: prenom || '-',
      fullName,
    };
  };

  const getNotesReviewThreshold = () =>
    notesReview?.validationThreshold
    || createNotesPreview?.validationThreshold
    || notesReview?.thresholds?.maxAverage
    || createNotesPreview?.thresholds?.maxAverage
    || 10;

  const getCreatePreviewStudents = () => {
    if (createNotesPreview?.rankedStudents?.length) return createNotesPreview.rankedStudents;
    return createNotesPreview?.data || [];
  };

  const reviewHasModules = (review: NotesReview | null) => {
    const students = review?.rankedStudents?.length ? review.rankedStudents : (review?.data || []);
    return students.some((student) => student.modules?.length > 0);
  };

  const reviewHasEditableNotes = (review: NotesReview | null) => {
    const students = review?.rankedStudents?.length ? review.rankedStudents : (review?.data || []);
    return students.some((student) => student.modules?.some((module) => module.moyenne !== null));
  };

  const getCreateReviewBlockReason = () => {
    if (loadingCreateNotesPreview) return 'Chargement des notes en cours.';
    if (createNotesPreviewError) return createNotesPreviewError;
    if (!createNotesPreview) return "Les notes doivent être chargées avant de créer la session.";
    const students = getCreatePreviewStudents();
    if (!students.length) return "Aucun étudiant n'est disponible dans ce périmètre.";
    if (!reviewHasModules(createNotesPreview)) {
      return "Aucun module ou contrôle n'a été trouvé pour cette année, cette filière, ce niveau et ce semestre.";
    }
    if (!reviewHasEditableNotes(createNotesPreview)) {
      return "Aucune moyenne de module calculable n'a été trouvée dans ce périmètre.";
    }
    return '';
  };

  const getReviewStudentsForExport = () => {
    if (notesReview?.rankedStudents?.length) return notesReview.rankedStudents;
    return notesReview?.data || [];
  };

  const getReviewStudents = (review: NotesReview | null) => {
    if (review?.rankedStudents?.length) return review.rankedStudents;
    return review?.data || [];
  };

  const getReviewModules = (review: NotesReview | null) => {
    const modules = new Map<number, NotesReviewModule>();
    getReviewStudents(review).forEach((student) => {
      student.modules.forEach((module) => {
        if (!modules.has(module.module_id)) modules.set(module.module_id, module);
      });
    });
    return Array.from(modules.values());
  };

  const getSemesterLabel = (value?: string) => {
    const number = String(value || '').replace(/\D/g, '');
    return number ? `Semestre ${number}` : 'Semestre';
  };

  const getStudentDecisionLabel = (student: NotesReviewStudent) => {
    if (student.resultat?.decision) return student.resultat.decision;
    if (student.semestres_complets === false) return 'INCOMPLET';
    return student.est_valide_calcule ? 'VALIDE' : 'NON_VALIDE';
  };

  const getDisplayedSemesters = (review: NotesReview) =>
    review.deliberation.semestres_affiches?.length
      ? review.deliberation.semestres_affiches
      : [review.deliberation.semestre];

  const roundAverage = (value: number) => Math.round(value * 100) / 100;

  const recomputeStudentAverages = (
    student: NotesReviewStudent,
    semesters: string[],
    validationThreshold: number,
    minAverage: number,
    maxAverage: number,
  ): NotesReviewStudent => {
    const moyennesSemestres = semesters.reduce<Record<string, number | null>>((acc, semester) => {
      const semesterModules = student.modules.filter((module) => module.semestre === semester);
      const available = semesterModules.filter((module) => module.moyenne !== null && module.moyenne !== undefined);
      acc[semester] = semesterModules.length > 0 && available.length === semesterModules.length
        ? roundAverage(available.reduce((sum, module) => sum + Number(module.moyenne), 0) / available.length)
        : null;
      return acc;
    }, {});

    const semestresComplets = semesters.every((semester) => moyennesSemestres[semester] !== null && moyennesSemestres[semester] !== undefined);
    const moyenneGenerale = semestresComplets
      ? roundAverage(semesters.reduce((sum, semester) => sum + Number(moyennesSemestres[semester]), 0) / semesters.length)
      : null;

    return {
      ...student,
      moyenne_totale: moyenneGenerale,
      moyenne_generale: moyenneGenerale,
      moyennes_semestres: moyennesSemestres,
      semestres_complets: semestresComplets,
      est_valide_calcule: student.resultat ? student.resultat.decision === 'VALIDE' : semestresComplets && moyenneGenerale !== null && moyenneGenerale >= validationThreshold,
      eligible_deliberation: !student.resultat && semestresComplets && moyenneGenerale !== null && moyenneGenerale > minAverage && moyenneGenerale < maxAverage,
    };
  };

  const rebuildReviewRanking = (review: NotesReview, students: NotesReviewStudent[]) => {
    const semesters = getDisplayedSemesters(review);
    const validationThreshold = review.validationThreshold || review.thresholds.maxAverage || 10;
    const minAverage = review.thresholds.minAverage ?? 4;
    const maxAverage = review.thresholds.maxAverage || validationThreshold;
    const rankedStudents = students
      .map((student) => recomputeStudentAverages(student, semesters, validationThreshold, minAverage, maxAverage))
      .sort((a, b) => {
        const aAverage = a.moyenne_totale === null || a.moyenne_totale === undefined ? -1 : Number(a.moyenne_totale);
        const bAverage = b.moyenne_totale === null || b.moyenne_totale === undefined ? -1 : Number(b.moyenne_totale);
        if (aAverage !== bAverage) return bAverage - aAverage;
        return `${a.nom || ''} ${a.prenom || ''}`.localeCompare(`${b.nom || ''} ${b.prenom || ''}`);
      })
      .map((student, index) => ({ ...student, rang: index + 1 }));

    return {
      ...review,
      rankedStudents,
      data: rankedStudents.filter((student) => student.eligible_deliberation),
    };
  };

  const applyCreateModuleAverageDraft = (studentId: number, moduleId: number, value: number) => {
    setCreateNotesPreview((previous) => {
      if (!previous) return previous;
      const sourceStudents = getReviewStudents(previous);
      const updatedStudents = sourceStudents.map((student) => {
        if (student.etudiant_id !== studentId) return student;
        return {
          ...student,
          modules: student.modules.map((module) => {
            if (module.module_id !== moduleId) return module;
            return {
              ...module,
              moyenne: value,
              moyenne_calculee: module.moyenne_calculee ?? module.moyenne,
              moyenne_modifiee: true,
            };
          }),
        };
      });
      return rebuildReviewRanking(previous, updatedStudents);
    });
  };

  const getCreateModuleFinalOverrides = (review: NotesReview | null) => {
    if (!review) return [];
    return getReviewStudents(review).flatMap((student) =>
      student.modules
        .filter((module) => module.moyenne_modifiee && module.moyenne !== null && module.moyenne !== undefined)
        .map((module) => ({
          etudiant_id: student.etudiant_id,
          module_id: module.module_id,
          valeur: Number(module.moyenne),
          reason: "Modification de la moyenne finale pendant l'enregistrement de la délibération.",
        })),
    );
  };

  const saveModuleFinalAverage = async () => {
    if (!editingModuleAverage) return;
    const value = Number(editingModuleAverage.value);
    if (!Number.isFinite(value) || value < 0 || value > 20) {
      alert('La moyenne finale du module doit être comprise entre 0 et 20.');
      return;
    }

    if (editingModuleAverage.source === 'create') {
      applyCreateModuleAverageDraft(editingModuleAverage.studentId, editingModuleAverage.moduleId, value);
      setEditingModuleAverage(null);
      return;
    }

    if (!selectedDelib) return;

    try {
      setSavingModuleAverage(true);
      await api.updateDeliberationModuleFinalAverage(
        selectedDelib.id_deliberation,
        editingModuleAverage.studentId,
        editingModuleAverage.moduleId,
        {
          valeur: value,
          reason: 'Modification directe de la moyenne finale du module par le directeur pédagogique.',
        },
      );
      setEditingModuleAverage(null);
      await refreshDeliberationDetails(selectedDelib.id_deliberation);
    } catch (error: any) {
      alert(error?.message || 'Impossible de modifier la moyenne finale du module.');
    } finally {
      setSavingModuleAverage(false);
    }
  };

  const renderDeliberationMatrix = (
    review: NotesReview,
    source: 'create' | 'details',
    allowDecision: boolean,
  ) => {
    const students = getReviewStudents(review);
    const allowModuleEditing = source === 'create' || allowDecision;
    const semesters = getDisplayedSemesters(review);
    const modulesBySemester = semesters.map((semester) => ({
      semester,
      modules: getReviewModules(review).filter((module) => module.semestre === semester),
    }));

    if (!students.length) {
      return <div className="p-6 text-sm text-gray-500 text-center">Aucun étudiant dans ce périmètre.</div>;
    }

    return (
      <div className="overflow-x-auto">
        <table className="min-w-max border-collapse text-xs">
          <thead>
            <tr className="bg-indigo-50 text-indigo-950">
              <th rowSpan={2} className="sticky left-0 z-20 w-[64px] min-w-[64px] max-w-[64px] border border-indigo-100 bg-indigo-50 px-2 py-3 text-center font-bold">N° ordre</th>
              <th rowSpan={2} className="w-[170px] min-w-[170px] max-w-[170px] border border-indigo-100 bg-indigo-50 px-3 py-3 text-left font-bold">Nom</th>
              <th rowSpan={2} className="w-[170px] min-w-[170px] max-w-[170px] border border-indigo-100 px-3 py-3 text-left font-bold">Prénom</th>
              {modulesBySemester.map((group) => (
                <th
                  key={group.semester}
                  colSpan={Math.max(group.modules.length, 1)}
                  className="border border-indigo-100 px-3 py-3 text-center text-sm font-bold"
                >
                  {getSemesterLabel(group.semester)}
                </th>
              ))}
              {semesters.map((semester) => (
                <th key={`average-${semester}`} rowSpan={2} className="min-w-[92px] border border-indigo-100 px-2 py-3 text-center font-bold">
                  Moyenne {semester}
                </th>
              ))}
              <th rowSpan={2} className="min-w-[105px] border border-indigo-100 bg-indigo-100/70 px-2 py-3 text-center font-bold">Moyenne générale</th>
              <th rowSpan={2} className="min-w-[100px] border border-indigo-100 px-2 py-3 text-center font-bold">Décision</th>
              {allowDecision ? (
                <th rowSpan={2} className="min-w-[145px] border border-indigo-100 px-2 py-3 text-center font-bold">Action DP</th>
              ) : null}
            </tr>
            <tr className="bg-gray-50 text-gray-700">
              {modulesBySemester.flatMap((group) => (
                group.modules.length
                  ? group.modules.map((module) => (
                      <th key={`${group.semester}-${module.module_id}`} className="min-w-[118px] border border-gray-200 px-2 py-3 text-center font-semibold">
                        <span className="block leading-tight">{module.module_nom || 'Module'}</span>
                        <span className="mt-1 block font-mono text-[10px] text-indigo-600">{module.module_code || `M${module.module_id}`}</span>
                      </th>
                    ))
                  : [<th key={`${group.semester}-empty`} className="border border-gray-200 px-2 py-3 text-gray-400">Aucun module</th>]
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map((student, index) => (
              (() => {
                const identity = getStudentDisplayIdentity(student);
                return (
                  <tr key={`${source}-${student.etudiant_id}`} className="hover:bg-gray-50/70">
                    <td className="sticky left-0 z-10 w-[64px] min-w-[64px] max-w-[64px] border border-gray-200 bg-white px-2 py-3 text-center font-bold text-gray-500">
                      {student.rang || index + 1}
                    </td>
                    <td className="w-[170px] min-w-[170px] max-w-[170px] border border-gray-200 bg-white px-3 py-3 font-semibold text-gray-900">
                      {identity.nom}
                    </td>
                    <td className="w-[170px] min-w-[170px] max-w-[170px] border border-gray-200 px-3 py-3 font-medium text-gray-800">{identity.prenom}</td>
                    {modulesBySemester.flatMap((group) => (
                  group.modules.length
                    ? group.modules.map((referenceModule) => {
                        const module = student.modules.find((item) => item.module_id === referenceModule.module_id);
                        const isEditing = Boolean(
                          allowModuleEditing
                          && module
                          && editingModuleAverage?.source === source
                          && editingModuleAverage?.studentId === student.etudiant_id
                          && editingModuleAverage?.moduleId === module.module_id
                        );
                        return (
                          <td key={`${student.etudiant_id}-${referenceModule.module_id}`} className="border border-gray-200 px-2 py-2 text-center">
                            {isEditing ? (
                              <div className="flex min-w-[112px] items-center justify-center gap-1">
                                <input
                                  type="number"
                                  min="0"
                                  max="20"
                                  step="0.01"
                                  value={editingModuleAverage?.value || ''}
                                  onChange={(event) => setEditingModuleAverage({
                                    source,
                                    studentId: student.etudiant_id,
                                    moduleId: referenceModule.module_id,
                                    value: event.target.value,
                                  })}
                                  className="w-16 rounded-md border border-indigo-200 px-1.5 py-1 text-center font-bold outline-none focus:ring-2 focus:ring-indigo-100"
                                />
                                <button
                                  type="button"
                                  onClick={saveModuleFinalAverage}
                                  disabled={savingModuleAverage}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-white disabled:opacity-50"
                                  title="Enregistrer la moyenne finale"
                                >
                                  {savingModuleAverage && source === 'details' ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingModuleAverage(null)}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-gray-100 text-gray-600"
                                  title="Annuler"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center gap-1">
                                <span className={`inline-flex min-w-[48px] justify-center rounded-md px-2 py-1 font-bold ${
                                  Number(module?.moyenne ?? 0) >= getNotesReviewThreshold()
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-rose-50 text-rose-700'
                                }`}>
                                  {formatAverage(module?.moyenne)}
                                </span>
                                {module?.moyenne_modifiee ? (
                                  <span className="rounded bg-amber-50 px-1 py-0.5 text-[9px] font-bold text-amber-700" title={`Moyenne calculée: ${formatAverage(module.moyenne_calculee)}`}>
                                    DP
                                  </span>
                                ) : null}
                                {allowModuleEditing && module ? (
                                  <button
                                    type="button"
                                    onClick={() => setEditingModuleAverage({
                                      source,
                                      studentId: student.etudiant_id,
                                      moduleId: module.module_id,
                                      value: module.moyenne === null ? '' : String(module.moyenne),
                                    })}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-indigo-600 hover:bg-indigo-50"
                                    title="Modifier directement la moyenne finale du module"
                                  >
                                    <Edit3 size={13} />
                                  </button>
                                ) : null}
                              </div>
                            )}
                          </td>
                        );
                      })
                    : [<td key={`${student.etudiant_id}-${group.semester}-empty`} className="border border-gray-200 px-2 py-3 text-center text-gray-400">-</td>]
                ))}
                {semesters.map((semester) => (
                  <td key={`${student.etudiant_id}-average-${semester}`} className="border border-gray-200 px-2 py-3 text-center font-bold text-gray-800">
                    {formatAverage(student.moyennes_semestres?.[semester])}
                  </td>
                ))}
                <td className="border border-gray-200 bg-indigo-50/40 px-2 py-3 text-center">
                  <span className={`inline-flex min-w-[58px] justify-center rounded-lg border px-2 py-1 font-bold ${
                    student.est_valide_calcule
                      ? 'border-emerald-100 bg-emerald-50 text-emerald-700'
                      : 'border-rose-100 bg-rose-50 text-rose-700'
                  }`}>
                    {formatAverage(student.resultat?.moyenne_annuelle ?? student.moyenne_generale ?? student.moyenne_totale)}
                  </span>
                </td>
                <td className="border border-gray-200 px-2 py-3 text-center">
                  <span className={`inline-flex rounded-lg border px-2 py-1 text-[11px] font-bold ${
                    getStudentDecisionLabel(student) === 'VALIDE'
                      ? 'border-emerald-100 bg-emerald-50 text-emerald-700'
                      : 'border-rose-100 bg-rose-50 text-rose-700'
                  }`}>
                    {getStudentDecisionLabel(student).replace('_', ' ')}
                  </span>
                </td>
                {allowDecision ? (
                  <td className="border border-gray-200 px-2 py-2 text-center">
                    {student.eligible_deliberation ? (
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => applyReviewDecision(student, 'VALIDE')}
                          disabled={reviewDecisionStudentId === student.etudiant_id}
                          className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {reviewDecisionStudentId === student.etudiant_id ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                          Valider à {getNotesReviewThreshold()}
                        </button>
                        <button
                          type="button"
                          onClick={() => applyReviewDecision(student, 'NON_VALIDE')}
                          disabled={reviewDecisionStudentId === student.etudiant_id}
                          className="rounded-lg bg-gray-100 px-2 py-1.5 font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
                        >
                          Laisser tel quel
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-gray-400">
                        {student.resultat ? 'Décision enregistrée' : student.est_valide_calcule ? 'Déjà validé' : 'Non éligible'}
                      </span>
                    )}
                  </td>
                ) : null}
              </tr>
                );
              })()
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const escapeCsvValue = (value: unknown) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  const exportNotesReviewPdf = async () => {
    if (!notesReview) return;
    const students = getReviewStudents(notesReview);
    const semesters = getDisplayedSemesters(notesReview);
    const moduleGroups = semesters
      .map((semester) => ({
        semester,
        modules: getReviewModules(notesReview).filter((module) => module.semestre === semester),
      }))
      .filter((group) => group.modules.length > 0);
    const modules = moduleGroups.flatMap((group) => group.modules);
    if (!students.length || !modules.length) return;

    const pdfFormat = modules.length > 14 ? 'a2' : 'a3';
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: pdfFormat });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const leftMargin = 14;
    const rightMargin = 14;
    const logoData = await getDeliberationPdfLogo();
    const schoolName = user?.ecole?.nom || 'Université Internationale Bleue';
    const formationType = getFiliereFormationType(notesReview.deliberation.filiere);
    const formationLabel = formationType ? FORMATION_LABELS[formationType] : '-';

    const drawInstitutionHeader = (compact = false) => {
      const logoWidth = compact ? 42 : 78;
      const logoHeight = compact ? 10 : 18;
      const logoY = compact ? 5 : 7;
      if (logoData) {
        doc.addImage(logoData, 'PNG', (pageWidth - logoWidth) / 2, logoY, logoWidth, logoHeight);
      } else {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(compact ? 8 : 13);
        doc.setTextColor(9, 67, 121);
        doc.text('UNIVERSITE INTERNATIONALE BLEUE', pageWidth / 2, logoY + logoHeight / 2, { align: 'center' });
      }
    };

    const drawPageFooter = (page: number, pages: number) => {
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.18);
      doc.line(leftMargin, pageHeight - 10, pageWidth - rightMargin, pageHeight - 10);
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.7);
      doc.text('Université Internationale Bleue - Procès-verbal de délibération', leftMargin, pageHeight - 5.7);
      doc.text(`Page ${page} sur ${pages}`, pageWidth - rightMargin, pageHeight - 5.7, { align: 'right' });
    };

    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
    drawInstitutionHeader();
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.35);
    doc.line(leftMargin, 29, pageWidth - rightMargin, 29);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('PROCES-VERBAL DES EXAMENS DE LA PROMOTION', pageWidth / 2, 37, { align: 'center' });
    // Keep the administrative details compact and centered above the results table.
    const pvInfoWidth = Math.min(270, pageWidth - leftMargin - rightMargin);
    const pvInfoLeftMargin = (pageWidth - pvInfoWidth) / 2;

    autoTable(doc, {
      startY: 43,
      theme: 'grid',
      tableWidth: pvInfoWidth,
      margin: { left: pvInfoLeftMargin, right: pvInfoLeftMargin },
      styles: {
        fontSize: 7.3,
        cellPadding: 1.25,
        textColor: [15, 23, 42],
        fillColor: [255, 255, 255],
        lineColor: [51, 65, 85],
        lineWidth: 0.18,
        valign: 'middle',
      },
      body: [
        [
          { content: 'P.V. des examens de la promotion', styles: { fontStyle: 'bold', halign: 'right' } },
          ':',
          notesReview.deliberation.annee?.libelle || '-',
        ],
        [
          { content: 'Université', styles: { fontStyle: 'bold', halign: 'right' } },
          ':',
          'Université Internationale Bleue',
        ],
        [
          { content: 'Établissement', styles: { fontStyle: 'bold', halign: 'right' } },
          ':',
          schoolName,
        ],
        [
          { content: 'Diplôme / cycle', styles: { fontStyle: 'bold', halign: 'right' } },
          ':',
          formationLabel,
        ],
        [
          { content: 'Filière', styles: { fontStyle: 'bold', halign: 'right' } },
          ':',
          `${notesReview.deliberation.filiere?.nom || '-'} (${notesReview.deliberation.filiere?.code || '-'})`,
        ],
        [
          { content: "Niveau d'études", styles: { fontStyle: 'bold', halign: 'right' } },
          ':',
          notesReview.deliberation.niveau?.nom || '-',
        ],
        [
          { content: 'Semestre(s)', styles: { fontStyle: 'bold', halign: 'right' } },
          ':',
          semesters.map(getSemesterLabel).join(' + '),
        ],
        [
          { content: 'Campus / date de délibération', styles: { fontStyle: 'bold', halign: 'right' } },
          ':',
          `${notesReview.deliberation.campus?.nom || '-'} / ${selectedDelib?.date_deliberation ? new Date(selectedDelib.date_deliberation).toLocaleDateString('fr-FR') : '-'}`,
        ],
      ],
      columnStyles: {
        0: { cellWidth: 62 },
        1: { cellWidth: 7, halign: 'center', fontStyle: 'bold' },
        2: { cellWidth: 'auto', fontStyle: 'bold' },
      },
    });

    const resultHead: any[][] = [
      [
        { content: 'N°', rowSpan: 2 },
        { content: 'Nom', rowSpan: 2 },
        { content: 'Prénom', rowSpan: 2 },
        ...moduleGroups.map((group) => ({
          content: getSemesterLabel(group.semester),
          colSpan: group.modules.length,
          styles: { fillColor: [241, 245, 249], textColor: [15, 23, 42] },
        })),
        ...semesters.map((semester) => ({ content: `Moy. ${semester}`, rowSpan: 2 })),
        { content: 'Moyenne annuelle', rowSpan: 2 },
        { content: 'Décision du jury', rowSpan: 2 },
      ],
      modules.map((module) => `${module.module_code || ''}\n${module.module_nom || 'Module'}`),
    ];

    const resultBody = students.map((student, index) => {
      const identity = getStudentDisplayIdentity(student);
      return [
        student.rang || index + 1,
        identity.nom,
        identity.prenom,
        ...modules.map((referenceModule) => {
          const module = student.modules.find((item) => item.module_id === referenceModule.module_id);
          return module?.moyenne === null || module?.moyenne === undefined ? '' : formatAverage(module.moyenne);
        }),
        ...semesters.map((semester) => formatAverage(student.moyennes_semestres?.[semester])),
        formatAverage(student.resultat?.moyenne_annuelle ?? student.moyenne_generale ?? student.moyenne_totale),
        getStudentDecisionLabel(student).replace('_', ' '),
      ];
    });

    const reservedWidth = 12 + 31 + 31 + (semesters.length * 20) + 24 + 24;
    const moduleWidth = Math.max(12, Math.min(23, (pageWidth - leftMargin - rightMargin - reservedWidth) / modules.length));
    const generalAverageColumn = 3 + modules.length + semesters.length;
    const decisionColumn = generalAverageColumn + 1;
    const columnStyles: Record<number, any> = {
      0: { cellWidth: 12 },
      1: { cellWidth: 31, halign: 'left' },
      2: { cellWidth: 31, halign: 'left' },
      [generalAverageColumn]: { cellWidth: 24, fontStyle: 'bold', fillColor: [238, 242, 255] },
      [decisionColumn]: { cellWidth: 24, fontStyle: 'bold' },
    };
    modules.forEach((_, index) => {
      columnStyles[3 + index] = { cellWidth: moduleWidth };
    });
    semesters.forEach((_, index) => {
      columnStyles[3 + modules.length + index] = { cellWidth: 20, fontStyle: 'bold' };
    });

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 5,
      head: resultHead,
      body: resultBody,
      theme: 'grid',
      margin: { left: leftMargin, right: rightMargin, bottom: 14 },
      styles: {
        fontSize: modules.length > 16 ? 5.2 : 6.2,
        cellPadding: 1.1,
        halign: 'center',
        valign: 'middle',
        lineColor: [51, 65, 85],
        lineWidth: 0.16,
        overflow: 'linebreak',
        minCellHeight: 7,
        textColor: [15, 23, 42],
        fillColor: [255, 255, 255],
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        minCellHeight: 11,
      },
      alternateRowStyles: { fillColor: [255, 255, 255], textColor: [15, 23, 42] },
      columnStyles,
      didParseCell: (data) => {
        if (data.section !== 'body') return;
        if (data.column.index === generalAverageColumn) {
          const value = Number(String(data.cell.raw || '').replace(',', '.'));
          data.cell.styles.textColor = value >= getNotesReviewThreshold() ? [4, 120, 87] : [190, 24, 93];
        }
        if (data.column.index === decisionColumn) {
          const validated = String(data.cell.raw).includes('VALIDE') && !String(data.cell.raw).includes('NON');
          data.cell.styles.textColor = validated ? [4, 120, 87] : [159, 18, 57];
        }
      },
      didDrawPage: () => {
        if ((doc as any).internal.getCurrentPageInfo().pageNumber > 1) drawInstitutionHeader(true);
      },
    });

    const pvText = String(selectedDelib?.pv_contenu || '').trim();
    if (pvText) {
      const observationLines = doc.splitTextToSize(pvText, pageWidth - leftMargin - rightMargin);
      let y = (doc as any).lastAutoTable.finalY + 8;
      if (y + observationLines.length * 4.5 > pageHeight - 34) {
        doc.addPage();
        drawInstitutionHeader(true);
        y = 23;
      }
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Observations du procès-verbal', leftMargin, y);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(observationLines, leftMargin, y + 5);
    }

    const pageCount = (doc.internal as any).getNumberOfPages();
    for (let page = 1; page <= pageCount; page += 1) {
      doc.setPage(page);
      drawPageFooter(page, pageCount);
    }

    const filiereCode = notesReview.deliberation.filiere?.code || 'filiere';
    doc.save(`PV_deliberation_${filiereCode}_${semesters.join('-')}_${notesReview.deliberation.annee?.libelle || ''}.pdf`);
  };

  const exportDeliberationHistoryCsv = () => {
    if (!filteredDeliberations.length) return;

    const headers = [
      'ID session',
      'Année universitaire',
      'Filière',
      'Code filière',
      'Niveau',
      'Semestre',
      'Campus',
      'Date délibération',
      'Décisions enregistrées',
      'Procès-verbal',
    ];
    const rows = filteredDeliberations.map((item) => [
      item.id_deliberation,
      item.annee?.libelle || '',
      item.filiere?.nom || '',
      item.filiere?.code || '',
      item.niveau?.nom || '',
      item.semestre || '',
      item.campus?.nom || '',
      item.date_deliberation ? new Date(item.date_deliberation).toLocaleDateString('fr-FR') : '',
      item._count?.resultats || 0,
      item.pv_contenu || '',
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvValue).join(';')).join('\n');
    const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `historique_deliberations_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Scale className="text-indigo-600" size={26} />
            Délibérations Pédagogiques
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Créez les séances de délibération et consultez leur historique.
          </p>
        </div>
        {view === 'list' && (
          <button
            onClick={handleCreateNew}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-xl transition-all shadow-sm shadow-indigo-100"
          >
            <Plus size={18} />
            Nouvelle délibération
          </button>
        )}
      </div>

      {view === 'list' ? (
        /* List View */
        <>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-gray-50 bg-gray-50/50 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
                Historique des séances de délibération
              </h2>
              <p className="mt-1 text-xs text-gray-500">Consultez les sessions, décisions et procès-verbaux archivés.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-full">
                {filteredDeliberations.length} séance(s)
              </span>
              <button
                type="button"
                onClick={exportDeliberationHistoryCsv}
                disabled={!filteredDeliberations.length}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={15} /> Exporter l'historique
              </button>
            </div>
          </div>

          <div className="grid gap-3 border-b border-gray-100 p-4 md:grid-cols-2">
            <input
              value={historySearch}
              onChange={(event) => setHistorySearch(event.target.value)}
              placeholder="Rechercher une filière, un niveau..."
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
            />
            <select
              value={historyYear}
              onChange={(event) => setHistoryYear(event.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">Toutes les années</option>
              {academicYears.map((year) => (
                <option key={year.id_annee} value={year.id_annee}>{year.libelle}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-gray-400 font-semibold uppercase text-xs">
                  <th className="px-6 py-4 text-left">Filière / Niveau</th>
                  <th className="px-6 py-4 text-left">Année Univ</th>
                  <th className="px-6 py-4 text-left">Semestre</th>
                  <th className="px-6 py-4 text-left">Date Délibération</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12">
                      <Loader2 className="animate-spin mx-auto text-indigo-600" size={32} />
                      <span className="block text-sm text-gray-400 mt-2">Chargement des données...</span>
                    </td>
                  </tr>
                ) : filteredDeliberations.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-gray-500">
                      <Scale size={48} className="mx-auto text-gray-300 mb-3" />
                      Aucune délibération enregistrée pour le moment.
                    </td>
                  </tr>
                ) : (
                  filteredDeliberations.map((d) => (
                    <tr key={d.id_deliberation} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900">{d.filiere?.nom || '-'}</div>
                        <div className="text-xs text-indigo-600 font-mono mt-0.5">{d.filiere?.code} · {d.niveau?.nom}</div>
                      </td>
                      <td className="px-6 py-4 text-gray-600 font-medium">{d.annee?.libelle || '-'}</td>
                      <td className="px-6 py-4 font-semibold text-indigo-700">
                        <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-100 rounded-lg">
                          {d.semestre}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600 font-medium">
                        {d.date_deliberation ? (
                          <div className="flex items-center gap-1.5">
                            <Calendar size={15} className="text-gray-400" />
                            {new Date(d.date_deliberation).toLocaleDateString('fr-FR', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">Non spécifiée</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleViewDetails(d.id_deliberation)}
                            className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
                            title="Consulter les détails"
                          >
                            <Eye size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(d.id_deliberation)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                            title="Supprimer la séance"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        </>
      ) : (
        /* Wizard Form View */
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Wizard Navigation Progress */}
          <div className="border-b border-gray-100 bg-gray-50/50 p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setView('list')}
                className="p-2 text-gray-400 hover:text-gray-700 hover:bg-white border border-transparent hover:border-gray-200 rounded-xl transition-colors bg-transparent"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Configurer une séance de délibération</h2>
                <p className="text-xs text-gray-500 mt-0.5">Veuillez suivre les étapes pour définir la séance officielle</p>
              </div>
            </div>

            {/* Wizard Steps indicator */}
            <div className="flex items-center gap-3">
              {[
                { number: 1, label: 'Paramètres' },
                { number: 2, label: 'Enregistrement' }
              ].map((s) => (
                <React.Fragment key={s.number}>
                  <div className="flex items-center gap-2">
                    <span className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center text-sm transition-all ${
                      step === s.number 
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-100 scale-105' 
                        : step > s.number 
                        ? 'bg-emerald-500 text-white' 
                        : 'bg-gray-100 text-gray-400'
                    }`}>
                      {step > s.number ? <Check size={16} /> : s.number}
                    </span>
                    <span className={`text-xs font-semibold uppercase tracking-wider hidden sm:block ${
                      step === s.number ? 'text-indigo-600 font-bold' : 'text-gray-400'
                    }`}>
                      {s.label}
                    </span>
                  </div>
                  {s.number < 2 && <ChevronRight size={14} className="text-gray-300 hidden sm:block" />}
                </React.Fragment>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6">
            {/* Step 1: Configuration Form */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Annee Universitaire <span className="text-xs text-indigo-500 font-normal">(auto)</span>
                    </span>
                    <select
                      value={anneeId}
                      disabled
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none bg-gray-50 text-gray-700 cursor-not-allowed"
                      required
                    >
                      <option value="">Selectionner l'annee...</option>
                      {academicYears.map((y) => (
                        <option key={y.id_annee} value={String(y.id_annee)}>
                          {y.libelle} {y.est_active ? '(Active)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Type de formation <span className="text-red-500">*</span>
                    </span>
                    <select
                      value={formationType}
                      onChange={(e) => {
                        setFormationType(e.target.value as FormationType | '');
                        setFiliereId('');
                        setNiveauId('');
                        setSectionId('');
                      }}
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-white text-gray-700"
                      required
                    >
                      <option value="">Selectionner le type...</option>
                      {formationTypeOptions.map((type) => (
                        <option key={type} value={type}>{FORMATION_LABELS[type]}</option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Filière <span className="text-red-500">*</span>
                    </span>
                    <select
                      value={filiereId}
                      onChange={(e) => {
                        setFiliereId(e.target.value);
                        setNiveauId('');
                        setSectionId('');
                      }}
                      disabled={!formationType}
                      className={`w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-white ${
                        !formationType ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : 'text-gray-700'
                      }`}
                      required
                    >
                      <option value="">Sélectionner la filière...</option>
                      {filteredFilieres.map((f) => (
                        <option key={f.id_filiere} value={f.id_filiere}>
                          {f.code} - {f.nom}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Niveau d'Étude <span className="text-red-500">*</span>
                    </span>
                    <select
                      value={niveauId}
                      onChange={(e) => setNiveauId(e.target.value)}
                      disabled={!formationType || !filiereId}
                      className={`w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-white ${
                        (!formationType || !filiereId) ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : 'text-gray-700'
                      }`}
                      required
                    >
                      <option value="">Sélectionner le niveau...</option>
                      {filteredNiveaux.map((n) => (
                        <option key={n.id_niveau} value={n.id_niveau}>
                          {n.nom} ({n.code})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Semestre Concerné <span className="text-red-500">*</span>
                    </span>
                    <select
                      value={semestre}
                      onChange={(e) => setSemestre(e.target.value)}
                      disabled={!niveauId}
                      className={`w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-white ${
                        !niveauId ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : 'text-gray-700'
                      }`}
                      required
                    >
                      <option value="">
                        {!niveauId ? "Sélectionner d'abord le niveau..." : "Sélectionner le semestre..."}
                      </option>
                      {allowedSemesters.map((sem) => (
                        <option key={sem} value={sem}>
                          Semestre {sem.replace('S', '')} ({sem})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="hidden">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Section Associée (Optionnel)
                    </span>
                    <select
                      value={sectionId}
                      onChange={(e) => setSectionId(e.target.value)}
                      className={`w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-white ${
                        (!filiereId || !niveauId || !anneeId) ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : 'text-gray-700'
                      }`}
                      disabled={!filiereId || !niveauId || !anneeId}
                    >
                      <option value="">
                        {!filiereId || !niveauId || !anneeId 
                          ? 'Veuillez d\'abord choisir une filière, un niveau et une année' 
                          : sections.length === 0 
                          ? 'Aucune section configurée' 
                          : 'Choisir la section...'}
                      </option>
                      {sections.map((sec) => (
                        <option key={sec.id_section} value={String(sec.id_section)}>
                          Section {sec.numero} (Capacité: {sec.capacite_max || 'illimitée'})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="hidden">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Année Universitaire <span className="text-xs text-indigo-500 font-normal">(auto)</span>
                    </span>
                    <select
                      value={anneeId}
                      disabled
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none bg-gray-50 text-gray-700 cursor-not-allowed"
                      required
                    >
                      <option value="">Sélectionner l'année...</option>
                      {academicYears.map((y) => (
                        <option key={y.id_annee} value={String(y.id_annee)}>
                          {y.libelle} {y.est_active ? '(Active)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Date de la séance <span className="text-red-500">*</span>
                    </span>
                    <input
                      type="date"
                      value={dateDeliberation}
                      onChange={(e) => setDateDeliberation(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-white text-gray-700"
                      required
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Step 2: PV Entry and notes review */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 flex gap-3">
                  <FileCheck size={20} className="text-indigo-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">Procès-verbal de délibération</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Rédigez ou collez le compte rendu officiel de la délibération. Ce procès-verbal est joint à la séance validée.
                    </p>
                  </div>
                </div>

                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
                    Texte officiel du PV
                  </span>
                  <textarea
                    rows={8}
                    value={pvContenu}
                    onChange={(e) => setPvContenu(e.target.value)}
                    placeholder="Saisissez les conclusions, décisions importantes ou observations clés de la délibération..."
                    className="w-full rounded-xl border border-gray-200 p-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-white"
                  />
                </label>

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900">Classement avant création de la session</h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Consultez et corrigez les notes saisies avant de créer officiellement la délibération. Seuil de validation: {getNotesReviewThreshold()}/20.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={loadCreateNotesPreview}
                      disabled={loadingCreateNotesPreview}
                      className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                    >
                      {loadingCreateNotesPreview ? <Loader2 size={14} className="animate-spin" /> : <FileCheck size={14} />}
                      Actualiser les notes
                    </button>
                  </div>

                  {loadingCreateNotesPreview ? (
                    <div className="border border-gray-100 rounded-2xl p-6 flex items-center justify-center gap-2 text-sm text-gray-500">
                      <Loader2 size={18} className="animate-spin text-indigo-600" />
                      Chargement des notes des étudiants...
                    </div>
                  ) : createNotesPreviewError ? (
                    <div className="border border-red-100 bg-red-50/60 text-red-700 rounded-2xl p-4 text-sm flex items-start gap-2">
                      <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
                      <span>{createNotesPreviewError}</span>
                    </div>
                  ) : createNotesPreview ? (
                    <div className="border border-gray-100 rounded-2xl overflow-hidden">
                      <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-900">
                          {createNotesPreview.totalStudents} étudiant{createNotesPreview.totalStudents > 1 ? 's' : ''} classé{createNotesPreview.totalStudents > 1 ? 's' : ''}
                        </span>
                        <span className="text-xs text-gray-500">
                          {createNotesPreview.data.length} non validé{createNotesPreview.data.length > 1 ? 's' : ''} éligible{createNotesPreview.data.length > 1 ? 's' : ''} à la décision DP après création
                        </span>
                      </div>
                      {getCreatePreviewStudents().length === 0 ? (
                        <div className="p-6 text-sm text-gray-500 text-center">
                          Aucun étudiant trouvé pour cette année, filière, niveau et semestre.
                        </div>
                      ) : (
                        renderDeliberationMatrix(createNotesPreview, 'create', false)
                      )}
                    </div>
                  ) : (
                    <div className="border border-amber-100 bg-amber-50 text-amber-700 rounded-2xl p-4 text-sm">
                      Sélectionnez l'année, la filière, le niveau et le semestre pour afficher les notes avant création.
                    </div>
                  )}

                  {createNotesPreview && getCreateReviewBlockReason() ? (
                    <div className="border border-amber-100 bg-amber-50/80 text-amber-800 rounded-2xl p-4 text-sm flex items-start gap-2">
                      <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-semibold">Création bloquée pour éviter une délibération vide.</p>
                        <p className="mt-1">{getCreateReviewBlockReason()}</p>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/50 p-4 text-sm text-red-700 shadow-sm">
                <AlertCircle size={18} className="mt-0.5 text-red-600 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Form footer Wizard Actions */}
            <div className="mt-8 pt-5 border-t border-gray-100 flex items-center justify-between gap-3">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                >
                  <ArrowLeft size={16} /> Étape précédente
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Annuler
                </button>
              )}

              {step < 2 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-100"
                >
                  Suivant <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || Boolean(getCreateReviewBlockReason())}
                  title={getCreateReviewBlockReason() || undefined}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 disabled:bg-indigo-400 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-100"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="animate-spin" size={16} /> Enregistrement...
                    </>
                  ) : (
                    <>
                      <Check size={18} /> Créer la session de délibération
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Details Modal */}
      {detailsModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setDetailsModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-[96vw] max-h-[92vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-2.5">
                <Scale className="text-indigo-600" size={20} />
                <h3 className="font-bold text-gray-900 text-base">Détails de la Délibération</h3>
              </div>
              <div className="flex items-center gap-2">
                {selectedDelib && !editingDeliberation ? (
                  <button
                    type="button"
                    onClick={() => setEditingDeliberation(true)}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    <Edit3 size={14} />
                    Modifier la délibération
                  </button>
                ) : null}
                <button
                  onClick={() => setDetailsModalOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Fermer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {loadingDetails ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <Loader2 className="animate-spin text-indigo-600 mb-2" size={28} />
                  <span className="text-sm text-gray-400">Chargement des détails...</span>
                </div>
              ) : selectedDelib ? (
                <>
                  {/* Grid Summary */}
                  <div className="grid grid-cols-2 gap-4 bg-gray-50 border border-gray-100 p-4 rounded-2xl text-sm">
                    <div>
                      <span className="text-gray-400 block text-xs font-semibold uppercase tracking-wider mb-0.5">Filière</span>
                      <span className="font-semibold text-gray-900">{selectedDelib.filiere?.nom}</span>
                      <span className="block text-xs font-semibold text-indigo-600 font-mono mt-0.5">{selectedDelib.filiere?.code}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-xs font-semibold uppercase tracking-wider mb-0.5">Niveau d'étude</span>
                      <span className="font-semibold text-gray-900">{selectedDelib.niveau?.nom || 'Non spécifié'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-xs font-semibold uppercase tracking-wider mb-0.5">Année universitaire</span>
                      <span className="font-semibold text-gray-900">{selectedDelib.annee?.libelle}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-xs font-semibold uppercase tracking-wider mb-0.5">Semestre</span>
                      <span className="font-semibold text-indigo-700 font-mono">{selectedDelib.semestre}</span>
                    </div>
                    <div className="col-span-2 border-t border-gray-100 pt-3 flex items-center justify-between">
                      <div>
                        <span className="text-gray-400 block text-xs font-semibold uppercase tracking-wider mb-0.5">Date de délibération</span>
                        {editingDeliberation ? (
                          <input
                            type="date"
                            value={editDeliberationDate}
                            onChange={(event) => setEditDeliberationDate(event.target.value)}
                            className="mt-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                          />
                        ) : (
                          <span className="font-medium text-gray-900">
                            {selectedDelib.date_deliberation
                              ? new Date(selectedDelib.date_deliberation).toLocaleDateString('fr-FR', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric'
                                })
                              : 'Non renseignée'}
                          </span>
                        )}
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        selectedDelib.est_validee 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                          : 'bg-amber-50 text-amber-700 border border-amber-100'
                      }`}>
                        {selectedDelib.est_validee ? 'Séance Validée' : 'En attente'}
                      </span>
                    </div>
                  </div>

                  {/* PV content */}
                  <div className="space-y-2 pt-2">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                      <FileText size={14} className="text-indigo-600" />
                      Procès-Verbal de séance
                    </h4>
                    {editingDeliberation ? (
                      <textarea
                        rows={5}
                        value={editDeliberationPv}
                        onChange={(event) => setEditDeliberationPv(event.target.value)}
                        placeholder="Observations et conclusions de la délibération..."
                        className="w-full rounded-xl border border-gray-200 bg-white p-3.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                    ) : (
                      <div className="bg-gray-50/50 border border-gray-100 p-4 rounded-2xl text-sm text-gray-700 whitespace-pre-wrap leading-relaxed italic max-h-[200px] overflow-y-auto">
                        {selectedDelib.pv_contenu || 'Aucun PV de délibération enregistré pour cette séance.'}
                      </div>
                    )}
                    {editingDeliberation ? (
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDeliberation(false);
                            setEditDeliberationDate(selectedDelib.date_deliberation ? String(selectedDelib.date_deliberation).slice(0, 10) : '');
                            setEditDeliberationPv(selectedDelib.pv_contenu || '');
                          }}
                          className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200"
                        >
                          Annuler
                        </button>
                        <button
                          type="button"
                          onClick={saveDeliberationDetails}
                          disabled={savingDeliberation}
                          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {savingDeliberation ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                          Enregistrer
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {notesReview ? (
                    <div className="space-y-3 pt-2">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Feuille de délibération</h4>
                          <p className="mt-1 text-xs text-gray-500">
                            Les moyennes des modules sont calculées depuis les notes saisies. Utilisez le crayon d'un module pour consulter ou corriger ses notes.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={exportNotesReviewPdf}
                            disabled={!getReviewStudentsForExport().length}
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                          >
                            <Download size={14} />
                            Exporter le PV en PDF
                          </button>
                        </div>
                      </div>
                      <div className="overflow-hidden rounded-xl border border-gray-200">
                        {renderDeliberationMatrix(notesReview, 'details', true)}
                      </div>
                    </div>
                  ) : null}

                  {/* Result history */}
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock size={14} className="text-indigo-600" />
                      Historique des décisions
                    </h4>

                    {(!selectedDelib.resultats || selectedDelib.resultats.length === 0) ? (
                      <div className="border border-gray-100 bg-gray-50 rounded-2xl p-4 text-sm text-gray-500">
                        Aucune décision de résultat enregistrée pour cette délibération.
                      </div>
                    ) : (
                      <div className="border border-gray-100 rounded-2xl overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-400 border-b border-gray-100">
                              <tr>
                                <th className="px-4 py-3 text-left font-bold">Étudiant</th>
                                <th className="px-4 py-3 text-left font-bold">Décision</th>
                                <th className="px-4 py-3 text-left font-bold">Moyenne officielle</th>
                                <th className="px-4 py-3 text-left font-bold">Type</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {selectedDelib.resultats.map((resultat: any) => {
                                const average = resultat.moyenne_annuelle ?? resultat.moyenne_s1 ?? resultat.moyenne_s2;
                                return (
                                  <tr key={resultat.id_resultat} className="hover:bg-gray-50/40">
                                    <td className="px-4 py-3 font-semibold text-gray-900">
                                      {`${resultat.etudiant?.personne?.prenom || ''} ${resultat.etudiant?.personne?.nom || ''}`.trim() || `Étudiant #${resultat.etudiant_id}`}
                                    </td>
                                    <td className="px-4 py-3">
                                      <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold ${
                                        resultat.decision === 'VALIDE'
                                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                          : 'bg-gray-100 text-gray-700 border border-gray-200'
                                      }`}>
                                        {resultat.decision}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 font-bold text-gray-900">
                                      {formatAverage(average)}
                                    </td>
                                    <td className="px-4 py-3 text-xs text-gray-500">
                                      {resultat.est_compense ? `Validation DP à ${formatAverage(average)}` : 'Note maintenue'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-center py-6 text-red-500 font-medium">
                  Impossible de charger les détails de cette délibération.
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-end bg-gray-50/30">
              <button
                onClick={() => setDetailsModalOpen(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-xl transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
