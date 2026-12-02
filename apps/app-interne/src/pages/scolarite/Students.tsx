import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Plus,
  MoreVertical,
  UserCircle,
  Mail,
  Phone,
  School,
  Calendar,
  Loader2,
  X,
  BookOpen,
  FileText,
  AlertCircle,
  MapPin,
  Check,
  User,
  Key,
  Layers,
  ChevronRight
} from 'lucide-react';
import { api, resolveApiFileUrl } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { detectAcademicYear } from '../../lib/academicYear';
import styles from './Students.module.css';

const formationTypeOptions = [
  { value: 'PREPA', label: 'Classe préparatoire' },
  { value: 'LICENCE', label: 'Licence' },
  { value: 'MASTER', label: 'Master' },
  { value: 'CYCLE_INGENIEUR', label: 'Cycle ingénieur' },
];

const bac2DiplomaTypes = ['DUT', 'BTS', 'DTS', 'DEUG', 'DEUST', 'AUTRE'];
const bac3DiplomaTypes = ['Licence', 'Bachelor'];
const bacTypes = [
  'Sciences Mathématiques A',
  'Sciences Mathématiques B',
  'Sciences Physiques',
  'Sciences de la Vie et de la Terre',
  'Sciences Agronomiques',
  'Sciences et Technologies Électriques',
  'Sciences et Technologies Mécaniques',
  'Sciences Économiques',
  'Sciences de Gestion Comptable',
  'Lettres',
  'Sciences Humaines',
  'Arts Appliqués',
  'Bac Professionnel',
  'AUTRE',
];
const parseOptionalNote = (value?: string) => value ? Number(value.replace(',', '.')) : undefined;

const getFormationTypeLabel = (type?: string) => {
  return formationTypeOptions.find((option) => option.value === type)?.label || type || 'Type non spécifié';
};

