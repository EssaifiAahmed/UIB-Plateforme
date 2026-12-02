import React, { useMemo, useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  Users,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Send,
  FileText,
  AlertCircle,
  Download,
  X,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import styles from './Planning.module.css';

interface PlanningHistoryItem {
  id_publication: number;
  cycle: string;
  filiere: any;
  niveau: any;
  semestre: string;
  section: any;
  date_publication: string;
  statut: string;
  file_name: string;
  file_url: string;
}

const cycleDurationByType: Record<string, number> = {
  PREPA: 2,
  LICENCE: 3,
  MASTER: 2,
  CYCLE_INGENIEUR: 3,
};

const semesterOptions = [
  { value: 'S1', label: 'Semestre 1 (S1)', order: 1 },
  { value: 'S2', label: 'Semestre 2 (S2)', order: 2 },
  { value: 'S3', label: 'Semestre 3 (S3)', order: 3 },
  { value: 'S4', label: 'Semestre 4 (S4)', order: 4 },
  { value: 'S5', label: 'Semestre 5 (S5)', order: 5 },
  { value: 'S6', label: 'Semestre 6 (S6)', order: 6 },
];

const normalizeText = (value?: string) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const getLevelNumber = (niveau: any) => {
  const source = `${niveau?.code || ''} ${niveau?.nom || ''}`;
  const match = source.match(/\d+/);
  return match ? Number(match[0]) : null;
};

const niveauMatchesCycle = (niveau: any, cycle: string) => {
  if (!cycle) return true;

  const label = normalizeText(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const levelNumber = getLevelNumber(niveau);
  const keywordMap: Record<string, string[]> = {
    PREPA: ['prepa', 'preparatoire', 'classe preparatoire'],
    LICENCE: ['licence'],
    MASTER: ['master'],
    CYCLE_INGENIEUR: ['ingenieur', 'engineering'],
  };
  const keywords = keywordMap[cycle] || [];
  const hasCycleKeyword = keywords.some((keyword) => label.includes(keyword));

  if (hasCycleKeyword) return true;

  const mentionsOtherCycle =
    ['prepa', 'preparatoire', 'licence', 'master', 'ingenieur'].some((keyword) => label.includes(keyword));
  if (mentionsOtherCycle) return false;

  const duration = cycleDurationByType[cycle] || 3;
  return levelNumber ? levelNumber <= duration : true;
};

const PlanningPage: React.FC = () => {
  const { user } = useAuth();
  const agentSchoolId = user?.ecole?.id || user?.ecole?.id_ecole || user?.ecole_id;
  const agentCampusId = user?.ecole?.campus?.id_campus || user?.campus_id;
  const agentSchoolName = user?.ecole?.nom || 'Ma Scolarité';

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Dropdown options from DB
  const [filieres, setFilieres] = useState<any[]>([]);
  const [niveaux, setNiveaux] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);

  // Selected state
  const [selectedCycle, setSelectedCycle] = useState('');
  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedNiveau, setSelectedNiveau] = useState('');
  const [selectedSemestre, setSelectedSemestre] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [history, setHistory] = useState<PlanningHistoryItem[]>([]);

  useEffect(() => {
    initData();
  }, [agentSchoolId, agentCampusId]);

  // Load sections dynamically when Filière or Niveau changes
  useEffect(() => {
    const fetchSections = async () => {
      if (!selectedFiliere) {
        setSections([]);
        return;
      }
      try {
        const params: any = { filiereId: parseInt(selectedFiliere) };
        if (selectedNiveau) params.niveauId = parseInt(selectedNiveau);
        const secData = await api.getSections(params);
        setSections(Array.isArray(secData) ? secData : (secData.data || []));
      } catch (err) {
        console.error('Failed to load sections:', err);
      }
    };
    fetchSections();
  }, [selectedFiliere, selectedNiveau]);

  const initData = async () => {
    try {
      setLoading(true);
      const [filiereData, niveauData] = await Promise.all([
        api.getFilieres({ ecoleId: agentSchoolId }).catch(() => []),
        api.getNiveauxEtude().catch(() => []),
      ]);
      setFilieres(Array.isArray(filiereData) ? filiereData : (filiereData.data || []));
      setNiveaux(Array.isArray(niveauData) ? niveauData : (niveauData.data || []));
      await loadHistory();
    } catch (err) {
      console.error('Failed to initialize planning dropdowns:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    if (!agentSchoolId || !agentCampusId) {
      setHistory([]);
      return;
    }
    const data = await api.getSchedulePublications({ ecoleId: agentSchoolId, campusId: agentCampusId });
    setHistory(Array.isArray(data) ? data : (data.data || []));
  };

  const getCycleLabel = (type: string) => {
    switch (type) {
      case 'LICENCE': return 'Licence Professionnelle';
      case 'MASTER': return 'Master Spécialisé';
      case 'CYCLE_INGENIEUR': return 'Cycle Ingénieur';
      case 'PREPA': return 'Cycle Préparatoire';
      default: return type;
    }
  };

  // Get unique cycles available in loaded filieres
  const uniqueCycles = Array.from(new Set(filieres.map(f => f.type))).filter(Boolean);

  // Filter filieres based on selected cycle
  const filteredFilieres = filieres.filter(f => !selectedCycle || f.type === selectedCycle);
  const activeCycle = selectedCycle || (selectedFiliere ? filieres.find(f => f.id_filiere === parseInt(selectedFiliere))?.type : '');
  const filteredNiveaux = useMemo(
    () => niveaux.filter((niveau) => niveauMatchesCycle(niveau, activeCycle)),
    [niveaux, activeCycle],
  );
  const filteredSemesters = useMemo(() => {
    const duration = cycleDurationByType[activeCycle] || 3;
    const maxSemester = duration * 2;
    const selectedLevel = selectedNiveau
      ? getLevelNumber(niveaux.find((niveau) => String(niveau.id_niveau) === String(selectedNiveau)))
      : null;

    return semesterOptions.filter((semestre) => {
      if (semestre.order > maxSemester) return false;
      if (!selectedLevel) return true;
      return semestre.order === selectedLevel * 2 - 1 || semestre.order === selectedLevel * 2;
    });
  }, [activeCycle, selectedNiveau, niveaux]);

  useEffect(() => {
    if (selectedNiveau && !filteredNiveaux.some((niveau) => String(niveau.id_niveau) === String(selectedNiveau))) {
      setSelectedNiveau('');
      setSelectedSection('');
    }
  }, [filteredNiveaux, selectedNiveau]);

  useEffect(() => {
    if (selectedSemestre && !filteredSemesters.some((semestre) => semestre.value === selectedSemestre)) {
      setSelectedSemestre('');
    }
  }, [filteredSemesters, selectedSemestre]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type !== 'application/pdf') {
        setError('Veuillez sélectionner un fichier au format PDF uniquement.');
        return;
      }
      setSelectedFile(file);
      setError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!selectedFiliere || !selectedNiveau || !selectedSemestre || !selectedFile) {
      setError('Veuillez remplir tous les champs obligatoires (*) et joindre un fichier PDF.');
      return;
    }

    setSubmitting(true);

    try {
      const activeFiliere = filieres.find(f => f.id_filiere === parseInt(selectedFiliere));
      const activeSection = selectedSection
        ? sections.find(s => s.id_section === parseInt(selectedSection))?.numero
        : null;

      const uploaded = await api.uploadFile(selectedFile);
      await api.publishSchedule({
        ecole_id: agentSchoolId,
        campus_id: agentCampusId,
        filiere_id: parseInt(selectedFiliere),
        niveau_id: parseInt(selectedNiveau),
        section_id: selectedSection ? parseInt(selectedSection) : undefined,
        section_numero: activeSection,
        semestre: selectedSemestre,
        file_url: uploaded.url,
        file_name: selectedFile.name,
      });

      await loadHistory();
      setSuccessMsg(`L'emploi du temps pour la filière ${activeFiliere?.nom} a été publié avec succès et diffusé dans les espaces étudiants !`);

      // Reset form states
      setSelectedCycle('');
      setSelectedFiliere('');
      setSelectedNiveau('');
      setSelectedSemestre('');
      setSelectedSection('');
      setSelectedFile(null);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la diffusion du planning.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement des filières et niveaux dynamiques...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerInfo}>
          <h1 className={styles.title}>Gestion des Emplois du Temps</h1>
          <p className={styles.subtitle}>Sélectionnez une formation, configurez les détails et diffusez l'emploi du temps officiel à <strong>{agentSchoolName}</strong></p>
        </div>
      </header>

      {/* SUCCESS / ERROR ALERTS */}
      {successMsg && (
        <div className={styles.successAlert} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#ecfdf5', border: '1px solid #10b981', color: '#065f46', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
          <CheckCircle2 size={24} style={{ color: '#10b981' }} />
          <p>{successMsg}</p>
        </div>
      )}
      {error && <div className={styles.errorAlert} style={{ marginBottom: '1.5rem' }}>{error}</div>}

      {/* 1. SECTION PUBLICATION (FORMULAIRE) */}
      <section className={styles.publishSection}>
        <div className={styles.publishCard}>
          <div className={styles.publishHeader}>
            <div className={styles.stepNumber}>1</div>
            <h2 className={styles.sectionTitle}>Diffuser un Nouvel Emploi du Temps</h2>
          </div>

          <form className={styles.mainForm} onSubmit={handleSubmit}>
            <div className={styles.formGrid}>
              {/* Cycle / Formation */}
              <div className={styles.formGroup}>
                <label className={styles.label}>Formation / Cycle</label>
                <select
                  className={styles.selectField}
                  value={selectedCycle}
                  onChange={(e) => {
                    setSelectedCycle(e.target.value);
                    setSelectedFiliere('');
                    setSelectedNiveau('');
                    setSelectedSemestre('');
                    setSelectedSection('');
                  }}
                >
                  <option value="">Tous les cycles</option>
                  {uniqueCycles.map((type: any) => (
                    <option key={type} value={type}>{getCycleLabel(type)}</option>
                  ))}
                </select>
              </div>

              {/* Filière */}
              <div className={styles.formGroup}>
                <label className={styles.label}>Filière *</label>
                <select
                  className={styles.selectField}
                  value={selectedFiliere}
                  onChange={(e) => {
                    setSelectedFiliere(e.target.value);
                    setSelectedNiveau('');
                    setSelectedSemestre('');
                    setSelectedSection('');
                  }}
                  required
                >
                  <option value="">-- Choisir la filière --</option>
                  {filteredFilieres.map((f: any) => (
                    <option key={f.id_filiere} value={f.id_filiere}>{f.nom}</option>
                  ))}
                </select>
              </div>

              {/* Niveau */}
              <div className={styles.formGroup}>
                <label className={styles.label}>Niveau d'Étude *</label>
                <select
                  className={styles.selectField}
                  value={selectedNiveau}
                  onChange={(e) => {
                    setSelectedNiveau(e.target.value);
                    setSelectedSection('');
                  }}
                  required
                >
                  <option value="">-- Choisir le niveau --</option>
                  {filteredNiveaux.map((n: any) => (
                    <option key={n.id_niveau} value={n.id_niveau}>{n.nom}</option>
                  ))}
                </select>
              </div>

              {/* Semestre */}
              <div className={styles.formGroup}>
                <label className={styles.label}>Semestre *</label>
                <select
                  className={styles.selectField}
                  value={selectedSemestre}
                  onChange={(e) => setSelectedSemestre(e.target.value)}
                  required
                >
                  <option value="">-- Choisir le semestre --</option>
                  {filteredSemesters.map((semestre) => (
                    <option key={semestre.value} value={semestre.value}>{semestre.label}</option>
                  ))}
                </select>
              </div>

              {/* Section */}
              <div className={styles.formGroup}>
                <label className={styles.label}>Section de cours</label>
                <select
                  className={styles.selectField}
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  disabled={!selectedFiliere}
                >
                  <option value="">Toutes les sections</option>
                  {sections.map((s: any) => (
                    <option key={s.id_section} value={s.id_section}>Section {s.numero}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.attachmentZone}>
              <div className={styles.filePicker} style={{ position: 'relative' }}>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileChange}
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
                />
                <FileText size={28} className={styles.docIcon} style={{ color: selectedFile ? '#10b981' : '#00599c' }} />
                <div className={styles.fileInfo}>
                  <p className={styles.fileName}>
                    {selectedFile ? selectedFile.name : 'Cliquez pour joindre le PDF officiel du planning'}
                  </p>
                  <span className={styles.fileSize}>
                    {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : 'Format PDF uniquement'}
                  </span>
                </div>
                <button type="button" className={styles.browseBtn}>
                  {selectedFile ? 'Changer' : 'Parcourir'}
                </button>
              </div>
            </div>

            <div className={styles.formFooter}>
              <button type="submit" className={styles.publishBtn} disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 size={18} className={styles.spinner} />
                    Diffusion en cours...
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    Publier & Diffuser aux Étudiants
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* 2. HISTORIQUE DES DIFFUSIONS */}
      <section className={styles.historySection}>
        <div className={styles.sectionHeader}>
          <div className={styles.stepNumber}>2</div>
          <h2 className={styles.sectionTitle}>Historique des Plannings Diffusés</h2>
        </div>

        <div className={styles.pdfGrid}>
          {history.length > 0 ? (
            history.map(item => (
              <div key={item.id_publication} className={styles.pdfCard}>
                <div className={styles.pdfIconWrapper}>
                  <FileText size={32} className={styles.pdfIcon} />
                </div>
                <div className={styles.pdfDetails}>
                  <h3 className={styles.pdfTitle}>{item.filiere?.nom || 'Filière'}</h3>
                  <p className={styles.pdfMeta} style={{ fontWeight: 600, color: '#0f172a' }}>{item.niveau?.nom || 'Niveau'} - {item.semestre}</p>
                  <p className={styles.pdfMeta} style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>
                    {item.section?.numero ? `Section ${item.section.numero}` : 'Toutes les sections'}
                  </p>
                  <p className={styles.pdfMeta} style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.1rem' }}>
                    Diffusé le: {item.date_publication ? new Date(item.date_publication).toLocaleDateString('fr-FR') : '-'}
                  </p>
                  <div className={styles.pdfFooter}>
                    <span className={`${styles.statusBadge} ${styles.inscrit}`}>
                      {item.statut || 'ACTIF'}
                    </span>
                    <a className={styles.downloadBtn} title="Télécharger le document" href={item.file_url} target="_blank" rel="noreferrer"><Download size={14} /></a>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className={styles.emptyTabState} style={{ width: '100%', gridColumn: 'span 3' }}>
              <AlertCircle size={24} />
              <p>Aucun planning n'a été publié récemment.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default PlanningPage;
