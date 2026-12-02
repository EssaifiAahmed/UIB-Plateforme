import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Calendar, CheckCircle, Loader2, Save, Search, UserCheck, UserX, X } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import styles from './TeacherCommon.module.css';
import {
  buildTeacherOptions,
  emptySelection,
  filterAffectations,
  filterStudents,
  getCurrentInscription,
  getFiliereType,
  getFilieresFromAffectation,
  loadTeacherWorkspace,
  semesters,
  studentIdOf,
  studentNameOf,
  toArray,
  type TeacherSelection,
} from './teacherWorkspace';

type AttendanceStatus = 'PRESENT' | 'ABSENT';

const pad2 = (value: number) => String(value).padStart(2, '0');
const toDateInputValue = (date: Date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
const toTimeInputValue = (date: Date) => `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
const getAttendanceDefaults = () => {
  const start = new Date();
  start.setSeconds(0, 0);
  const end = new Date(start);
  end.setHours(end.getHours() + 2);
  return {
    date: toDateInputValue(start),
    startTime: toTimeInputValue(start),
    endTime: toTimeInputValue(end),
  };
};

const formatAbsenceDateKey = (value: any) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value).slice(0, 10) : date.toISOString().slice(0, 10);
};

const formatAbsenceDate = (value: any) => {
  const key = formatAbsenceDateKey(value);
  if (!key) return '-';
  const date = new Date(key);
  return Number.isNaN(date.getTime()) ? key : date.toLocaleDateString('fr-FR');
};

const extractSessionTime = (motif?: string) => {
  const match = String(motif || '').match(/(\d{1,2}:\d{2}(?:\s?[AP]M)?)\s*-\s*(\d{1,2}:\d{2}(?:\s?[AP]M)?)/i);
  return match ? `${match[1]} - ${match[2]}` : '-';
};

const getAbsenceStudentName = (absence: any) => {
  const person = absence.etudiant?.personne || {};
  return `${person.prenom || ''} ${person.nom || ''}`.trim() || absence.etudiant?.code_apogee || 'Etudiant';
};

const getAbsenceGroupLabel = (inscription: any) => {
  const groupSource = inscription?.groupe || inscription;
  const section = groupSource?.section?.numero ? `Section ${groupSource.section.numero}` : '';
  const group = groupSource?.numero ? `${groupSource.type || 'Groupe'} ${groupSource.numero}` : '';
  return [section, group].filter(Boolean).join(' / ') || '-';
};

const TeacherAbsences: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [workspace, setWorkspace] = useState<any>({ professor: null, academicYear: null, affectations: [] });
  const [selection, setSelection] = useState<TeacherSelection>(emptySelection);
  const [dateAbsence, setDateAbsence] = useState(() => getAttendanceDefaults().date);
  const [heureDebut, setHeureDebut] = useState(() => getAttendanceDefaults().startTime);
  const [heureFin, setHeureFin] = useState(() => getAttendanceDefaults().endTime);
  const [statuses, setStatuses] = useState<Record<number, AttendanceStatus>>({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedSession, setSelectedSession] = useState<any | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const ws = await loadTeacherWorkspace(user?.prof_id);
        setWorkspace(ws);
        const options = buildTeacherOptions(ws.affectations);
        const initialFiliere = options.filieres[0];
        const initialFiliereId = initialFiliere?.id_filiere ? String(initialFiliere.id_filiere) : '';
        const initialFormationType = getFiliereType(initialFiliere) || options.formationTypes[0]?.type || '';
        const scopedByFiliere = filterAffectations(ws.affectations, {
          formationType: initialFormationType,
          filiereId: initialFiliereId,
        });
        const filiereScopedOptions = buildTeacherOptions(scopedByFiliere);
        const initialNiveauId = filiereScopedOptions.niveaux[0]?.id_niveau ? String(filiereScopedOptions.niveaux[0].id_niveau) : '';
        const scopedByNiveau = filterAffectations(ws.affectations, {
          formationType: initialFormationType,
          filiereId: initialFiliereId,
          niveauId: initialNiveauId,
        });
        const niveauScopedOptions = buildTeacherOptions(scopedByNiveau);
        const initialSemestre = niveauScopedOptions.semestres[0] || '';
        const initialScopedAffectations = filterAffectations(scopedByNiveau, { semestre: initialSemestre, groupeId: '' });
        const initialScopedOptions = buildTeacherOptions(initialScopedAffectations);
        const initialSelection = {
          ...emptySelection,
          formationType: initialFormationType,
          filiereId: initialFiliereId,
          niveauId: initialNiveauId,
          groupeId: '',
          moduleId: initialScopedOptions.modules[0]?.id_module ? String(initialScopedOptions.modules[0].id_module) : '',
          elementId: initialScopedOptions.elements[0]?.id_element ? String(initialScopedOptions.elements[0].id_element) : '',
          semestre: initialSemestre,
        };
        setSelection(initialSelection);

        if (initialSelection.moduleId) {
          const studentData = await api.getEtudiants({
            limit: 500,
            filiereId: Number(initialSelection.filiereId),
            niveauId: Number(initialSelection.niveauId),
          });
          setStudents(toArray(studentData));
        } else {
          setStudents([]);
        }

        const absenceData = await api.getAbsences({
          limit: 500,
          ...(ws.academicYear?.id_annee ? { anneeId: ws.academicYear.id_annee } : {}),
        });
        setHistory(toArray(absenceData));
      } catch (error) {
        console.error('Failed to load teacher absences:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user?.prof_id]);

  useEffect(() => {
    const refreshStudents = async () => {
      const hasAssignedModule = Boolean(
        selection.moduleId &&
        selection.filiereId &&
        selection.niveauId &&
        filterAffectations(workspace.affectations, {
          filiereId: selection.filiereId,
          niveauId: selection.niveauId,
          semestre: selection.semestre,
          moduleId: selection.moduleId,
        }).length,
      );
      if (!hasAssignedModule) {
        setStudents([]);
        setStatuses({});
        return;
      }

      try {
        const studentData = await api.getEtudiants({
          limit: 500,
          filiereId: Number(selection.filiereId),
          niveauId: Number(selection.niveauId),
        });
        setStudents(toArray(studentData));
        setStatuses({});
      } catch (error) {
        console.error('Failed to refresh students:', error);
      }
    };
    if (!loading) refreshStudents();
  }, [selection.filiereId, selection.niveauId, selection.semestre, selection.groupeId, selection.moduleId, workspace.affectations, loading]);

  const options = useMemo(() => buildTeacherOptions(workspace.affectations), [workspace.affectations]);
  const filiereOptions = useMemo(
    () => options.filieres.filter((filiere: any) => !selection.formationType || getFiliereType(filiere) === selection.formationType),
    [options.filieres, selection.formationType],
  );
  const selectedFiliere = useMemo(
    () => options.filieres.find((filiere: any) => String(filiere.id_filiere) === selection.filiereId),
    [options.filieres, selection.filiereId],
  );
  const formationOptions = useMemo(() => {
    const selectedType = getFiliereType(selectedFiliere);
    if (selectedType) {
      const existing = options.formationTypes.find((item: any) => item.type === selectedType);
      return existing ? [existing] : [{ type: selectedType, label: selectedType.replaceAll('_', ' ') }];
    }
    return options.formationTypes;
  }, [options.formationTypes, selectedFiliere]);
  const niveauOptions = useMemo(() => {
    const scoped = filterAffectations(workspace.affectations, {
      formationType: selection.formationType,
      filiereId: selection.filiereId,
    });
    return buildTeacherOptions(scoped).niveaux;
  }, [workspace.affectations, selection.formationType, selection.filiereId]);
  const semesterOptions = useMemo(() => {
    const scoped = filterAffectations(workspace.affectations, {
      formationType: selection.formationType,
      filiereId: selection.filiereId,
      niveauId: selection.niveauId,
    });
    return buildTeacherOptions(scoped).semestres;
  }, [workspace.affectations, selection.formationType, selection.filiereId, selection.niveauId]);
  const scopedForModules = useMemo(
    () => filterAffectations(workspace.affectations, { formationType: selection.formationType, filiereId: selection.filiereId, niveauId: selection.niveauId, semestre: selection.semestre }),
    [workspace.affectations, selection.formationType, selection.filiereId, selection.niveauId, selection.semestre],
  );
  const groupeOptions = useMemo(() => buildTeacherOptions(scopedForModules).groupes, [scopedForModules]);
  const moduleOptions = useMemo(() => buildTeacherOptions(scopedForModules).modules, [scopedForModules]);
  const scopedForElements = useMemo(
    () => filterAffectations(workspace.affectations, {
      filiereId: selection.filiereId,
      niveauId: selection.niveauId,
      semestre: selection.semestre,
      moduleId: selection.moduleId,
    }),
    [workspace.affectations, selection.filiereId, selection.niveauId, selection.semestre, selection.moduleId],
  );
  const elementOptions = useMemo(() => buildTeacherOptions(scopedForElements).elements, [scopedForElements]);

  useEffect(() => {
    if (loading) return;
    const currentFormationExists = options.formationTypes.some((item: any) => item.type === selection.formationType);
    const nextFormationType = currentFormationExists ? selection.formationType : (options.formationTypes[0]?.type || '');
    const candidateFilieres = options.filieres.filter((filiere: any) => !nextFormationType || getFiliereType(filiere) === nextFormationType);
    const currentFiliereExists = candidateFilieres.some((item: any) => String(item.id_filiere) === selection.filiereId);
    const nextFiliere = currentFiliereExists ? selectedFiliere : candidateFilieres[0];
    const nextFiliereId = nextFiliere?.id_filiere ? String(nextFiliere.id_filiere) : '';
    const normalizedFormationType = getFiliereType(nextFiliere) || nextFormationType;
    const scopedByFiliere = filterAffectations(workspace.affectations, { formationType: normalizedFormationType, filiereId: nextFiliereId });
    const filiereScopedOptions = buildTeacherOptions(scopedByFiliere);
    const currentNiveauExists = filiereScopedOptions.niveaux.some((item: any) => String(item.id_niveau) === selection.niveauId);
    const nextNiveauId = currentNiveauExists ? selection.niveauId : (filiereScopedOptions.niveaux[0]?.id_niveau ? String(filiereScopedOptions.niveaux[0].id_niveau) : '');
    const scopedByNiveau = filterAffectations(scopedByFiliere, { niveauId: nextNiveauId });
    const niveauScopedOptions = buildTeacherOptions(scopedByNiveau);
    const currentSemestreExists = niveauScopedOptions.semestres.includes(selection.semestre);
    const nextSemestre = currentSemestreExists ? selection.semestre : (niveauScopedOptions.semestres[0] || '');
    const scopedBySemestre = filterAffectations(scopedByNiveau, { semestre: nextSemestre });
    const semestreScopedOptions = buildTeacherOptions(scopedBySemestre);
    const currentModuleExists = semestreScopedOptions.modules.some((item: any) => String(item.id_module) === selection.moduleId);
    const nextModuleId = currentModuleExists ? selection.moduleId : (semestreScopedOptions.modules[0]?.id_module ? String(semestreScopedOptions.modules[0].id_module) : '');
    const scopedByModule = filterAffectations(scopedBySemestre, { moduleId: nextModuleId });
    const moduleScopedOptions = buildTeacherOptions(scopedByModule);
    const currentElementExists = moduleScopedOptions.elements.some((item: any) => String(item.id_element) === selection.elementId);
    const nextElementId = currentElementExists ? selection.elementId : (moduleScopedOptions.elements[0]?.id_element ? String(moduleScopedOptions.elements[0].id_element) : '');

    if (normalizedFormationType !== selection.formationType || nextFiliereId !== selection.filiereId || nextNiveauId !== selection.niveauId || nextSemestre !== selection.semestre || selection.groupeId || nextModuleId !== selection.moduleId || nextElementId !== selection.elementId) {
      setSelection((prev) => ({ ...prev, formationType: normalizedFormationType, filiereId: nextFiliereId, niveauId: nextNiveauId, semestre: nextSemestre, groupeId: '', moduleId: nextModuleId, elementId: nextElementId }));
    }
  }, [loading, workspace.affectations, options.formationTypes, options.filieres, selectedFiliere, selection.formationType, selection.filiereId, selection.niveauId, selection.semestre, selection.groupeId, selection.moduleId, selection.elementId]);

  const professorElementIds = useMemo(
    () => new Set((workspace.affectations || []).map((affectation: any) => Number(affectation.element?.id_element || affectation.element_id)).filter(Boolean)),
    [workspace.affectations],
  );
  const professorFiliereIds = useMemo(
    () => new Set((workspace.affectations || []).flatMap(getFilieresFromAffectation).map((filiere: any) => String(filiere.id_filiere))),
    [workspace.affectations],
  );
  const selectedElement = elementOptions.find((element: any) => String(element.id_element) === selection.elementId);
  const hasModuleAssignment = useMemo(
    () => Boolean(
      selection.moduleId &&
      filterAffectations(workspace.affectations, {
        filiereId: selection.filiereId,
        niveauId: selection.niveauId,
        semestre: selection.semestre,
        moduleId: selection.moduleId,
      }).length,
    ),
    [workspace.affectations, selection.filiereId, selection.niveauId, selection.semestre, selection.moduleId],
  );
  const filteredStudents = useMemo(
    () => hasModuleAssignment ? filterStudents(students, selection) : [],
    [hasModuleAssignment, students, selection],
  );
  const filteredHistory = useMemo(() => {
    const term = search.trim().toLowerCase();
    return history.filter((absence) => {
      const person = absence.etudiant?.personne || {};
      const inscription = absence.etudiant?.inscriptions?.[0] || {};
      const absenceElementId = Number(absence.element_id || absence.element?.id_element);
      const inscriptionFiliereId = String(inscription.filiere_id || inscription.filiere?.id_filiere || '');
      const haystack = [
        person.prenom,
        person.nom,
        absence.etudiant?.code_apogee,
        inscription.filiere?.nom,
        inscription.groupe?.numero,
        absence.element?.nom,
      ].join(' ').toLowerCase();
      return (
        professorElementIds.has(absenceElementId) &&
        (!selection.filiereId ? professorFiliereIds.has(inscriptionFiliereId) : inscriptionFiliereId === selection.filiereId) &&
        (!term || haystack.includes(term)) &&
        (!statusFilter || (statusFilter === 'JUSTIFIEE') === !!absence.est_justifiee)
      );
    });
  }, [history, search, statusFilter, professorElementIds, professorFiliereIds, selection.filiereId]);

  const historySessions = useMemo(() => {
    const grouped = new Map<string, any>();
    filteredHistory.forEach((absence) => {
      const inscription = absence.etudiant?.inscriptions?.[0] || {};
      const dateKey = formatAbsenceDateKey(absence.date_absence);
      const timeRange = extractSessionTime(absence.motif);
      const elementId = absence.element_id || absence.element?.id_element || '';
      const filiereId = inscription.filiere_id || inscription.filiere?.id_filiere || '';
      const niveauId = inscription.niveau_id || inscription.niveau?.id_niveau || '';
      const groupeId = absence.groupe_id || absence.groupe?.id_groupe || inscription.groupe_id || inscription.groupe?.id_groupe || '';
      const key = [dateKey, timeRange, elementId, filiereId, niveauId, groupeId].join('|');

      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          dateKey,
          dateLabel: formatAbsenceDate(absence.date_absence),
          timeRange,
          element: absence.element,
          module: absence.element?.module,
          filiere: inscription.filiere,
          niveau: inscription.niveau,
          groupLabel: getAbsenceGroupLabel(absence.groupe || inscription),
          rows: [],
        });
      }
      grouped.get(key).rows.push(absence);
    });

    return Array.from(grouped.values())
      .map((session) => {
        const justifiedCount = session.rows.filter((absence: any) => absence.est_justifiee).length;
        const status = justifiedCount === session.rows.length
          ? 'JUSTIFIEE'
          : justifiedCount > 0
            ? 'PARTIELLE'
            : 'NON_JUSTIFIEE';
        return { ...session, justifiedCount, status };
      })
      .sort((a, b) => `${b.dateKey} ${b.timeRange}`.localeCompare(`${a.dateKey} ${a.timeRange}`));
  }, [filteredHistory]);

  const setStudentStatus = (studentId: number, status: AttendanceStatus) => {
    setStatuses((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSave = async () => {
    if (!hasModuleAssignment || !selection.elementId) {
      alert('Aucun module affecte ne permet de valider cet appel.');
      return;
    }
    const absentIds = Object.entries(statuses)
      .filter(([, status]) => status === 'ABSENT')
      .map(([id]) => Number(id));

    try {
      setSubmitting(true);
      await Promise.all(absentIds.map((studentId) => api.createAbsence({
        etudiant_id: studentId,
        element_id: Number(selection.elementId),
        ...(selection.groupeId ? { groupe_id: Number(selection.groupeId) } : {}),
        date_absence: dateAbsence,
        motif: `Absence non justifiee - ${heureDebut}-${heureFin}`,
      })));

      const absenceData = await api.getAbsences({
        limit: 500,
        ...(workspace.academicYear?.id_annee ? { anneeId: workspace.academicYear.id_annee } : {}),
      });
      setHistory(toArray(absenceData));
      setStatuses({});
      alert(absentIds.length ? 'Absences enregistrees.' : 'Appel valide: aucun absent enregistre.');
    } catch (error) {
      console.error('Failed to save attendance:', error);
      alert("Erreur lors de l'enregistrement de l'appel.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement de la feuille d'appel...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Gestion des Presences</h1>
          <p className={styles.subtitle}>Selectionnez la classe, marquez les presents et absents, puis validez l'appel.</p>
        </div>
        <button className={styles.primaryBtn} onClick={handleSave} disabled={submitting || !hasModuleAssignment || !selection.elementId}>
          {submitting ? <Loader2 className={styles.spinnerSmall} /> : <Save size={18} />}
          Valider les presences
        </button>
      </header>

      <section className={styles.panel}>
        <div className={styles.formGrid}>
          <Field label="Filiere">
            <select
              value={selection.filiereId}
              onChange={(e) => {
                const nextFiliere = options.filieres.find((filiere: any) => String(filiere.id_filiere) === e.target.value);
                setSelection({
                  ...selection,
                  filiereId: e.target.value,
                  formationType: getFiliereType(nextFiliere),
                  niveauId: '',
                  semestre: '',
                  groupeId: '',
                  moduleId: '',
                  elementId: '',
                });
              }}
              className={styles.select}
            >
              {!filiereOptions.length && <option value="">Aucune filiere affectee</option>}
              {filiereOptions.map((filiere: any) => <option key={filiere.id_filiere} value={filiere.id_filiere}>{filiere.nom}</option>)}
            </select>
          </Field>
          <Field label="Type de formation">
            <select value={selection.formationType} onChange={(e) => setSelection({ ...selection, formationType: e.target.value, filiereId: '', niveauId: '', semestre: '', groupeId: '', moduleId: '', elementId: '' })} className={styles.select}>
              {!formationOptions.length && <option value="">Aucun type</option>}
              {formationOptions.map((item: any) => <option key={item.type} value={item.type}>{item.label}</option>)}
            </select>
          </Field>
          <Field label="Niveau">
            <select value={selection.niveauId} onChange={(e) => setSelection({ ...selection, niveauId: e.target.value, semestre: '', groupeId: '', moduleId: '', elementId: '' })} className={styles.select}>
              {!niveauOptions.length && <option value="">Aucun niveau</option>}
              {niveauOptions.map((niveau: any) => <option key={niveau.id_niveau} value={niveau.id_niveau}>{niveau.nom || niveau.code}</option>)}
            </select>
          </Field>
          <Field label="Semestre">
            <select value={selection.semestre} onChange={(e) => setSelection({ ...selection, semestre: e.target.value, groupeId: '', moduleId: '', elementId: '' })} className={styles.select}>
              {!semesterOptions.length && <option value="">Aucun semestre</option>}
              {(semesterOptions.length ? semesterOptions : semesters).map((semestre) => <option key={semestre} value={semestre}>{semestre}</option>)}
            </select>
          </Field>
          <Field label="Groupe TD / TP">
            <select value={selection.groupeId} onChange={(e) => setSelection({ ...selection, groupeId: e.target.value })} className={styles.select}>
              <option value="">Toute la section</option>
              {groupeOptions.map((groupe: any) => <option key={groupe.id_groupe} value={groupe.id_groupe}>{groupe.type || 'Groupe'} {groupe.numero}</option>)}
            </select>
          </Field>
          <Field label="Module">
            <select value={selection.moduleId} onChange={(e) => setSelection({ ...selection, moduleId: e.target.value, elementId: '' })} className={styles.select}>
              {!moduleOptions.length && <option value="">Aucun module</option>}
              {moduleOptions.map((module: any) => <option key={module.id_module} value={module.id_module}>{module.nom}</option>)}
            </select>
          </Field>
          <Field label="Element">
            <select value={selection.elementId} onChange={(e) => setSelection({ ...selection, elementId: e.target.value })} className={styles.select}>
              {!elementOptions.length && <option value="">Aucun element</option>}
              {elementOptions.map((element: any) => <option key={element.id_element} value={element.id_element}>{element.nom}</option>)}
            </select>
          </Field>
          <Field label="Date">
            <input type="date" value={dateAbsence} onChange={(e) => setDateAbsence(e.target.value)} className={styles.input} />
          </Field>
          <Field label="Heure debut">
            <input type="time" value={heureDebut} onChange={(e) => setHeureDebut(e.target.value)} className={styles.input} />
          </Field>
          <Field label="Heure fin">
            <input type="time" value={heureFin} onChange={(e) => setHeureFin(e.target.value)} className={styles.input} />
          </Field>
        </div>
      </section>

      <section className={styles.splitGrid}>
        <div className={styles.tableCard}>
          <div className={styles.cardHeader}>
            <h2>Feuille d'appel</h2>
            <span>{filteredStudents.length} etudiants</span>
          </div>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Etudiant</th>
                <th>Groupe</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student) => {
                const id = studentIdOf(student);
                const inscription = getCurrentInscription(student);
                const status = statuses[id] || 'PRESENT';
                return (
                  <tr key={id}>
                    <td>
                      <strong>{studentNameOf(student)}</strong>
                    </td>
                    <td>{selection.groupeId ? `${groupeOptions.find((group: any) => String(group.id_groupe) === selection.groupeId)?.type || 'Groupe'} ${groupeOptions.find((group: any) => String(group.id_groupe) === selection.groupeId)?.numero || '-'}` : getAbsenceGroupLabel(inscription)}</td>
                    <td>
                      <span className={`${styles.badge} ${status === 'ABSENT' ? styles.badgeDanger : styles.badgeSuccess}`}>
                        {status === 'ABSENT' ? 'Absent' : 'Present'}
                      </span>
                    </td>
                    <td>
                      <div className={styles.inlineActions}>
                        <button className={styles.iconAction} onClick={() => setStudentStatus(id, 'PRESENT')}><UserCheck size={16} /> Present</button>
                        <button className={styles.iconActionDanger} onClick={() => setStudentStatus(id, 'ABSENT')}><UserX size={16} /> Absent</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!filteredStudents.length && <tr><td colSpan={4} className={styles.emptyCell}>Aucun etudiant trouve pour ces criteres.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className={styles.summaryPanel}>
          <h2>Resume de l'appel</h2>
          <div className={styles.summaryItem}><CheckCircle size={18} /> Presents: {filteredStudents.length - Object.values(statuses).filter((s) => s === 'ABSENT').length}</div>
          <div className={styles.summaryItem}><AlertCircle size={18} /> Absents: {Object.values(statuses).filter((s) => s === 'ABSENT').length}</div>
          <div className={styles.summaryItem}><Calendar size={18} /> {dateAbsence} - {heureDebut}/{heureFin}</div>
          <p className={styles.muted}>Element: {selectedElement?.nom || '-'}</p>
        </div>
      </section>

      <section className={styles.tableCard}>
        <div className={styles.cardHeader}>
          <h2>Historique des absences</h2>
          <div className={styles.inlineActions}>
            <div className={styles.searchBox}><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher..." /></div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={styles.select}>
              <option value="">Tous statuts</option>
              <option value="NON_JUSTIFIEE">Non justifiees</option>
              <option value="JUSTIFIEE">Justifiees</option>
            </select>
          </div>
        </div>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Date</th>
              <th>Horaire</th>
              <th>Element</th>
              <th>Groupe</th>
              <th>Absents</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {historySessions.map((session) => {
              const statusLabel = session.status === 'JUSTIFIEE' ? 'Justifiee' : session.status === 'PARTIELLE' ? 'Partielle' : 'Non justifiee';
              const statusClass = session.status === 'JUSTIFIEE' ? styles.badgeSuccess : session.status === 'PARTIELLE' ? styles.badgeInfo : styles.badgeWarning;
              return (
                <tr key={session.key}>
                  <td>{session.dateLabel}</td>
                  <td>{session.timeRange}</td>
                  <td>
                    <strong>{session.element?.nom || '-'}</strong>
                    <p className={styles.muted}>{session.module?.nom || ''}</p>
                  </td>
                  <td>{session.groupLabel}</td>
                  <td><strong>{session.rows.length}</strong></td>
                  <td><span className={`${styles.badge} ${statusClass}`}>{statusLabel}</span></td>
                  <td><button className={styles.iconAction} onClick={() => setSelectedSession(session)}>Consulter</button></td>
                </tr>
              );
            })}
            {!historySessions.length && <tr><td colSpan={7} className={styles.emptyCell}>Aucune absence dans l'historique.</td></tr>}
          </tbody>
        </table>
      </section>

      {selectedSession && (
        <div className={styles.modalOverlay}>
          <div className={styles.profilePanel}>
            <div className={styles.profileHeader}>
              <div>
                <h2>Details de la seance</h2>
                <p>{selectedSession.dateLabel} - {selectedSession.timeRange}</p>
              </div>
              <button type="button" className={styles.closeButton} onClick={() => setSelectedSession(null)} aria-label="Fermer">
                <X size={18} />
              </button>
            </div>

            <div className={styles.profileGrid}>
              <div><span>Filiere</span><strong>{selectedSession.filiere?.nom || '-'}</strong></div>
              <div><span>Niveau</span><strong>{selectedSession.niveau?.nom || '-'}</strong></div>
              <div><span>Module</span><strong>{selectedSession.module?.nom || '-'}</strong></div>
              <div><span>Element</span><strong>{selectedSession.element?.nom || '-'}</strong></div>
              <div><span>Groupe</span><strong>{selectedSession.groupLabel}</strong></div>
              <div><span>Absents</span><strong>{selectedSession.rows.length}</strong></div>
            </div>

            <div style={{ padding: '0 1.25rem 1.25rem' }}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Etudiant</th>
                    <th>Groupe</th>
                    <th>Statut</th>
                    <th>Motif</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSession.rows.map((absence: any) => {
                    const inscription = absence.etudiant?.inscriptions?.[0] || {};
                    return (
                      <tr key={absence.id_absence}>
                        <td>
                          <strong>{getAbsenceStudentName(absence)}</strong>
                          <p className={styles.muted}>{absence.etudiant?.code_apogee || '-'}</p>
                        </td>
                        <td>{getAbsenceGroupLabel(inscription)}</td>
                        <td>
                          <span className={`${styles.badge} ${absence.est_justifiee ? styles.badgeSuccess : styles.badgeWarning}`}>
                            {absence.est_justifiee ? 'Justifiee' : 'Non justifiee'}
                          </span>
                        </td>
                        <td>{absence.motif || '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className={styles.field}>
    <span>{label}</span>
    {children}
  </label>
);

export default TeacherAbsences;