const getDurationForFiliereType = (type?: string) => {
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

const getLevelOrder = (level: any) => {
  const source = `${level?.code || ''} ${level?.nom || ''}`.toLowerCase();
  const directMatch = source.match(/(?:an|annee|année|n|niveau)\s*([1-6])/i);
  if (directMatch) return Number(directMatch[1]);
  if (source.includes('prem')) return 1;
  if (source.includes('deux')) return 2;
  if (source.includes('trois') || source.includes('3')) return 3;
  return Number.MAX_SAFE_INTEGER;
};

const normalizeAcademicText = (value?: string) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const niveauMatchesFiliereType = (niveau: any, type?: string) => {
  if (!type) return true;

  const label = normalizeAcademicText(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const keywordMap: Record<string, string[]> = {
    PREPA: ['prepa', 'preparatoire', 'classe preparatoire'],
    LICENCE: ['licence'],
    MASTER: ['master'],
    CYCLE_INGENIEUR: ['ingenieur', 'engineering'],
  };
  const hasCycleKeyword = (keywordMap[type] || []).some((keyword) => label.includes(keyword));

  if (hasCycleKeyword) return true;

  const mentionsOtherCycle =
    ['prepa', 'preparatoire', 'licence', 'master', 'ingenieur'].some((keyword) => label.includes(keyword));
  if (mentionsOtherCycle) return false;

  return getLevelOrder(niveau) <= getDurationForFiliereType(type);
};

const StudentsPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [students, setStudents] = useState<any[]>([]);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [customBacSerie, setCustomBacSerie] = useState('');

  // Dropdown lists
  const [campuses, setCampuses] = useState<any[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [niveaux, setNiveaux] = useState<any[]>([]);

  // Interactive top filters state
  const [selectedFiliere, setSelectedFiliere] = useState<string>('');
  const [selectedNiveau, setSelectedNiveau] = useState<string>('');
  const [selectedSection, setSelectedSection] = useState<string>('');
  const [sections, setSections] = useState<any[]>([]);
  const [listYearId, setListYearId] = useState('');

  // Form state (Manual Addition)
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '', // treated as email personnel
    password: '',
    document_type: 'CNI',
    cin: '',
    passeport: '',
    date_naissance: '',
    nationalite: 'Marocaine',
    sexe: '', // 'M' or 'F'
    telephone: '',
    adresse: '',
    code_apogee: '',
    code_massar: '',
    campus_id: '',
    filiere_type: '',
    filiere_id: '',
    niveau_id: '',
    dernier_diplome: '',
    bac2_diploma_type: '',
    bac2_field: '',
    bac3_diploma_type: '',
    bac3_field: '',
    notes_s1: '',
    notes_s2: '',
    notes_s3: '',
    notes_s4: '',
    notes_s5: '',
    notes_s6: '',
    bac_serie: '',
    bac_annee: '',
    bac_mention: '',
    bac_note: '',
    bourse_active: false,
    taux_bourse: '',
  });

  // Success credentials modal state
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    emailAcademique: string;
    motDePasse: string;
    nomComplet: string;
  } | null>(null);

  // Consultation Drawer State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [studentDetail, setStudentDetail] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'dossiers' | 'inscriptions' | 'notes' | 'absences' | 'documents'>('profile');
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [detailYearId, setDetailYearId] = useState('');
  const [editingStudent, setEditingStudent] = useState<any | null>(null);
  const [editData, setEditData] = useState<any | null>(null);
  const [editError, setEditError] = useState('');

  const agentSchoolId = user?.ecole?.id || user?.ecole?.id_ecole || user?.ecole_id;
  const agentSchoolName = user?.ecole?.nom || 'Ma Scolarité';
  const agentCampusId = user?.ecole?.campus?.id_campus || user?.campus_id;
  const selectedFormFiliere = filieres.find((f: any) => String(f.id_filiere) === formData.filiere_id);
  const selectedFilterFiliere = filieres.find((f: any) => String(f.id_filiere) === selectedFiliere);
  const effectiveFiliereType = formData.filiere_type || selectedFormFiliere?.type || '';
  const filteredFilterNiveaux = selectedFilterFiliere?.type
    ? niveaux.filter((n: any) => niveauMatchesFiliereType(n, selectedFilterFiliere.type))
    : niveaux;
  const filteredFormFilieres = effectiveFiliereType
    ? filieres.filter((f: any) => f.type === effectiveFiliereType)
    : filieres;
  const filteredFormNiveaux = effectiveFiliereType
    ? niveaux.filter((n: any) => niveauMatchesFiliereType(n, effectiveFiliereType))
    : niveaux;
  const selectedDetailYear = academicYears.find((year: any) => String(year.id_annee) === detailYearId);
  const isDetailHistoricalYear = selectedDetailYear ? !selectedDetailYear.est_active : false;

  useEffect(() => {
    loadDropdowns();
  }, [agentSchoolId, agentCampusId]);

  useEffect(() => {
    if (selectedNiveau && !filteredFilterNiveaux.some((niveau: any) => String(niveau.id_niveau) === String(selectedNiveau))) {
      setSelectedNiveau('');
      setSelectedSection('');
    }
  }, [filteredFilterNiveaux, selectedNiveau]);

  // Load sections dynamically when filters change
  useEffect(() => {
    const fetchSections = async () => {
      try {
        const params: any = {};
        if (selectedFiliere) params.filiereId = parseInt(selectedFiliere);
        if (selectedNiveau) params.niveauId = parseInt(selectedNiveau);
        if (listYearId) params.anneeId = parseInt(listYearId);
        const secData = await api.getSections(params);
        setSections(Array.isArray(secData) ? secData : (secData.data || []));
      } catch (err) {
        console.error('Failed to load sections:', err);
      }
    };
    fetchSections();
  }, [selectedFiliere, selectedNiveau, listYearId]);

  // Refetch students when top-level filters change
  useEffect(() => {
    fetchData();
  }, [agentSchoolId, agentCampusId, selectedFiliere, selectedNiveau, selectedSection, listYearId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setListError('');
      if (!listYearId) {
        setStudents([]);
        return;
      }
      const params: any = {
        limit: 500,
      };
      if (agentSchoolId) params.ecoleId = Number(agentSchoolId);
      if (agentCampusId) params.campusId = Number(agentCampusId);
      params.anneeId = Number(listYearId);
      if (selectedFiliere) params.filiereId = parseInt(selectedFiliere);
      if (selectedNiveau) params.niveauId = parseInt(selectedNiveau);
      if (selectedSection) params.sectionId = parseInt(selectedSection);

      const data = await api.getEtudiants(params);
      setStudents(Array.isArray(data) ? data : (data.data || []));
    } catch (error) {
      console.error('Failed to fetch students:', error);
      setStudents([]);
      setListError("Impossible de charger les étudiants. Vérifiez la connexion API puis réessayez.");
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentAcademicHistory = async (id: number, yearId?: number) => {
    const [notesData, absencesData] = await Promise.all([
      api.getNotes(id, yearId ? { anneeId: yearId } : undefined).catch(() => []),
      api.getAbsences({
        etudiant_id: id,
        ...(yearId ? { anneeId: yearId } : {}),
        limit: 500,
      }).catch(() => []),
    ]);

    return {
      notes: Array.isArray(notesData) ? notesData : (notesData.data || []),
      absences: Array.isArray(absencesData) ? absencesData : (absencesData.data || []),
    };
  };

  const loadDropdowns = async () => {
    try {
      const [campusData, filiereData, niveauData, yearsData] = await Promise.all([
        api.getCampus().catch(() => []),
        api.getFilieres({ ecoleId: agentSchoolId }).catch(() => []),
        api.getNiveauxEtude().catch(() => []),
        api.getAnneesUniversitaires().catch(() => ({ data: [] })),
      ]);
      const campusList = Array.isArray(campusData) ? campusData : (campusData.data || []);
      const years = Array.isArray(yearsData) ? yearsData : (yearsData.data || []);
      const scopedCampus = agentCampusId ? campusList.filter((c: any) => Number(c.id_campus) === Number(agentCampusId)) : campusList;
      setCampuses(scopedCampus);
      setFilieres(Array.isArray(filiereData) ? filiereData : (filiereData.data || []));
      setNiveaux(Array.isArray(niveauData) ? niveauData : (niveauData.data || []));
      setAcademicYears(years);
      const detectedYearId = detectAcademicYear(years) || years[0]?.id_annee;
      if (detectedYearId) {
        setListYearId(String(detectedYearId));
        setDetailYearId(String(detectedYearId));
      }
      if (agentCampusId) {
        setFormData(prev => ({ ...prev, campus_id: String(agentCampusId) }));
      }
    } catch (err) {
      console.error('Failed to load dropdowns:', err);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const target = e.target;
    const { name } = target;
    const value = target instanceof HTMLInputElement && target.type === 'checkbox' ? target.checked : target.value;
    setFormData(prev => {
      if (name === 'bourse_active') {
        return { ...prev, bourse_active: Boolean(value), taux_bourse: value ? prev.taux_bourse : '' };
      }

      if (name === 'filiere_type') {
        return { ...prev, filiere_type: String(value), filiere_id: '', niveau_id: '' };
      }

      if (name === 'filiere_id') {
        const filiere = filieres.find((f: any) => String(f.id_filiere) === value);
        return { ...prev, filiere_id: String(value), filiere_type: filiere?.type || prev.filiere_type, niveau_id: '' };
      }

      if (name === 'document_type') {
        return { ...prev, document_type: String(value), cin: '', passeport: '' };
      }

      if (name === 'dernier_diplome') {
        return {
          ...prev,
          dernier_diplome: String(value),
          bac2_diploma_type: value === 'bac+2' ? prev.bac2_diploma_type : '',
          bac2_field: value === 'bac+2' ? prev.bac2_field : '',
          bac3_diploma_type: value === 'bac+3' ? prev.bac3_diploma_type : '',
          bac3_field: value === 'bac+3' ? prev.bac3_field : '',
          notes_s1: value === 'bac+2' || value === 'bac+3' ? prev.notes_s1 : '',
          notes_s2: value === 'bac+2' || value === 'bac+3' ? prev.notes_s2 : '',
          notes_s3: value === 'bac+2' || value === 'bac+3' ? prev.notes_s3 : '',
          notes_s4: value === 'bac+2' || value === 'bac+3' ? prev.notes_s4 : '',
          notes_s5: value === 'bac+3' ? prev.notes_s5 : '',
          notes_s6: value === 'bac+3' ? prev.notes_s6 : '',
        };
      }

      return { ...prev, [name]: value };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const scholarshipRate = formData.bourse_active ? Number(formData.taux_bourse.replace(',', '.')) : 0;
      if (formData.bourse_active && (!Number.isFinite(scholarshipRate) || scholarshipRate < 0 || scholarshipRate > 100)) {
        throw new Error('Veuillez saisir un taux de bourse entre 0 et 100%.');
      }

      const payload = {
        ...formData,
        bac_serie: formData.bac_serie === 'AUTRE' ? customBacSerie.trim() : formData.bac_serie,
        code_apogee: formData.code_apogee || `APG-${Date.now()}`,
        campus_id: parseInt(formData.campus_id),
        filiere_id: formData.filiere_id ? parseInt(formData.filiere_id) : undefined,
        niveau_id: formData.niveau_id ? parseInt(formData.niveau_id) : undefined,
        bac_annee: formData.bac_annee ? parseInt(formData.bac_annee) : undefined,
        bac_note: formData.bac_note ? Number(formData.bac_note.replace(',', '.')) : undefined,
        bac2_diploma_type: formData.dernier_diplome === 'bac+2' ? formData.bac2_diploma_type : undefined,
        bac2_field: formData.dernier_diplome === 'bac+2' ? formData.bac2_field : undefined,
        bac3_diploma_type: formData.dernier_diplome === 'bac+3' ? formData.bac3_diploma_type : undefined,
        bac3_field: formData.dernier_diplome === 'bac+3' ? formData.bac3_field : undefined,
        notes_s1: ['bac+2', 'bac+3'].includes(formData.dernier_diplome) ? parseOptionalNote(formData.notes_s1) : undefined,
        notes_s2: ['bac+2', 'bac+3'].includes(formData.dernier_diplome) ? parseOptionalNote(formData.notes_s2) : undefined,
        notes_s3: ['bac+2', 'bac+3'].includes(formData.dernier_diplome) ? parseOptionalNote(formData.notes_s3) : undefined,
        notes_s4: ['bac+2', 'bac+3'].includes(formData.dernier_diplome) ? parseOptionalNote(formData.notes_s4) : undefined,
        notes_s5: formData.dernier_diplome === 'bac+3' ? parseOptionalNote(formData.notes_s5) : undefined,
        notes_s6: formData.dernier_diplome === 'bac+3' ? parseOptionalNote(formData.notes_s6) : undefined,
        cin: formData.document_type === 'CNI' ? formData.cin : undefined,
        passeport: formData.document_type === 'PASSPORT' ? formData.passeport : undefined,
        demande_bourse: formData.bourse_active,
        decision_bourse: formData.bourse_active ? 'ATTRIBUEE' : undefined,
        taux_bourse: formData.bourse_active ? scholarshipRate : undefined,
      };

      const result = await api.createEtudiant(payload);

      // Save credentials for the success modal
      setCreatedCredentials({
        emailAcademique: result.email_academique,
        motDePasse: formData.password,
        nomComplet: `${formData.prenom} ${formData.nom}`,
      });

      setIsSuccessModalOpen(true);
      setIsModalOpen(false);
      setCustomBacSerie('');

      // Reset form
      setFormData({
        nom: '',
        prenom: '',
        email: '',
        password: '',
        document_type: 'CNI',
        cin: '',
        passeport: '',
        date_naissance: '',
        nationalite: 'Marocaine',
        sexe: '',
        telephone: '',
        adresse: '',
        code_apogee: '',
        code_massar: '',
        campus_id: agentCampusId ? String(agentCampusId) : '',
        filiere_type: '',
        filiere_id: '',
        niveau_id: '',
        dernier_diplome: '',
        bac2_diploma_type: '',
        bac2_field: '',
        bac3_diploma_type: '',
        bac3_field: '',
        notes_s1: '',
        notes_s2: '',
        notes_s3: '',
        notes_s4: '',
        notes_s5: '',
        notes_s6: '',
        bac_serie: '',
        bac_annee: '',
        bac_mention: '',
        bac_note: '',
        bourse_active: false,
        taux_bourse: '',
      });
      fetchData();
    } catch (err: any) {
      setError(err.message || "Erreur lors de l'inscription de l'étudiant");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConsultStudent = async (id: number) => {
    try {
      setDetailLoading(true);
      setIsDrawerOpen(true);
      setSelectedStudentId(id);
      setActiveTab('profile');
      const resolvedYearId = Number(detailYearId || detectAcademicYear(academicYears) || 0);
      const [data, history] = await Promise.all([
        api.getEtudiant(id),
        fetchStudentAcademicHistory(id, resolvedYearId || undefined),
      ]);
      setStudentDetail({ ...data, ...history });
    } catch (err) {
      console.error('Failed to fetch student details:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    if (!isDrawerOpen || !selectedStudentId || !detailYearId) return;
    const reloadHistory = async () => {
      try {
        const history = await fetchStudentAcademicHistory(selectedStudentId, Number(detailYearId));
        setStudentDetail((prev: any) => prev ? { ...prev, ...history } : prev);
      } catch (err) {
        console.error('Failed to fetch student academic history:', err);
      }
    };
    reloadHistory();
  }, [isDrawerOpen, selectedStudentId, detailYearId]);

  const openEditStudent = (student: any) => {
    const person = student.personne || {};
    const inscription = student.inscriptions?.[0] || {};
    const dossierEntries = person.candidat?.dossiers || [];
    const admittedEntry = dossierEntries
      .flatMap((dossier: any) => (dossier.voeux || []).map((voeu: any) => ({ voeu, dossier })))
      .find(({ voeu, dossier }: any) => voeu.statut === 'ADMIS' || dossier.statut === 'ADMIS');
    const admittedFiliere = student.admission_filiere || admittedEntry?.voeu?.filiere || {};
    const resolvedFiliere = inscription.filiere || admittedFiliere || {};
    const resolvedFiliereId = inscription.filiere_id || resolvedFiliere.id_filiere || '';
    const resolvedFiliereType = resolvedFiliere.type || '';
    const dateNaissance = person.date_naissance ? new Date(person.date_naissance).toISOString().slice(0, 10) : '';
    setEditingStudent(student);
    setEditError('');
    setEditData({
      nom: person.nom || '',
      prenom: person.prenom || '',
      email: person.email_personnel || '',
      telephone: person.telephone || '',
      adresse: person.adresse || '',
      sexe: person.sexe || '',
      date_naissance: dateNaissance,
      nationalite: person.nationalite || 'Marocaine',
      cin: person.cin || '',
      passeport: person.passeport || '',
      code_apogee: student.code_apogee || '',
      code_massar: student.code_massar || '',
      campus_id: String(student.campus_id || agentCampusId || ''),
      filiere_id: String(resolvedFiliereId || ''),
      filiere_type: resolvedFiliereType,
      niveau_id: String(inscription.niveau_id || ''),
      dernier_diplome: student.dernier_diplome || '',
      bac_serie: student.bac_serie || '',
      bac_annee: student.bac_annee ? String(student.bac_annee) : '',
      bac_mention: student.bac_mention || '',
      bac_note: student.bac_note ? String(student.bac_note) : '',
    });
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditData((prev: any) => {
      if (name === 'filiere_id') {
        const filiere = filieres.find((f: any) => String(f.id_filiere) === value);
        return { ...prev, filiere_id: value, filiere_type: filiere?.type || prev.filiere_type, niveau_id: '' };
      }
      if (name === 'filiere_type') {
        return { ...prev, filiere_type: value, filiere_id: '', niveau_id: '' };
      }
      return { ...prev, [name]: value };
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent || !editData) return;
    try {
      setSubmitting(true);
      setEditError('');
      await api.updateEtudiant(editingStudent.id_etudiant, {
        ...editData,
        campus_id: editData.campus_id ? Number(editData.campus_id) : undefined,
        filiere_id: editData.filiere_id ? Number(editData.filiere_id) : undefined,
        niveau_id: editData.niveau_id ? Number(editData.niveau_id) : undefined,
        bac_annee: editData.bac_annee ? Number(editData.bac_annee) : undefined,
        bac_note: editData.bac_note ? Number(String(editData.bac_note).replace(',', '.')) : undefined,
      });
      setEditingStudent(null);
      setEditData(null);
      await fetchData();
    } catch (err: any) {
      setEditError(err.message || "Erreur lors de la modification de l'etudiant.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredStudents = students.filter(student => {
    const fullName = `${student.personne?.nom || ''} ${student.personne?.prenom || ''}`.toLowerCase();
    const mockFullName = `${student.nom || ''}`.toLowerCase();
    const search = searchTerm.toLowerCase();
    return (
      fullName.includes(search) ||
      mockFullName.includes(search) ||
      (student.code_apogee || student.matricule || '').toLowerCase().includes(search)
    );
  });

  const resetFilters = () => {
    setSelectedFiliere('');
    setSelectedNiveau('');
    setSelectedSection('');
  };

  const selectedEditFiliere = filieres.find((f: any) => String(f.id_filiere) === String(editData?.filiere_id));
  const editEffectiveFiliereType = editData?.filiere_type || selectedEditFiliere?.type || '';
  const filteredEditFilieres = editEffectiveFiliereType
    ? filieres.filter((f: any) => f.type === editEffectiveFiliereType)
    : filieres;
  const filteredEditNiveaux = editEffectiveFiliereType
    ? niveaux.filter((n: any) => niveauMatchesFiliereType(n, editEffectiveFiliereType))
    : niveaux;

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement des étudiants...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerInfo}>
          <h1 className={styles.title}>Gestion des Étudiants</h1>
          <p className={styles.subtitle}>Consultez et gérez les dossiers de <strong>{agentSchoolName}</strong></p>
        </div>
        <button className={styles.addBtn} onClick={() => setIsModalOpen(true)}>
          <Plus size={20} />
          Inscrire Étudiant (Manuel)
        </button>
      </header>

      {/* TOP FILTERS */}
      <div className={styles.toolbar}>
        <div className={styles.searchWrapper}>
          <Search size={18} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Rechercher par nom, prénom ou code apogée..."
            className={styles.searchInput}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className={styles.filters}>
          <select
            className={styles.filterSelect}
            value={selectedFiliere}
            onChange={(e) => {
              setSelectedFiliere(e.target.value);
              setSelectedSection('');
            }}
          >
            <option value="">Toutes les Filières</option>
            {filieres.map((f: any) => (
              <option key={f.id_filiere} value={f.id_filiere}>{f.nom}</option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            value={selectedNiveau}
            onChange={(e) => {
              setSelectedNiveau(e.target.value);
              setSelectedSection('');
            }}
          >
            <option value="">Tous les Niveaux</option>
            {filteredFilterNiveaux.map((n: any) => (
              <option key={n.id_niveau} value={n.id_niveau}>{n.nom}</option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            disabled={!selectedFiliere && !selectedNiveau}
          >
            <option value="">Toutes les Sections</option>
            {sections.map((s: any) => (
              <option key={s.id_section} value={s.id_section}>Section {s.numero}</option>
            ))}
          </select>

          {(selectedFiliere || selectedNiveau || selectedSection) && (
            <button className={styles.cancelBtn} style={{ padding: '0.5rem 1rem' }} onClick={resetFilters}>
              Réinitialiser
            </button>
          )}
        </div>
      </div>

      {listError && (
        <div className={styles.errorAlert} style={{ marginBottom: '1rem' }}>
          {listError}
        </div>
      )}

      {/* TABLE */}
      <div className={styles.tableCard}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Étudiant</th>
              <th>Contact (Perso / Académique)</th>
              <th>Dernière Filière & Niveau</th>
              <th>Statut</th>
              <th>Consultation</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.length > 0 ? (
              filteredStudents.map((student) => {
                const sId = student.id_etudiant || student.id;
                const sName = student.personne ? `${student.personne.prenom} ${student.personne.nom}` : student.nom;
                const sAcademicEmail = student.personne?.email_academique || 'Non généré';
                const sPersonalEmail = student.personne?.email_personnel || student.email || 'N/A';
                const sPhone = student.personne?.telephone || student.telephone || 'N/A';
                const sFiliere = student.inscriptions?.[0]?.filiere?.nom || student.admission_filiere?.nom || 'Filière non spécifiée';
                const sLevel = student.inscriptions?.[0]?.niveau?.nom || 'N/A';
                const sStatus = student.inscriptions?.[0]?.status || student.admission_dossier?.statut || student.statut_dossier || 'ACTIVE';

                return (
                  <tr key={sId} style={{ cursor: 'pointer' }} onClick={() => handleConsultStudent(sId)}>
                    <td>
                      <div className={styles.studentInfo}>
                        <div className={styles.avatar}>
                          <UserCircle size={36} />
                        </div>
                        <div>
                          <p className={styles.studentName}>{sName}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className={styles.contactInfo}>
                        <p className={styles.contactItem} title="Email Académique"><Mail size={14} style={{ color: '#00599c' }} /> {sAcademicEmail}</p>
                        <p className={styles.contactItem} title="Email Personnel"><Mail size={14} /> {sPersonalEmail}</p>
                        <p className={styles.contactItem} title="Téléphone"><Phone size={14} /> {sPhone}</p>
                      </div>
                    </td>
                    <td>
                      <div className={styles.academicInfo}>
                        <p className={styles.schoolName}><School size={14} /> {sFiliere}</p>
                        <p className={styles.levelBadge}><Calendar size={14} /> {sLevel}</p>
                      </div>
                    </td>
                    <td>
                      <span className={`${styles.statusBadge} ${sStatus === 'ACTIVE' || sStatus === 'VALIDE' || sStatus === 'ADMIS' || sStatus === 'inscrit' ? styles.inscrit : styles.attente}`}>
                        {sStatus}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          className={styles.actionBtn}
                          title="Modifier les informations"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditStudent(student);
                          }}
                        >
                          <MoreVertical size={18} />
                        </button>
                        <button
                          className={styles.actionBtn}
                          title="Consulter le dossier"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleConsultStudent(sId);
                          }}
                        >
                          <ChevronRight size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className={styles.emptyTable}>Aucun étudiant trouvé pour ces filtres/écoles.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL AJOUT MANUEL */}
      {isModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContainer}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Inscrire un Étudiant (Manuel)</h3>
              <button className={styles.closeBtn} onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className={styles.modalBody}>
              {error && <div className={styles.errorAlert}>{error}</div>}

              <div className={styles.modalFormGrid}>
                <div className={styles.formSectionTitle}>Informations personnelles</div>

                {/* Nom */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Nom *</label>
                  <input
                    type="text"
                    name="nom"
                    required
                    className={styles.input}
                    value={formData.nom}
                    onChange={handleChange}
                  />
                </div>

                {/* Prénom */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Prénom *</label>
                  <input
                    type="text"
                    name="prenom"
                    required
                    className={styles.input}
                    value={formData.prenom}
                    onChange={handleChange}
                  />
                </div>

                {/* Sexe */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Sexe *</label>
                  <select
                    name="sexe"
                    required
                    className={styles.input}
                    value={formData.sexe}
                    onChange={handleChange}
                  >
                    <option value="">Sélectionner</option>
                    <option value="M">Masculin</option>
                    <option value="F">Féminin</option>
                  </select>
                </div>

                {/* Date Naissance */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Date de naissance *</label>
                  <input
                    type="date"
                    name="date_naissance"
                    required
                    className={styles.input}
                    value={formData.date_naissance}
                    onChange={handleChange}
                  />
                </div>

                {/* Nationalité */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Nationalité *</label>
                  <input
                    type="text"
                    name="nationalite"
                    required
                    className={styles.input}
                    value={formData.nationalite}
                    onChange={handleChange}
                  />
                </div>

                {/* Type document */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Document d'identification *</label>
                  <select
                    name="document_type"
                    required
                    className={styles.input}
                    value={formData.document_type}
                    onChange={handleChange}
                  >
                    <option value="CNI">CNI</option>
                    <option value="PASSPORT">Passeport</option>
                  </select>
                </div>

                {formData.document_type === 'CNI' ? (
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Numéro CNI *</label>
                    <input
                      type="text"
                      name="cin"
                      required
                      className={styles.input}
                      value={formData.cin}
                      onChange={handleChange}
                    />
                  </div>
                ) : (
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Numéro passeport *</label>
                    <input
                      type="text"
                      name="passeport"
                      required
                      className={styles.input}
                      value={formData.passeport}
                      onChange={handleChange}
                    />
                  </div>
                )}

                {/* CNE / Code Massar */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>CNE / Code Massar *</label>
                  <input
                    type="text"
                    name="code_massar"
                    required
                    className={styles.input}
                    value={formData.code_massar}
                    onChange={handleChange}
                  />
                </div>

                {/* Téléphone */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Téléphone *</label>
                  <input
                    type="tel"
                    name="telephone"
                    required
                    className={styles.input}
                    value={formData.telephone}
                    onChange={handleChange}
                  />
                </div>

                {/* Email personnel */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Email personnel *</label>
                  <input
                    type="email"
                    name="email"
                    required
                    className={styles.input}
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>

                {/* Password */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Mot de passe temporaire *</label>
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={6}
                    className={styles.input}
                    value={formData.password}
                    onChange={handleChange}
                  />
                </div>

                {/* Adresse */}
                <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                  <label className={styles.label}>Adresse de résidence *</label>
                  <input
                    type="text"
                    name="adresse"
                    required
                    className={styles.input}
                    value={formData.adresse}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.formSectionTitle}>Cursus et inscription</div>

                {/* Dernier diplôme */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Dernier diplôme *</label>
                  <select
                    name="dernier_diplome"
                    required
                    className={styles.input}
                    value={formData.dernier_diplome}
                    onChange={handleChange}
                  >
                    <option value="">Sélectionner</option>
                    <option value="bac">Baccalauréat</option>
                    <option value="bac+2">Bac+2</option>
                    <option value="bac+3">Bac+3</option>
                    <option value="autre">Autre</option>
                  </select>
                </div>

                {formData.dernier_diplome === 'bac+2' && (
                  <>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Type Bac+2 *</label>
                      <select
                        name="bac2_diploma_type"
                        required
                        className={styles.input}
                        value={formData.bac2_diploma_type}
                        onChange={handleChange}
                      >
                        <option value="">Selectionner le type</option>
                        {bac2DiplomaTypes.map((type) => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Filiere du diplome Bac+2 *</label>
                      <input
                        type="text"
                        name="bac2_field"
                        required
                        className={styles.input}
                        placeholder="Ex: Genie informatique"
                        value={formData.bac2_field}
                        onChange={handleChange}
                      />
                    </div>

                    {['notes_s1', 'notes_s2', 'notes_s3', 'notes_s4'].map((field, index) => (
                      <div className={styles.formGroup} key={field}>
                        <label className={styles.label}>Note S{index + 1} /20 *</label>
                        <input
                          type="number"
                          name={field}
                          min="0"
                          max="20"
                          step="0.01"
                          required
                          className={styles.input}
                          value={(formData as any)[field]}
                          onChange={handleChange}
                        />
                      </div>
                    ))}
                  </>
                )}

                {formData.dernier_diplome === 'bac+3' && (
                  <>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Type Bac+3 *</label>
                      <select
                        name="bac3_diploma_type"
                        required
                        className={styles.input}
                        value={formData.bac3_diploma_type}
                        onChange={handleChange}
                      >
                        <option value="">Selectionner le type</option>
                        {bac3DiplomaTypes.map((type) => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Filiere du diplome Bac+3 *</label>
                      <input
                        type="text"
                        name="bac3_field"
                        required
                        className={styles.input}
                        placeholder="Ex: Biologie, informatique, gestion..."
                        value={formData.bac3_field}
                        onChange={handleChange}
                      />
                    </div>

                    {['notes_s1', 'notes_s2', 'notes_s3', 'notes_s4', 'notes_s5', 'notes_s6'].map((field, index) => (
                      <div className={styles.formGroup} key={field}>
                        <label className={styles.label}>Note S{index + 1} /20 *</label>
                        <input
                          type="number"
                          name={field}
                          min="0"
                          max="20"
                          step="0.01"
                          required
                          className={styles.input}
                          value={(formData as any)[field]}
                          onChange={handleChange}
                        />
                      </div>
                    ))}
                  </>
                )}

                {/* Bac serie */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Type / série du Bac *</label>
                  <select
                    name="bac_serie"
                    required
                    className={styles.input}
                    value={formData.bac_serie}
                    onChange={handleChange}
                  >
                    <option value="">Sélectionner le type du Bac</option>
                    {bacTypes.map((type) => (
                      <option key={type} value={type}>
                        {type === 'AUTRE' ? 'Autre / étranger' : type}
                      </option>
                    ))}
                  </select>
                  {formData.bac_serie === 'AUTRE' && (
                    <input
                      type="text"
                      required
                      className={styles.input}
                      placeholder="Précisez le type de baccalauréat"
                      value={customBacSerie}
                      onChange={(event) => setCustomBacSerie(event.target.value)}
                    />
                  )}
                </div>

                {/* Bac année */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Année du Bac *</label>
                  <input
                    type="number"
                    name="bac_annee"
                    min="1980"
                    max="2100"
                    required
                    className={styles.input}
                    value={formData.bac_annee}
                    onChange={handleChange}
                  />
                </div>

                {/* Bac mention */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Mention du Bac</label>
                  <input
                    type="text"
                    name="bac_mention"
                    className={styles.input}
                    value={formData.bac_mention}
                    onChange={handleChange}
                  />
                </div>

                {/* Bac note */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Note totale du Bac /20 *</label>
                  <input
                    type="number"
                    name="bac_note"
                    min="0"
                    max="20"
                    step="0.01"
                    required
                    className={styles.input}
                    value={formData.bac_note}
                    onChange={handleChange}
                  />
                </div>

                {/* Campus Selector */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Campus *</label>
                  <select
                    name="campus_id"
                    required
                    className={styles.input}
                    value={formData.campus_id}
                    onChange={handleChange}
                  >
                    <option value="">Sélectionner un campus</option>
                    {campuses.map((c: any) => (
                      <option key={c.id_campus} value={c.id_campus}>{c.nom}</option>
                    ))}
                  </select>
                </div>

                {/* Type Filière Selector */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Type de filière *</label>
                  <select
                    name="filiere_type"
                    required
                    className={styles.input}
                    value={formData.filiere_type}
                    onChange={handleChange}
                  >
                    <option value="">Sélectionner le type</option>
                    {formationTypeOptions.map((type) => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>

                {/* Filière Selector */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Filière d'inscription *</label>
                  <select
                    name="filiere_id"
                    required
                    className={styles.input}
                    value={formData.filiere_id}
                    onChange={handleChange}
                  >
                    <option value="">Sélectionner la filière</option>
                    {filteredFormFilieres.map((f: any) => (
                      <option key={f.id_filiere} value={f.id_filiere}>
                        {f.nom} - {getFormationTypeLabel(f.type)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Niveau Selector */}
                <div className={styles.formGroup}>
                  <label className={styles.label}>Niveau d'Étude *</label>
                  <select
                    name="niveau_id"
                    required
                    className={styles.input}
                    value={formData.niveau_id}
                    onChange={handleChange}
                  >
                    <option value="">Sélectionner le niveau d'étude</option>
                    {filteredFormNiveaux.map((n: any) => (
                      <option key={n.id_niveau} value={n.id_niveau}>{n.nom}</option>
                    ))}
                  </select>
                </div>

                <div className={styles.formSectionTitle}>Bourse et exonération</div>

                <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                  <label className={styles.label}>Bourse attribuée</label>
                  <label className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      name="bourse_active"
                      checked={formData.bourse_active}
                      onChange={handleChange}
                      className="h-4 w-4"
                    />
                    Appliquer une bourse à cet étudiant et la synchroniser avec la finance.
                  </label>
                </div>

                {formData.bourse_active && (
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Taux de bourse (%) *</label>
                    <input
                      type="number"
                      name="taux_bourse"
                      min="0"
                      max="100"
                      step="0.01"
                      required
                      className={styles.input}
                      value={formData.taux_bourse}
                      onChange={handleChange}
                    />
                  </div>
                )}
              </div>

              <div className={styles.modalActions}>
                <button type="button" className={styles.cancelBtn} onClick={() => setIsModalOpen(false)}>
                  Annuler
                </button>
                <button type="submit" className={styles.submitBtn} disabled={submitting}>
                  {submitting && <Loader2 size={16} className={styles.spinner} />}
                  Enregistrer & Générer Email Académique
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingStudent && editData && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContainer}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Modifier les informations de l'etudiant</h3>
              <button className={styles.closeBtn} onClick={() => setEditingStudent(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className={styles.modalBody}>
              {editError && <div className={styles.errorAlert}>{editError}</div>}

              <div className={styles.modalFormGrid}>
                <div className={styles.formSectionTitle}>Informations personnelles</div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Nom</label>
                  <input name="nom" className={styles.input} value={editData.nom} onChange={handleEditChange} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Prenom</label>
                  <input name="prenom" className={styles.input} value={editData.prenom} onChange={handleEditChange} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Email personnel</label>
                  <input type="email" name="email" className={styles.input} value={editData.email} onChange={handleEditChange} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Telephone</label>
                  <input name="telephone" className={styles.input} value={editData.telephone} onChange={handleEditChange} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Date de naissance</label>
                  <input type="date" name="date_naissance" className={styles.input} value={editData.date_naissance} onChange={handleEditChange} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Sexe</label>
                  <select name="sexe" className={styles.input} value={editData.sexe} onChange={handleEditChange}>
                    <option value="">Selectionner</option>
                    <option value="M">Masculin</option>
                    <option value="F">Feminin</option>
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>CNI</label>
                  <input name="cin" className={styles.input} value={editData.cin} onChange={handleEditChange} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Passeport</label>
                  <input name="passeport" className={styles.input} value={editData.passeport} onChange={handleEditChange} />
                </div>
                <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                  <label className={styles.label}>Adresse</label>
                  <input name="adresse" className={styles.input} value={editData.adresse} onChange={handleEditChange} />
                </div>

                <div className={styles.formSectionTitle}>Informations academiques</div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Code Massar</label>
                  <input name="code_massar" className={styles.input} value={editData.code_massar} onChange={handleEditChange} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Campus</label>
                  <select name="campus_id" className={styles.input} value={editData.campus_id} onChange={handleEditChange}>
                    <option value="">Selectionner</option>
                    {campuses.map((c: any) => <option key={c.id_campus} value={c.id_campus}>{c.nom}</option>)}
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Type de filiere</label>
                  <select name="filiere_type" className={styles.input} value={editData.filiere_type} onChange={handleEditChange}>
                    <option value="">Selectionner</option>
                    {formationTypeOptions.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Filiere</label>
                  <select name="filiere_id" className={styles.input} value={editData.filiere_id} onChange={handleEditChange}>
                    <option value="">Selectionner</option>
                    {filteredEditFilieres.map((f: any) => <option key={f.id_filiere} value={f.id_filiere}>{f.nom}</option>)}
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Niveau</label>
                  <select name="niveau_id" className={styles.input} value={editData.niveau_id} onChange={handleEditChange}>
                    <option value="">Selectionner</option>
                    {filteredEditNiveaux.map((n: any) => <option key={n.id_niveau} value={n.id_niveau}>{n.nom}</option>)}
                  </select>
                </div>
              </div>

              <div className={styles.modalActions}>
                <button type="button" className={styles.cancelBtn} onClick={() => setEditingStudent(null)}>
                  Annuler
                </button>
                <button type="submit" className={styles.submitBtn} disabled={submitting}>
                  {submitting && <Loader2 size={16} className={styles.spinner} />}
                  Enregistrer les modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GLASSMORPHIC SUCCESS CREDENTIALS MODAL */}
      {isSuccessModalOpen && createdCredentials && (
        <div className={styles.modalOverlay}>
          <div className={styles.successModal}>
            <div className={styles.successHeader}>
              <div className={styles.successIcon} style={{ display: 'inline-flex', padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: '50%' }}>
                <Check size={40} />
              </div>
              <h3 className={styles.successTitle}>Inscription Réussie !</h3>
              <p className={styles.successSubtitle}>Le dossier de l'étudiant a été enregistré et ses accès académiques ont été générés.</p>
            </div>

            <div className={styles.credentialCard}>
              <div className={styles.credRow}>
                <span className={styles.credLabel}>Nom Complet</span>
                <span className={styles.credValue}>{createdCredentials.nomComplet}</span>
              </div>
              <div className={styles.credRow}>
                <span className={styles.credLabel}>Email Académique</span>
                <span className={styles.credValue} style={{ color: '#00599c' }}>{createdCredentials.emailAcademique}</span>
              </div>
              <div className={styles.credRow}>
                <span className={styles.credLabel}>Mot de passe temporaire</span>
                <span className={styles.credValue} style={{ fontFamily: 'monospace' }}>{createdCredentials.motDePasse}</span>
              </div>
            </div>

            <button
              className={styles.successCloseBtn}
              onClick={() => {
                setIsSuccessModalOpen(false);
                setCreatedCredentials(null);
              }}
            >
              Fermer & Actualiser
            </button>
          </div>
        </div>
      )}

      {/* DETAILED CONSULTATION DRAWER */}
      {isDrawerOpen && (
        <div className={styles.drawerOverlay} onClick={() => setIsDrawerOpen(false)}>
          <div className={styles.drawerContainer} onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerHeader}>
              <h3 className={styles.title} style={{ margin: 0, fontSize: '1.25rem' }}>Dossier Universitaire</h3>
              <button className={styles.closeBtn} onClick={() => setIsDrawerOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div className={styles.drawerBody}>
              {detailLoading ? (
                <div className={styles.loadingContainer}>
                  <Loader2 className={styles.spinner} />
                  <p>Chargement des détails de l'étudiant...</p>
                </div>
              ) : studentDetail ? (
                <>
                  {/* Profile Summary Card */}
                  <div className={styles.drawerProfile}>
                    <div className={styles.drawerAvatar}>
                      <UserCircle size={64} style={{ color: '#00599c' }} />
                    </div>
                    <div className={styles.drawerIdentity}>
                      <h4 className={styles.drawerName}>
                        {studentDetail.personne?.prenom} {studentDetail.personne?.nom}
                      </h4>
<div className={styles.drawerMeta}>
                        <span className={styles.metaBadge}><Mail size={14} /> {studentDetail.personne?.email_academique}</span>
                        <span className={styles.metaBadge}><MapPin size={14} /> {studentDetail.campus?.nom} ({studentDetail.campus?.ville})</span>
                      </div>
                    </div>
                  </div>

                  {/* Tabs Structure */}
                  <div className={styles.tabsContainer}>
                    <div className={styles.tabsHeader}>
                      <button
                        className={`${styles.tabBtn} ${activeTab === 'profile' ? styles.activeTabBtn : ''}`}
                        onClick={() => setActiveTab('profile')}
                      >
                        Identité & Infos
                      </button>
                      <button
                        className={`${styles.tabBtn} ${activeTab === 'dossiers' ? styles.activeTabBtn : ''}`}
                        onClick={() => setActiveTab('dossiers')}
                      >
                        Dossiers soumis
                      </button>
                      <button
                        className={`${styles.tabBtn} ${activeTab === 'inscriptions' ? styles.activeTabBtn : ''}`}
                        onClick={() => setActiveTab('inscriptions')}
                      >
                        Historique Scolarité
                      </button>
                      <button
                        className={`${styles.tabBtn} ${activeTab === 'notes' ? styles.activeTabBtn : ''}`}
                        onClick={() => setActiveTab('notes')}
                      >
                        Notes & Notes d'Éléments
                      </button>
                      <button
                        className={`${styles.tabBtn} ${activeTab === 'absences' ? styles.activeTabBtn : ''}`}
                        onClick={() => setActiveTab('absences')}
                      >
                        Suivi d'Absences
                      </button>
                      <button
                        className={`${styles.tabBtn} ${activeTab === 'documents' ? styles.activeTabBtn : ''}`}
                        onClick={() => setActiveTab('documents')}
                      >
                        Documents
                      </button>
                    </div>

                    {(activeTab === 'notes' || activeTab === 'absences') && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '1rem',
                        padding: '0.875rem 1rem',
                        borderBottom: '1px solid #e2e8f0',
                        background: '#f8fafc',
                        flexWrap: 'wrap',
                      }}>
                        <div>
                          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', margin: 0 }}>
                            Annee universitaire consultee
                          </p>
                          {isDetailHistoricalYear && (
                            <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#b45309', margin: '0.25rem 0 0' }}>
                              Historique en lecture seule
                            </p>
                          )}
                        </div>
                        <select
                          value={detailYearId}
                          onChange={(event) => setDetailYearId(event.target.value)}
                          style={{
                            minWidth: 180,
                            border: '1px solid #cbd5e1',
                            borderRadius: 8,
                            background: '#ffffff',
                            color: '#0f172a',
                            fontSize: '0.875rem',
                            fontWeight: 700,
                            padding: '0.625rem 0.75rem',
                          }}
                        >
                          {academicYears.map((year: any) => (
                            <option key={year.id_annee} value={year.id_annee}>
                              {year.libelle}{year.est_active ? ' - active' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className={styles.tabContent}>
                      {/* PROFILE TAB */}
                      {activeTab === 'profile' && (
                        <div className={styles.drawerDetailsGrid}>
                          <div className={styles.detailItem}>
                            <span className={styles.detailLabel}>Nom</span>
                            <span className={styles.detailValue}>{studentDetail.personne?.nom}</span>
                          </div>
                          <div className={styles.detailItem}>
                            <span className={styles.detailLabel}>Prénom</span>
                            <span className={styles.detailValue}>{studentDetail.personne?.prenom}</span>
                          </div>
                          <div className={styles.detailItem}>
                            <span className={styles.detailLabel}>CIN / Passeport</span>
                            <span className={styles.detailValue}>{studentDetail.personne?.cin || studentDetail.personne?.passeport || 'N/A'}</span>
                          </div>
                          <div className={styles.detailItem}>
                            <span className={styles.detailLabel}>Nationalité</span>
                            <span className={styles.detailValue}>{studentDetail.personne?.nationalite || 'N/A'}</span>
                          </div>
                          <div className={styles.detailItem}>
                            <span className={styles.detailLabel}>Sexe</span>
                            <span className={styles.detailValue}>
                              {studentDetail.personne?.sexe === 'M' ? 'Masculin' : studentDetail.personne?.sexe === 'F' ? 'Féminin' : 'N/A'}
                            </span>
                          </div>
                          <div className={styles.detailItem}>
                            <span className={styles.detailLabel}>Date de Naissance</span>
                            <span className={styles.detailValue}>
                              {studentDetail.personne?.date_naissance
                                ? new Date(studentDetail.personne.date_naissance).toLocaleDateString('fr-FR')
                                : 'N/A'}
                            </span>
                          </div>
                          <div className={styles.detailItem}>
                            <span className={styles.detailLabel}>Téléphone</span>
                            <span className={styles.detailValue}>{studentDetail.personne?.telephone || 'N/A'}</span>
                          </div>
                          <div className={styles.detailItem} style={{ gridColumn: 'span 2' }}>
                            <span className={styles.detailLabel}>Email personnel</span>
                            <span className={styles.detailValue}>{studentDetail.personne?.email_personnel || 'N/A'}</span>
                          </div>
                          <div className={styles.detailItem} style={{ gridColumn: 'span 2' }}>
                            <span className={styles.detailLabel}>Adresse de résidence</span>
                            <span className={styles.detailValue}>{studentDetail.personne?.adresse || 'N/A'}</span>
                          </div>
                          <div className={styles.detailItem}>
                            <span className={styles.detailLabel}>Dernier diplôme</span>
                            <span className={styles.detailValue}>{studentDetail.dernier_diplome || 'N/A'}</span>
                          </div>
                          {studentDetail.dernier_diplome === 'bac+2' && (
                            <>
                              <div className={styles.detailItem}>
                                <span className={styles.detailLabel}>Type Bac+2</span>
                                <span className={styles.detailValue}>{studentDetail.bac2_diploma_type || 'N/A'}</span>
                              </div>
                              <div className={styles.detailItem}>
                                <span className={styles.detailLabel}>Filiere Bac+2</span>
                                <span className={styles.detailValue}>{studentDetail.bac2_field || 'N/A'}</span>
                              </div>
                              <div className={styles.detailItem} style={{ gridColumn: 'span 2' }}>
                                <span className={styles.detailLabel}>Notes Bac+2</span>
                                <span className={styles.detailValue}>
                                  {[
                                    `S1: ${studentDetail.notes_s1 ?? '-'}`,
                                    `S2: ${studentDetail.notes_s2 ?? '-'}`,
                                    `S3: ${studentDetail.notes_s3 ?? '-'}`,
                                    `S4: ${studentDetail.notes_s4 ?? '-'}`,
                                  ].join(' | ')}
                                </span>
                              </div>
                            </>
                          )}
                          {studentDetail.dernier_diplome === 'bac+3' && (
                            <>
                              <div className={styles.detailItem}>
                                <span className={styles.detailLabel}>Type Bac+3</span>
                                <span className={styles.detailValue}>{studentDetail.bac3_diploma_type || 'N/A'}</span>
                              </div>
                              <div className={styles.detailItem}>
                                <span className={styles.detailLabel}>Filiere Bac+3</span>
                                <span className={styles.detailValue}>{studentDetail.bac3_field || 'N/A'}</span>
                              </div>
                              <div className={styles.detailItem} style={{ gridColumn: 'span 2' }}>
                                <span className={styles.detailLabel}>Notes Bac+3</span>
                                <span className={styles.detailValue}>
                                  {[
                                    `S1: ${studentDetail.notes_s1 ?? '-'}`,
                                    `S2: ${studentDetail.notes_s2 ?? '-'}`,
                                    `S3: ${studentDetail.notes_s3 ?? '-'}`,
                                    `S4: ${studentDetail.notes_s4 ?? '-'}`,
                                    `S5: ${studentDetail.notes_s5 ?? '-'}`,
                                    `S6: ${studentDetail.notes_s6 ?? '-'}`,
                                  ].join(' | ')}
                                </span>
                              </div>
                            </>
                          )}
                          <div className={styles.detailItem}>
                            <span className={styles.detailLabel}>Bac</span>
                            <span className={styles.detailValue}>{studentDetail.bac_serie || 'N/A'} {studentDetail.bac_annee ? `(${studentDetail.bac_annee})` : ''}</span>
                          </div>
                        </div>
                      )}

                      {/* DOSSIERS SUBMITTED TAB */}
                      {activeTab === 'dossiers' && (
                        <div>
                          {studentDetail.personne?.candidat?.dossiers?.length > 0 ? (
                            studentDetail.personne.candidat.dossiers.map((dossier: any) => (
                              <div key={dossier.id_dossier} className={styles.detailItem} style={{ marginBottom: '1rem', display: 'block' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', marginBottom: '0.75rem' }}>
                                  <div>
                                    <span className={styles.detailLabel}>Dossier #{dossier.id_dossier}</span>
                                    <p className={styles.detailValue}>{dossier.ecole?.nom || '-'} • {dossier.campus?.nom || '-'}</p>
                                  </div>
                                  <span className={`${styles.statusBadge} ${dossier.statut === 'ADMIS' ? styles.inscrit : styles.attente}`}>{dossier.statut}</span>
                                </div>
                                <div className={styles.drawerDetailsGrid}>
                                  <div className={styles.detailItem}>
                                    <span className={styles.detailLabel}>Soumission</span>
                                    <span className={styles.detailValue}>{dossier.date_soumission ? new Date(dossier.date_soumission).toLocaleDateString('fr-FR') : 'Non soumis'}</span>
                                  </div>
                                  <div className={styles.detailItem}>
                                    <span className={styles.detailLabel}>Diplôme</span>
                                    <span className={styles.detailValue}>{dossier.diploma_type || dossier.bac2_diploma_type || dossier.bac3_diploma_type || '-'}</span>
                                  </div>
                                  <div className={styles.detailItem}>
                                    <span className={styles.detailLabel}>Bourse</span>
                                    <span className={styles.detailValue}>{dossier.demande_bourse ? `${dossier.decision_bourse || 'EN_ATTENTE'} ${dossier.taux_bourse ? `(${dossier.taux_bourse}%)` : ''}` : 'Non demandée'}</span>
                                  </div>
                                  <div className={styles.detailItem}>
                                    <span className={styles.detailLabel}>Notes</span>
                                    <span className={styles.detailValue}>
                                      Régionale {dossier.note_regionale || '-'} • Nationale {dossier.note_nationale || '-'} • Bac {dossier.note_bac_total || '-'}
                                    </span>
                                  </div>
                                  <div className={styles.detailItem} style={{ gridColumn: 'span 2' }}>
                                    <span className={styles.detailLabel}>Documents soumis</span>
                                    <span className={styles.detailValue}>
                                      {[
                                        dossier.cin_url && 'Pièce identité',
                                        dossier.bac_url && 'Bac',
                                        dossier.releve_notes_url && 'Relevé notes',
                                        dossier.justificatif_bourse_url && 'Justificatif bourse',
                                      ].filter(Boolean).join(' • ') || 'Aucun fichier référencé'}
                                    </span>
                                  </div>
                                </div>
                                {dossier.voeux?.length > 0 && (
                                  <table className={styles.tabTable} style={{ marginTop: '0.75rem' }}>
                                    <thead>
                                      <tr><th>Ordre</th><th>Filière demandée</th><th>École</th><th>Statut</th></tr>
                                    </thead>
                                    <tbody>
                                      {dossier.voeux.map((voeu: any) => (
                                        <tr key={voeu.id_voeu}>
                                          <td>#{voeu.ordre}</td>
                                          <td>{voeu.filiere?.nom || '-'}</td>
                                          <td>{voeu.filiere?.departement?.ecole?.nom || '-'}</td>
                                          <td>{voeu.statut || '-'}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                )}
                              </div>
                            ))
                          ) : (
                            <div className={styles.emptyTabState}>
                              <AlertCircle size={24} style={{ marginBottom: '0.5rem' }} />
                              <p>Aucun dossier de préinscription soumis par cet étudiant.</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* INSCRIPTIONS TAB */}
                      {activeTab === 'inscriptions' && (
                        <div>
                          {studentDetail.inscriptions && studentDetail.inscriptions.length > 0 ? (
                            <table className={styles.tabTable}>
                              <thead>
                                <tr>
                                  <th>Année Académique</th>
                                  <th>Filière</th>
                                  <th>Niveau</th>
                                  <th>Classe / Groupe</th>
                                  <th>Statut</th>
                                </tr>
                              </thead>
                              <tbody>
                                {studentDetail.inscriptions.map((ins: any) => (
                                  <tr key={ins.id_inscription}>
                                    <td><strong>{ins.annee?.code || `Année ID: ${ins.annee_id}`}</strong></td>
                                    <td>{ins.filiere?.nom}</td>
                                    <td>{ins.niveau?.nom}</td>
                                    <td>
                                      {ins.groupe
                                        ? `Groupe ${ins.groupe.numero} ${ins.groupe.section ? `(Sect. ${ins.groupe.section.numero})` : ''}`
                                        : 'Non assigné'}
                                    </td>
                                    <td>
                                      <span className={`${styles.statusBadge} ${ins.status === 'ACTIVE' || ins.status === 'inscrit' ? styles.inscrit : styles.attente}`}>
                                        {ins.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          ) : (
                            <div className={styles.emptyTabState}>
                              <AlertCircle size={24} style={{ marginBottom: '0.5rem' }} />
                              <p>Aucune inscription trouvée pour cet étudiant.</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* NOTES TAB */}
                      {activeTab === 'notes' && (
                        <div>
                          {studentDetail.notes && studentDetail.notes.length > 0 ? (
                            <table className={styles.tabTable}>
                              <thead>
                                <tr>
                                  <th>Module / Élément</th>
                                  <th>Évaluation (Contrôle)</th>
                                  <th>Coefficient</th>
                                  <th>Note obtenue</th>
                                  <th>Date de saisie</th>
                                </tr>
                              </thead>
                              <tbody>
                                {studentDetail.notes.map((note: any) => {
                                  const cLabel = note.controle?.libelle || note.controle?.type || 'N/A';
                                  const cCoef = note.controle?.coefficient || 'N/A';
                                  const elNom = note.controle?.element?.nom || 'N/A';
                                  const modNom = note.controle?.element?.module?.nom ? `[${note.controle.element.module.nom}] ` : '';

                                  return (
                                    <tr key={note.id_note}>
                                      <td>
                                        <div>
                                          <p style={{ fontWeight: 600 }}>{elNom}</p>
                                          <p style={{ fontSize: '0.75rem', color: '#64748b' }}>{modNom}</p>
                                        </div>
                                      </td>
                                      <td>{cLabel}</td>
                                      <td>{cCoef}</td>
                                      <td>
                                        {note.est_absent ? (
                                          <span style={{ color: '#ef4444', fontWeight: 'bold' }}>
                                            ABS {note.est_justifie ? '(Justifié)' : '(Non Justifié)'}
                                          </span>
                                        ) : (
                                          <span className={styles.noteValue} style={{ color: note.valeur >= 10 ? '#10b981' : '#ef4444' }}>
                                            {note.valeur} / 20
                                          </span>
                                        )}
                                      </td>
                                      <td>{note.date_saisie ? new Date(note.date_saisie).toLocaleDateString('fr-FR') : 'N/A'}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          ) : (
                            <div className={styles.emptyTabState}>
                              <AlertCircle size={24} style={{ marginBottom: '0.5rem' }} />
                              <p>Aucune note enregistrée pour le moment.</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* ABSENCES TAB */}
                      {activeTab === 'absences' && (
                        <div>
                          {studentDetail.absences && studentDetail.absences.length > 0 ? (
                            <table className={styles.tabTable}>
                              <thead>
                                <tr>
                                  <th>Module / Élément</th>
                                  <th>Date Absence</th>
                                  <th>Seuil module</th>
                                  <th>Séance</th>
                                  <th>Justification</th>
                                  <th>Motif / Commentaire</th>
                                </tr>
                              </thead>
                              <tbody>
                                {studentDetail.absences.map((abs: any) => {
                                  const elNom = abs.element?.nom || 'N/A';
                                  const modNom = abs.element?.module?.nom ? `[${abs.element.module.nom}] ` : '';
                                  const sCreneau = abs.seance ? `${abs.seance.heure_debut} - ${abs.seance.heure_fin}` : 'N/A';
                                  const maxAbsences = abs.module_absence_limit;
                                  const count = abs.module_absence_count ?? 0;

                                  return (
                                    <tr key={abs.id_absence}>
                                      <td>
                                        <div>
                                          <p style={{ fontWeight: 600 }}>{elNom}</p>
                                          <p style={{ fontSize: '0.75rem', color: '#64748b' }}>{modNom}</p>
                                        </div>
                                      </td>
                                      <td>{abs.date_absence ? new Date(abs.date_absence).toLocaleDateString('fr-FR') : 'N/A'}</td>
                                      <td>
                                        {typeof maxAbsences === 'number' ? (
                                          <span
                                            className={`${styles.justifiedBadge} ${
                                              abs.module_absence_exceeded
                                                ? styles.nonJustified
                                                : abs.module_absence_at_limit
                                                  ? styles.pending
                                                  : styles.justified
                                            }`}
                                          >
                                            {count} / {maxAbsences}
                                          </span>
                                        ) : (
                                          <span style={{ color: '#94a3b8', fontWeight: 600 }}>Non configure</span>
                                        )}
                                      </td>
                                      <td>{sCreneau}</td>
                                      <td>
                                        <span className={`${styles.justifiedBadge} ${abs.est_justifiee ? styles.justified : styles.nonJustified}`}>
                                          {abs.est_justifiee ? 'Justifiée' : 'Non Justifiée'}
                                        </span>
                                      </td>
                                      <td>{abs.motif || 'Aucun motif fourni'}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          ) : (
                            <div className={styles.emptyTabState}>
                              <Check size={24} style={{ marginBottom: '0.5rem', color: '#10b981' }} />
                              <p style={{ color: '#10b981', fontWeight: 600 }}>Assiduité parfaite ! Aucune absence enregistrée.</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* DOCUMENTS TAB */}
                      {activeTab === 'documents' && (
                        <div>
                          <h4 style={{ margin: '0 0 0.75rem', color: '#0f172a' }}>Demandes de documents</h4>
                          {studentDetail.demandes && studentDetail.demandes.length > 0 ? (
                            <table className={styles.tabTable}>
                              <thead>
                                <tr><th>Type</th><th>Statut</th><th>Date</th><th>Traitée par</th></tr>
                              </thead>
                              <tbody>
                                {studentDetail.demandes.map((demande: any) => (
                                  <tr key={demande.id_demande}>
                                    <td>{demande.type_document}</td>
                                    <td>{demande.statut}</td>
                                    <td>{demande.date_demande ? new Date(demande.date_demande).toLocaleDateString('fr-FR') : '-'}</td>
                                    <td>{demande.agent?.personne ? `${demande.agent.personne.prenom} ${demande.agent.personne.nom}` : '-'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          ) : (
                            <div className={styles.emptyTabState}><p>Aucune demande de document.</p></div>
                          )}

                          <h4 style={{ margin: '1.5rem 0 0.75rem', color: '#0f172a' }}>Documents officiels générés</h4>
                          {studentDetail.documents && studentDetail.documents.length > 0 ? (
                            <table className={styles.tabTable}>
                              <thead>
                                <tr><th>Type</th><th>Numéro</th><th>Année</th><th>Date</th><th>Fichier</th></tr>
                              </thead>
                              <tbody>
                                {studentDetail.documents.map((doc: any) => (
                                  <tr key={doc.id_document}>
                                    <td>{doc.type}</td>
                                    <td>{doc.numero_document}</td>
                                    <td>{doc.annee?.libelle || '-'}</td>
                                    <td>{doc.date_generation ? new Date(doc.date_generation).toLocaleDateString('fr-FR') : '-'}</td>
                                    <td>{doc.fichier_url ? <a href={resolveApiFileUrl(doc.fichier_url)} target="_blank" rel="noreferrer">Ouvrir</a> : '-'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          ) : (
                            <div className={styles.emptyTabState}><p>Aucun document officiel généré.</p></div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className={styles.emptyTabState}>
                  <p>Une erreur est survenue lors du chargement.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentsPage;
