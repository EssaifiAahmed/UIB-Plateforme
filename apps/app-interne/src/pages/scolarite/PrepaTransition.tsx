import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, GraduationCap, Loader2, RefreshCw, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

type Inscription = {
  id_inscription: number;
  etudiant_id: number;
  annee_id: number;
  filiere_id?: number;
  niveau_id?: number;
  status: string;
  etudiant?: {
    id_etudiant?: number;
    code_apogee?: string;
    personne?: {
      nom?: string;
      prenom?: string;
    };
  };
  filiere?: {
    id_filiere: number;
    nom: string;
    code?: string;
    type?: string;
  };
  niveau?: {
    id_niveau: number;
    nom: string;
    code?: string;
  };
  annee?: {
    id_annee: number;
    libelle?: string;
    est_active?: boolean;
  };
  groupe?: {
    id_groupe?: number;
    section_id?: number;
    section?: {
      id_section: number;
      numero?: number;
      capacite_max?: number | null;
    };
  } | null;
};

type Filiere = {
  id_filiere: number;
  nom: string;
  code?: string;
  type?: string;
};

type Niveau = {
  id_niveau: number;
  nom: string;
  code?: string;
};

type Section = {
  id_section: number;
  numero: number;
  capacite_max?: number | null;
};

type Annee = {
  id_annee: number;
  libelle?: string;
  date_debut?: string;
  est_active?: boolean;
};

type OrientationMode =
  | 'PREPA_TO_CI'
  | 'L2_TO_CI'
  | 'L3_TO_MASTER';

type TargetMode = 'SELECT_FILIERE' | 'SAME_FILIERE' | 'END';

type OrientationConfig = {
  label: string;
  priority?: boolean;
  sourceFiliereType: string;
  sourceColumn: string;
  countLabel: string;
  emptyLabel: string;
  targetLabel: string;
  actionLabel: string;
  rule: string;
  targetMode: TargetMode;
  targetFiliereType?: string;
  sourceLevelMatcher: (niveau?: Niveau) => boolean;
  targetLevelMatcher?: (niveau: Niveau) => boolean;
};

const activeStatuses = ['ACTIVE', 'VALIDEE'];

const normalize = (value?: string) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const compact = (value?: string) => normalize(value).replace(/[^a-z0-9]/g, '');

const getStudentName = (inscription: Inscription) => {
  const prenom = inscription.etudiant?.personne?.prenom || '';
  const nom = inscription.etudiant?.personne?.nom || '';
  return `${prenom} ${nom}`.trim() || `Etudiant #${inscription.etudiant_id}`;
};

const extractAcademicYears = (libelle?: string) => {
  const years = libelle?.match(/\d{4}/g)?.map(Number) || [];
  return years.length >= 2 ? { start: years[0], end: years[1] } : null;
};

const getYearStart = (annee: Annee) => {
  const parsed = extractAcademicYears(annee.libelle);
  if (parsed) return parsed.start;
  if (annee.date_debut) return new Date(annee.date_debut).getFullYear();
  return 0;
};

const getYearEnd = (annee: Annee) => {
  const parsed = extractAcademicYears(annee.libelle);
  if (parsed) return parsed.end;
  const start = getYearStart(annee);
  return start ? start + 1 : 0;
};

const getSourceYearForTarget = (targetYearId: string, annees: Annee[]) => {
  const targetYear = annees.find((annee) => Number(annee.id_annee) === Number(targetYearId));
  if (!targetYear) return undefined;

  const targetStart = getYearStart(targetYear);
  if (!targetStart) {
    return annees.find((annee) => annee.est_active && annee.id_annee !== targetYear.id_annee);
  }

  return (
    annees.find((annee) => Number(annee.id_annee) !== Number(targetYear.id_annee) && getYearEnd(annee) === targetStart) ||
    [...annees]
      .filter((annee) => Number(annee.id_annee) !== Number(targetYear.id_annee) && getYearStart(annee) < targetStart)
      .sort((a, b) => getYearStart(b) - getYearStart(a))[0]
  );
};

const getDefaultTargetYear = (annees: Annee[]) => {
  const activeYear = annees.find((annee) => annee.est_active);
  if (!activeYear) return annees[0];

  const activeRange = extractAcademicYears(activeYear.libelle);
  const nextStart = activeRange?.end || (activeYear.date_debut ? new Date(activeYear.date_debut).getFullYear() + 1 : null);
  if (!nextStart) return activeYear;

  return (
    annees.find((annee) => getYearStart(annee) === nextStart) ||
    annees.find((annee) => annee.id_annee !== activeYear.id_annee && getYearStart(annee) > getYearStart(activeYear)) ||
    activeYear
  );
};

const hasYear = (niveau?: Niveau, value = '1') => {
  const label = normalize(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const code = compact(niveau?.code || niveau?.nom);
  if (value === '1') return code.includes('1') || label.includes('1ere') || label.includes('premiere') || label.includes('premier');
  if (value === '2') return code.includes('2') || label.includes('2eme') || label.includes('deuxieme');
  if (value === '3') return code.includes('3') || label.includes('3eme') || label.includes('troisieme');
  return false;
};

const isFirstEngineeringLevel = (niveau: Niveau) => {
  const label = normalize(`${niveau.code || ''} ${niveau.nom || ''}`);
  const code = compact(`${niveau.code || ''} ${niveau.nom || ''}`);
  const mentionsOtherCycle = ['prepa', 'preparatoire', 'licence', 'master'].some((keyword) => label.includes(keyword));
  const isEngineering = code.includes('ci1') || label.includes('ingenieur') || label.includes('cycle') || !mentionsOtherCycle;
  return hasYear(niveau, '1') && isEngineering;
};

const isFirstMasterLevel = (niveau: Niveau) => {
  const label = normalize(`${niveau.code || ''} ${niveau.nom || ''}`);
  const code = compact(`${niveau.code || ''} ${niveau.nom || ''}`);
  return hasYear(niveau, '1') && (code.includes('m1') || label.includes('master'));
};

const isSecondPrepaLevel = (niveau?: Niveau) => {
  const label = normalize(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const code = compact(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const isPrepa = label.includes('prepa') || label.includes('preparatoire') || code.includes('p2') || code.includes('cp2');
  return hasYear(niveau, '2') && isPrepa;
};

const isSecondLicenceLevel = (niveau?: Niveau) => {
  const label = normalize(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const code = compact(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const isLicence = label.includes('licence') || code.includes('l2');
  return hasYear(niveau, '2') && isLicence;
};

const isThirdLicenceLevel = (niveau?: Niveau) => {
  const label = normalize(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const code = compact(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const isLicence = label.includes('licence') || code.includes('l3');
  return hasYear(niveau, '3') && isLicence;
};

const orientationConfigs: Record<OrientationMode, OrientationConfig> = {
  PREPA_TO_CI: {
    label: '2eme annee Prepa -> Cycle ingenieur',
    priority: true,
    sourceFiliereType: 'PREPA',
    sourceColumn: 'Prepa actuelle',
    countLabel: 'etudiant(s) de 2eme annee Prepa eligibles.',
    emptyLabel: 'Aucun etudiant de 2eme annee Prepa trouve.',
    targetLabel: '1ere annee Cycle ingenieur',
    actionLabel: 'Affecter en CI1',
    rule: 'Priorite aux classes preparatoires vers la 1ere annee du cycle ingenieur.',
    targetMode: 'SELECT_FILIERE',
    targetFiliereType: 'CYCLE_INGENIEUR',
    sourceLevelMatcher: isSecondPrepaLevel,
    targetLevelMatcher: isFirstEngineeringLevel,
  },
  L2_TO_CI: {
    label: '2eme annee Licence -> Cycle ingenieur',
    sourceFiliereType: 'LICENCE',
    sourceColumn: 'Licence actuelle',
    countLabel: 'etudiant(s) de 2eme annee Licence eligibles pour une passerelle ingenieur.',
    emptyLabel: 'Aucun etudiant de 2eme annee Licence trouve.',
    targetLabel: '1ere annee Cycle ingenieur',
    actionLabel: 'Orienter en CI1',
    rule: 'Passerelle possible apres validation de la L2, selon places disponibles.',
    targetMode: 'SELECT_FILIERE',
    targetFiliereType: 'CYCLE_INGENIEUR',
    sourceLevelMatcher: isSecondLicenceLevel,
    targetLevelMatcher: isFirstEngineeringLevel,
  },
  L3_TO_MASTER: {
    label: '3eme annee Licence -> Master',
    sourceFiliereType: 'LICENCE',
    sourceColumn: 'Licence actuelle',
    countLabel: 'etudiant(s) de 3eme annee Licence eligibles pour Master.',
    emptyLabel: 'Aucun etudiant de 3eme annee Licence trouve.',
    targetLabel: '1ere annee Master',
    actionLabel: 'Affecter en M1',
    rule: 'Poursuite possible vers Master apres validation de la L3.',
    targetMode: 'SELECT_FILIERE',
    targetFiliereType: 'MASTER',
    sourceLevelMatcher: isThirdLicenceLevel,
    targetLevelMatcher: isFirstMasterLevel,
  },
};

const PrepaTransitionPage: React.FC = () => {
  const { user } = useAuth();
  const agentSchoolId = user?.ecole?.id || user?.ecole?.id_ecole || user?.ecole_id;
  const agentCampusId = user?.ecole?.campus?.id_campus || user?.campus_id;
  const agentSchoolName = user?.ecole?.nom || 'Service scolarite';

  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [inscriptions, setInscriptions] = useState<Inscription[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [niveaux, setNiveaux] = useState<Niveau[]>([]);
  const [annees, setAnnees] = useState<Annee[]>([]);
  const [sectionsByFiliere, setSectionsByFiliere] = useState<Record<string, Section[]>>({});
  const [targetFiliereByStudent, setTargetFiliereByStudent] = useState<Record<number, string>>({});
  const [targetAnneeId, setTargetAnneeId] = useState('');
  const [targetNiveauId, setTargetNiveauId] = useState('');
  const [orientationMode, setOrientationMode] = useState<OrientationMode>('PREPA_TO_CI');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const config = orientationConfigs[orientationMode];
  const sourceYear = useMemo(() => getSourceYearForTarget(targetAnneeId, annees), [targetAnneeId, annees]);

  const targetLevelOptions = useMemo(() => {
    if (!config.targetLevelMatcher) return [];
    return niveaux.filter(config.targetLevelMatcher);
  }, [config, niveaux]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const params = { ecoleId: agentSchoolId, campusId: agentCampusId, limit: 1000 };
      const [inscriptionsData, filieresData, niveauxData, anneesData] = await Promise.all([
        api.getInscriptions(params),
        api.getFilieres({ ecoleId: agentSchoolId }),
        api.getNiveauxEtude(),
        api.getAnneesUniversitaires(),
      ]);

      const inscriptionList = Array.isArray(inscriptionsData) ? inscriptionsData : (inscriptionsData.data || []);
      const filiereList = Array.isArray(filieresData) ? filieresData : (filieresData.data || []);
      const niveauList = Array.isArray(niveauxData) ? niveauxData : (niveauxData.data || []);
      const anneeList = Array.isArray(anneesData) ? anneesData : (anneesData.data || []);
      const defaultTargetYear = getDefaultTargetYear(anneeList);

      setInscriptions(inscriptionList);
      setFilieres(filiereList);
      setNiveaux(niveauList);
      setAnnees(anneeList);
      setTargetAnneeId(defaultTargetYear ? String(defaultTargetYear.id_annee) : '');
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des donnees.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [agentSchoolId, agentCampusId]);

  useEffect(() => {
    const defaultLevel = targetLevelOptions[0];
    setTargetNiveauId(defaultLevel ? String(defaultLevel.id_niveau) : '');
    setTargetFiliereByStudent({});
  }, [orientationMode, targetLevelOptions]);

  const groupedInscriptions = useMemo(() => {
    const grouped = new Map<number, Inscription[]>();
    inscriptions.forEach((inscription) => {
      const studentId = Number(inscription.etudiant_id || inscription.etudiant?.id_etudiant);
      if (!studentId) return;
      const list = grouped.get(studentId) || [];
      list.push(inscription);
      grouped.set(studentId, list);
    });

    grouped.forEach((list) => {
      list.sort((a, b) => {
        if (b.annee_id !== a.annee_id) return b.annee_id - a.annee_id;
        return b.id_inscription - a.id_inscription;
      });
    });

    return grouped;
  }, [inscriptions]);

  const latestSourceInscriptions = useMemo(() => {
    const sourceYearId = Number(sourceYear?.id_annee || 0);
    return Array.from(groupedInscriptions.values())
      .map((studentInscriptions) => {
        const source = studentInscriptions.find(
          (inscription) =>
            (!sourceYearId || Number(inscription.annee_id) === sourceYearId) &&
            inscription.filiere?.type === config.sourceFiliereType &&
            activeStatuses.includes(inscription.status) &&
            config.sourceLevelMatcher(inscription.niveau),
        );
        return source ? { inscription: source, studentInscriptions } : null;
      })
      .filter((item): item is { inscription: Inscription; studentInscriptions: Inscription[] } => Boolean(item));
  }, [groupedInscriptions, config, sourceYear]);

  const getTargetFilieresForInscription = (inscription: Inscription) => {
    if (config.targetMode === 'END') return [];
    if (config.targetMode === 'SAME_FILIERE') {
      return inscription.filiere ? [inscription.filiere as Filiere] : [];
    }
    return filieres.filter((filiere) => filiere.type === config.targetFiliereType);
  };

  const targetFiliereIdsForSections = useMemo(() => {
    const ids = new Set<number>();
    latestSourceInscriptions.forEach(({ inscription }) => {
      getTargetFilieresForInscription(inscription).forEach((filiere) => ids.add(filiere.id_filiere));
    });
    return Array.from(ids);
  }, [latestSourceInscriptions, filieres, config]);

  useEffect(() => {
    const loadSections = async () => {
      if (config.targetMode === 'END' || !targetAnneeId || !targetNiveauId || targetFiliereIdsForSections.length === 0) {
        setSectionsByFiliere({});
        return;
      }

      const entries = await Promise.all(
        targetFiliereIdsForSections.map(async (filiereId) => {
          const payload = await api.getSections({
            filiereId,
            niveauId: Number(targetNiveauId),
            anneeId: Number(targetAnneeId),
          }).catch(() => []);
          const sections = Array.isArray(payload) ? payload : (payload.data || []);
          return [String(filiereId), sections] as const;
        }),
      );
      setSectionsByFiliere(Object.fromEntries(entries));
    };

    loadSections();
  }, [config.targetMode, targetAnneeId, targetNiveauId, targetFiliereIdsForSections.join(',')]);

  const filteredStudents = useMemo(() => {
    const query = normalize(search);
    return latestSourceInscriptions.filter(({ inscription }) => {
      const haystack = normalize(`${getStudentName(inscription)} ${inscription.etudiant?.code_apogee || ''} ${inscription.filiere?.nom || ''}`);
      return haystack.includes(query);
    });
  }, [latestSourceInscriptions, search]);

  const getSelectedTargetFiliereId = (inscription: Inscription) => {
    const studentId = Number(inscription.etudiant_id || inscription.etudiant?.id_etudiant);
    const targetFilieres = getTargetFilieresForInscription(inscription);
    if (config.targetMode === 'SAME_FILIERE') return String(targetFilieres[0]?.id_filiere || '');
    return targetFiliereByStudent[studentId] || String(targetFilieres[0]?.id_filiere || '');
  };

  const getAssignedSectionId = (inscription: Inscription) =>
    Number(inscription.groupe?.section_id || inscription.groupe?.section?.id_section || 0);

  const getSectionLoad = (sectionId: number) =>
    inscriptions.filter((item) => getAssignedSectionId(item) === sectionId).length;

  const getSectionCapacity = (section: Section) => Number(section.capacite_max || 0);

  const getAvailableSection = (targetFiliereId: string) => {
    return getAvailableSectionFromList(sectionsByFiliere[targetFiliereId] || []);
  };

  const getAvailableSectionFromList = (sections: Section[]) => {
    const sortedSections = [...sections].sort((a, b) => Number(a.numero || 0) - Number(b.numero || 0));
    return sortedSections.find((section) => {
      const capacity = getSectionCapacity(section);
      return capacity <= 0 || getSectionLoad(section.id_section) < capacity;
    });
  };

  const fetchTargetSections = async (filiereId: number, anneeId: number, niveauId: number) => {
    const payload = await api.getSections({ filiereId, anneeId, niveauId });
    return Array.isArray(payload) ? payload : (payload.data || []);
  };

  const ensureTargetSections = async (filiereId: number, anneeId: number, niveauId: number) => {
    const key = String(filiereId);
    const currentSections = sectionsByFiliere[key] || [];
    if (currentSections.length) return currentSections;

    const freshSections = await fetchTargetSections(filiereId, anneeId, niveauId).catch(() => []);
    if (freshSections.length) {
      setSectionsByFiliere((prev) => ({ ...prev, [key]: freshSections }));
      return freshSections;
    }

    const clonedPayload = await api.cloneSectionsFromPreviousYear({
      filiere_id: filiereId,
      annee_id: anneeId,
      niveau_id: niveauId,
    });
    const clonedSections = Array.isArray(clonedPayload) ? clonedPayload : (clonedPayload.data || []);
    setSectionsByFiliere((prev) => ({ ...prev, [key]: clonedSections }));
    return clonedSections;
  };

  const hasConfiguredTargetSections = (targetFiliereId: string) =>
    Boolean((sectionsByFiliere[targetFiliereId] || []).length);

  const getSectionCapacityLabel = (section?: Section) => {
    if (!section) return 'Aucune section disponible';
    const load = getSectionLoad(section.id_section);
    const capacity = getSectionCapacity(section);
    return capacity > 0 ? `${load}/${capacity}` : `${load} affecte(s)`;
  };

  const findTargetYearInscription = (studentInscriptions: Inscription[]) => {
    const anneeId = Number(targetAnneeId);
    if (!anneeId) return undefined;
    return studentInscriptions.find((inscription) => Number(inscription.annee_id) === anneeId);
  };

  const findMatchingTargetInscription = (studentInscriptions: Inscription[], targetFiliereId: string) => {
    const anneeId = Number(targetAnneeId);
    const niveauId = Number(targetNiveauId);
    const filiereId = Number(targetFiliereId);
    if (!anneeId || !niveauId || !filiereId) return undefined;
    return studentInscriptions.find(
      (inscription) =>
        Number(inscription.annee_id) === anneeId &&
        Number(inscription.filiere_id || inscription.filiere?.id_filiere) === filiereId &&
        Number(inscription.niveau_id || inscription.niveau?.id_niveau) === niveauId,
    );
  };

  const handleOrientation = async (inscription: Inscription, studentInscriptions: Inscription[]) => {
    const studentId = Number(inscription.etudiant_id || inscription.etudiant?.id_etudiant);
    const targetFiliereId = Number(getSelectedTargetFiliereId(inscription));
    const anneeId = Number(targetAnneeId);
    const niveauId = Number(targetNiveauId);

    if (!studentId) {
      setError('Etudiant introuvable.');
      return;
    }

    try {
      setSubmittingId(studentId);
      setError('');
      setMessage('');

      if (config.targetMode === 'END') {
        await api.updateInscriptionStatus(inscription.id_inscription, 'VALIDEE');
        setMessage(`${getStudentName(inscription)} a ete marque en fin de parcours.`);
        await loadData();
        return;
      }

      if (!targetFiliereId || !anneeId || !niveauId) {
        setError('Veuillez choisir une annee cible, un niveau cible et une filiere cible.');
        return;
      }

      const targetSections = await ensureTargetSections(targetFiliereId, anneeId, niveauId);
      const automaticSection = getAvailableSectionFromList(targetSections);
      const targetSectionId = Number(automaticSection?.id_section || 0);

      if (!targetSectionId) {
        setError('Aucune section disponible ou clonable pour cette filiere, cette annee et ce niveau.');
        return;
      }

      const existingTargetYearInscription = findTargetYearInscription(studentInscriptions);
      const targetPayload = {
        etudiant_id: studentId,
        annee_id: anneeId,
        filiere_id: targetFiliereId,
        niveau_id: niveauId,
        status: 'ACTIVE' as const,
        est_redoublant: false,
        est_tardive: false,
      };

      const targetInscription = existingTargetYearInscription
        ? await api.updateInscription(existingTargetYearInscription.id_inscription, targetPayload)
        : await api.createInscription(targetPayload);

      await api.assignInscriptionSection(targetInscription.id_inscription, targetSectionId);
      setMessage(`${getStudentName(inscription)} a ete oriente vers ${config.targetLabel}.`);
      await loadData();
    } catch (err: any) {
      setError(err.message || "Erreur lors de l'orientation de l'etudiant.");
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center text-slate-400">
        <Loader2 className="mb-3 animate-spin" size={28} />
        <p>Chargement des passerelles...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Passerelles et orientations</h1>
          <p className="mt-1 text-sm text-slate-500">
            Orientez les etudiants apres cloture annuelle pour {agentSchoolName}.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Actualiser
        </button>
      </header>

      {(message || error) && (
        <div className={`rounded-lg border px-4 py-3 text-sm font-medium ${message ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
          {message || error}
        </div>
      )}

      <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
          <label className="space-y-2 xl:col-span-2">
            <span className="text-xs font-semibold uppercase text-slate-400">Passerelle</span>
            <select
              value={orientationMode}
              onChange={(e) => {
                setOrientationMode(e.target.value as OrientationMode);
                setSearch('');
                setTargetFiliereByStudent({});
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
            >
              {Object.entries(orientationConfigs).map(([value, item]) => (
                <option key={value} value={value}>
                  {item.priority ? '[Priorite] ' : ''}{item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2">
            <span className="text-xs font-semibold uppercase text-slate-400">Annee cible</span>
            <select value={targetAnneeId} onChange={(e) => setTargetAnneeId(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
              <option value="">Choisir une annee</option>
              {annees.map((annee) => (
                <option key={annee.id_annee} value={annee.id_annee}>
                  {annee.libelle || `Annee #${annee.id_annee}`}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2">
            <span className="text-xs font-semibold uppercase text-slate-400">Niveau cible</span>
            <select
              value={targetNiveauId}
              onChange={(e) => setTargetNiveauId(e.target.value)}
              disabled={config.targetMode === 'END'}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 disabled:bg-slate-50 disabled:text-slate-400"
            >
              {config.targetMode === 'END' ? (
                <option value="">Aucune inscription cible</option>
              ) : (
                <>
                  <option value="">Choisir un niveau</option>
                  {targetLevelOptions.map((niveau) => (
                    <option key={niveau.id_niveau} value={niveau.id_niveau}>
                      {niveau.nom}
                    </option>
                  ))}
                </>
              )}
            </select>
          </label>
        </div>
        <div className="mt-4 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-800">
          <strong className="block">Regle d'orientation</strong>
          {config.rule}
        </div>
      </section>

      <section className="rounded-xl border border-slate-100 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Etudiants eligibles</h2>
            <p className="mt-1 text-sm text-slate-500">{filteredStudents.length} {config.countLabel}</p>
          </div>
          <div className="relative w-full xl:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher etudiant..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-10 pr-3 text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] border-collapse text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Etudiant</th>
                <th className="px-5 py-3 font-semibold">{config.sourceColumn}</th>
                <th className="px-5 py-3 font-semibold">Destination</th>
                <th className="px-5 py-3 font-semibold">Section cible</th>
                <th className="px-5 py-3 font-semibold">Statut</th>
                <th className="px-5 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map(({ inscription, studentInscriptions }) => {
                const studentId = Number(inscription.etudiant_id || inscription.etudiant?.id_etudiant);
                const targetFilieres = getTargetFilieresForInscription(inscription);
                const selectedFiliere = getSelectedTargetFiliereId(inscription);
                const automaticSection = getAvailableSection(selectedFiliere);
                const hasTargetSections = hasConfiguredTargetSections(selectedFiliere);
                const matchingTarget = findMatchingTargetInscription(studentInscriptions, selectedFiliere);
                const targetYearInscription = findTargetYearInscription(studentInscriptions);
                const alreadyFinalized = config.targetMode === 'END' && inscription.status === 'VALIDEE';
                const actionDisabled =
                  submittingId === studentId ||
                  alreadyFinalized ||
                  Boolean(matchingTarget) ||
                  (config.targetMode !== 'END' && (!selectedFiliere || !targetNiveauId || (hasTargetSections && !automaticSection)));
                const actionLabel = matchingTarget
                  ? 'Deja affecte'
                  : targetYearInscription && config.targetMode !== 'END'
                    ? 'Reorienter'
                    : config.actionLabel;

                return (
                  <tr key={`${orientationMode}-${inscription.id_inscription}`} className="border-t border-slate-100">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                          <GraduationCap size={20} />
                        </span>
                        <div>
                          <p className="font-semibold text-slate-900">{getStudentName(inscription)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      <strong className="block text-slate-900">{inscription.filiere?.nom || config.sourceColumn}</strong>
                      {inscription.niveau?.nom || 'Niveau non defini'} - {inscription.annee?.libelle || `Annee #${inscription.annee_id}`}
                    </td>
                    <td className="px-5 py-4">
                      {config.targetMode === 'END' ? (
                        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
                          Fin de parcours
                        </div>
                      ) : (
                        <select
                          value={selectedFiliere}
                          onChange={(e) => {
                            setTargetFiliereByStudent((prev) => ({ ...prev, [studentId]: e.target.value }));
                          }}
                          className="w-72 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
                          disabled={config.targetMode === 'SAME_FILIERE'}
                        >
                          <option value="">Choisir une filiere</option>
                          {targetFilieres.map((filiere) => (
                            <option key={filiere.id_filiere} value={filiere.id_filiere}>
                              {filiere.nom}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {config.targetMode === 'END' ? (
                        <span className="text-sm text-slate-500">Non requis</span>
                      ) : (
                        <div className={`rounded-lg border px-3 py-2 text-sm ${automaticSection ? 'border-emerald-100 bg-emerald-50 text-emerald-800' : 'border-amber-100 bg-amber-50 text-amber-800'}`}>
                          <strong className="block">
                            {automaticSection ? `Section ${automaticSection.numero}` : hasTargetSections ? 'Sections pleines' : 'Clonage automatique'}
                          </strong>
                          <span className="text-xs">
                            {automaticSection
                              ? getSectionCapacityLabel(automaticSection)
                              : hasTargetSections
                                ? 'Aucune place disponible'
                                : "Depuis l'annee precedente"}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {matchingTarget || alreadyFinalized ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 size={14} />
                          Termine
                        </span>
                      ) : targetYearInscription && config.targetMode !== 'END' ? (
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">A reorienter</span>
                      ) : (
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">A orienter</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOrientation(inscription, studentInscriptions)}
                        disabled={actionDisabled}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        {submittingId === studentId ? <Loader2 className="animate-spin" size={16} /> : <ArrowRight size={16} />}
                        {actionLabel}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    {config.emptyLabel}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default PrepaTransitionPage;
