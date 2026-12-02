import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileDown, Loader2, Save, Search } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import styles from './TeacherCommon.module.css';
import {
  buildTeacherOptions,
  emptySelection,
  filterAffectations,
  loadLocalList,
  loadTeacherWorkspace,
  saveLocalList,
  semesters,
  type TeacherSelection,
} from './teacherWorkspace';

const STORAGE_KEY = 'uib_teacher_logbook';

const safeFileName = (value: string) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-zA-Z0-9-_]+/g, '_')
  .replace(/^_+|_+$/g, '')
  .toLowerCase();

const addPdfFooter = (doc: jsPDF) => {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Page ${page} / ${totalPages}`, pageWidth - 14, pageHeight - 10, { align: 'right' });
  }
};

const addPdfHeader = (doc: jsPDF, title: string, subtitle: string) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(15, 53, 88);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 13);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(subtitle, 14, 20);
  doc.setTextColor(15, 23, 42);
};

const normalizeEntry = (entry: any) => {
  const person = entry.prof?.personne || {};
  return {
    ...entry,
    id: String(entry.id || entry.id_cahier || Date.now()),
    profId: entry.prof_id || entry.profId,
    prof: [person.prenom, person.nom].filter(Boolean).join(' ') || entry.prof || '-',
    cycle: entry.cycle || '-',
    filiereId: String(entry.filiere_id || entry.filiereId || ''),
    filiere: entry.filiere?.nom || entry.filiere || '-',
    semestre: entry.semestre || 'S1',
    moduleId: String(entry.element?.module?.id_module || entry.moduleId || ''),
    module: entry.element?.module?.nom || entry.module || '-',
    elementId: String(entry.element_id || entry.elementId || ''),
    element: entry.element?.nom || entry.element || '-',
    groupeId: String(entry.groupe_id || entry.groupeId || ''),
    groupe: entry.groupe?.numero ? `${entry.groupe.type || 'Groupe'} ${entry.groupe.numero}` : (entry.groupe || 'Tous les groupes'),
    date: String(entry.date || entry.date_seance || '').slice(0, 10),
    heureDebut: entry.heure_debut || entry.heureDebut || '',
    heureFin: entry.heure_fin || entry.heureFin || '',
    activities: entry.activites || entry.activities || '',
    objectives: entry.objectifs || entry.objectives || '',
    createdAt: entry.created_at || entry.createdAt || new Date().toISOString(),
  };
};

const TeacherLogbook: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [workspace, setWorkspace] = useState<any>({ affectations: [] });
  const [entries, setEntries] = useState<any[]>([]);
  const [selection, setSelection] = useState<TeacherSelection>({ ...emptySelection, semestre: 'S1' });
  const [cycle, setCycle] = useState('Cycle normal');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [heureDebut, setHeureDebut] = useState('08:30');
  const [heureFin, setHeureFin] = useState('10:30');
  const [activities, setActivities] = useState('');
  const [objectives, setObjectives] = useState('');
  const [search, setSearch] = useState('');
  const [semestreFilter, setSemestreFilter] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [elementFilter, setElementFilter] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const ws = await loadTeacherWorkspace(user?.prof_id);
        const options = buildTeacherOptions(ws.affectations);
        const profId = ws.professor?.id_prof || user?.prof_id;
        setWorkspace(ws);
        try {
          const serverEntries = profId && ws.academicYear?.id_annee
            ? await api.getCahiersTextes({ profId, anneeId: ws.academicYear.id_annee })
            : [];
          setEntries((Array.isArray(serverEntries) ? serverEntries : []).map(normalizeEntry));
        } catch (err) {
          console.warn('Failed to load logbook from API, using local cache:', err);
          setEntries(loadLocalList(STORAGE_KEY).map(normalizeEntry));
        }
        setSelection({
          ...emptySelection,
          filiereId: options.filieres[0]?.id_filiere ? String(options.filieres[0].id_filiere) : '',
          groupeId: options.groupes[0]?.id_groupe ? String(options.groupes[0].id_groupe) : '',
          moduleId: options.modules[0]?.id_module ? String(options.modules[0].id_module) : '',
          elementId: options.elements[0]?.id_element ? String(options.elements[0].id_element) : '',
          semestre: 'S1',
        });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user?.prof_id]);

  const options = useMemo(() => buildTeacherOptions(workspace.affectations), [workspace.affectations]);
  const scopedForModules = useMemo(
    () => filterAffectations(workspace.affectations, { filiereId: selection.filiereId, groupeId: selection.groupeId }),
    [workspace.affectations, selection.filiereId, selection.groupeId],
  );
  const moduleOptions = useMemo(() => buildTeacherOptions(scopedForModules).modules, [scopedForModules]);
  const scopedForElements = useMemo(
    () => filterAffectations(workspace.affectations, {
      filiereId: selection.filiereId,
      groupeId: selection.groupeId,
      moduleId: selection.moduleId,
    }),
    [workspace.affectations, selection.filiereId, selection.groupeId, selection.moduleId],
  );
  const elementOptions = useMemo(() => buildTeacherOptions(scopedForElements).elements, [scopedForElements]);

  useEffect(() => {
    if (loading) return;
    const currentFiliereExists = options.filieres.some((item: any) => String(item.id_filiere) === selection.filiereId);
    const nextFiliereId = currentFiliereExists ? selection.filiereId : (options.filieres[0]?.id_filiere ? String(options.filieres[0].id_filiere) : '');
    const currentModuleExists = moduleOptions.some((item: any) => String(item.id_module) === selection.moduleId);
    const nextModuleId = currentModuleExists ? selection.moduleId : (moduleOptions[0]?.id_module ? String(moduleOptions[0].id_module) : '');
    const currentElementExists = elementOptions.some((item: any) => String(item.id_element) === selection.elementId);
    const nextElementId = currentElementExists ? selection.elementId : (elementOptions[0]?.id_element ? String(elementOptions[0].id_element) : '');

    if (nextFiliereId !== selection.filiereId || nextModuleId !== selection.moduleId || nextElementId !== selection.elementId) {
      setSelection((prev) => ({ ...prev, filiereId: nextFiliereId, moduleId: nextModuleId, elementId: nextElementId }));
    }
  }, [loading, options.filieres, moduleOptions, elementOptions, selection.filiereId, selection.moduleId, selection.elementId]);

  const selectedFiliere = options.filieres.find((item: any) => String(item.id_filiere) === selection.filiereId);
  const selectedModule = moduleOptions.find((item: any) => String(item.id_module) === selection.moduleId);
  const selectedElement = elementOptions.find((item: any) => String(item.id_element) === selection.elementId);
  const selectedGroup = options.groupes.find((item: any) => String(item.id_groupe) === selection.groupeId);
  const selectedAffectation = scopedForElements.find((affectation: any) => {
    const groupMatches = !selection.groupeId || String(affectation.groupe?.id_groupe || '') === selection.groupeId;
    return String(affectation.element?.id_element || '') === selection.elementId && groupMatches;
  }) || scopedForElements[0];

  const historyModuleOptions = useMemo(() => {
    const values = entries.filter((entry) => !semestreFilter || entry.semestre === semestreFilter);
    return Array.from(new Map(values.filter((entry) => entry.moduleId).map((entry) => [entry.moduleId, entry.module])).entries());
  }, [entries, semestreFilter]);

  const historyElementOptions = useMemo(() => {
    const values = entries.filter((entry) =>
      (!semestreFilter || entry.semestre === semestreFilter) &&
      (!moduleFilter || entry.moduleId === moduleFilter),
    );
    return Array.from(new Map(values.filter((entry) => entry.elementId).map((entry) => [entry.elementId, entry.element])).entries());
  }, [entries, semestreFilter, moduleFilter]);

  const reportEntries = useMemo(() => entries
    .filter((entry) =>
      (!semestreFilter || entry.semestre === semestreFilter) &&
      (!moduleFilter || entry.moduleId === moduleFilter) &&
      (!elementFilter || entry.elementId === elementFilter),
    )
    .sort((a, b) => `${a.date} ${a.heureDebut}`.localeCompare(`${b.date} ${b.heureDebut}`)),
  [entries, semestreFilter, moduleFilter, elementFilter]);

  const filteredEntries = useMemo(() => {
    const term = search.trim().toLowerCase();
    return reportEntries.filter((entry) => {
      const haystack = [entry.filiere, entry.module, entry.element, entry.groupe, entry.activities, entry.objectives].join(' ').toLowerCase();
      return !term || haystack.includes(term);
    });
  }, [reportEntries, search]);

  const downloadEntry = (entry: any) => {
    const doc = new jsPDF();
    addPdfHeader(doc, 'Cahier de textes - Seance', 'Universite Internationale Bleue | Espace Professeur');
    autoTable(doc, {
      startY: 35,
      theme: 'grid',
      styles: { fontSize: 9, cellPadding: 3, textColor: [15, 23, 42] },
      headStyles: { fillColor: [239, 246, 255], textColor: [15, 53, 88], fontStyle: 'bold' },
      head: [['Date', 'Horaire', 'Semestre', 'Groupe']],
      body: [[new Date(entry.date).toLocaleDateString('fr-FR'), `${entry.heureDebut} - ${entry.heureFin}`, entry.semestre, entry.groupe]],
    });
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 5,
      theme: 'grid',
      styles: { fontSize: 9, cellPadding: 3 },
      columnStyles: { 0: { cellWidth: 42, fontStyle: 'bold', textColor: [15, 53, 88] } },
      body: [
        ['Filiere', entry.filiere],
        ['Module', entry.module],
        ['Element', entry.element],
        ['Professeur', entry.prof],
        ['Activites de la seance', entry.activities || '-'],
        ['Objectifs pedagogiques', entry.objectives || '-'],
      ],
    });
    addPdfFooter(doc);
    doc.save(`cahier_${safeFileName(entry.element)}_${entry.date}.pdf`);
  };

  const downloadElementReport = () => {
    if (!elementFilter || !reportEntries.length) return;
    const first = reportEntries[0];
    const doc = new jsPDF({ orientation: 'landscape' });
    addPdfHeader(doc, "Rapport du cahier de textes", `${first.module} | ${first.element}`);
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text(`Filiere : ${first.filiere}`, 14, 35);
    doc.text(`Semestre : ${semestreFilter || 'Tous'}  |  Professeur : ${first.prof}  |  Seances : ${reportEntries.length}`, 14, 41);
    autoTable(doc, {
      startY: 47,
      theme: 'grid',
      margin: { left: 14, right: 14, bottom: 14 },
      styles: { fontSize: 8, cellPadding: 2.5, valign: 'top', overflow: 'linebreak' },
      headStyles: { fillColor: [15, 53, 88], textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Date', 'Horaire', 'Groupe', 'Activites realisees', 'Objectifs pedagogiques']],
      body: reportEntries.map((entry) => [
        new Date(entry.date).toLocaleDateString('fr-FR'),
        `${entry.heureDebut} - ${entry.heureFin}`,
        entry.groupe,
        entry.activities || '-',
        entry.objectives || '-',
      ]),
      columnStyles: {
        0: { cellWidth: 24 },
        1: { cellWidth: 27 },
        2: { cellWidth: 30 },
        3: { cellWidth: 94 },
        4: { cellWidth: 94 },
      },
    });
    addPdfFooter(doc);
    doc.save(`rapport_cahier_${safeFileName(first.module)}_${safeFileName(first.element)}.pdf`);
  };

  const handleSave = async () => {
    if (!activities.trim() || !objectives.trim()) {
      alert('Veuillez renseigner les activites et objectifs.');
      return;
    }
    const profId = workspace.professor?.id_prof || user?.prof_id;
    const anneeId = workspace.academicYear?.id_annee;
    if (!profId || !anneeId || !selection.filiereId || !selection.elementId) {
      alert('Veuillez selectionner une filiere, un module et un element valides.');
      return;
    }

    try {
      const saved = await api.createCahierTexte({
        prof_id: Number(profId),
        annee_id: Number(anneeId),
        filiere_id: Number(selection.filiereId),
        element_id: Number(selection.elementId),
        affectation_id: selectedAffectation?.id_affectation,
        niveau_id: selectedAffectation?.niveau_id || selectedAffectation?.niveau?.id_niveau,
        section_id: selectedAffectation?.section_id || selectedAffectation?.section?.id_section,
        groupe_id: selection.groupeId ? Number(selection.groupeId) : (selectedAffectation?.groupe_id || selectedAffectation?.groupe?.id_groupe),
        semestre: selection.semestre,
        cycle,
        date_seance: date,
        heure_debut: heureDebut,
        heure_fin: heureFin,
        activites: activities.trim(),
        objectifs: objectives.trim(),
      });
      const entry = normalizeEntry(saved);
      const next = [entry, ...entries.filter((item) => item.id !== entry.id)];
      setEntries(next);
      saveLocalList(STORAGE_KEY, next);
      setActivities('');
      setObjectives('');
      alert('Seance ajoutee au cahier de textes.');
    } catch (err: any) {
      console.error('Failed to save logbook:', err);
      alert(err?.message || 'Erreur lors de l enregistrement du cahier de textes.');
    }
  };

  if (loading) {
    return <div className={styles.loadingContainer}><Loader2 className={styles.spinner} /><p>Chargement du cahier de textes...</p></div>;
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Cahier de Textes</h1>
          <p className={styles.subtitle}>Renseignez les activites et objectifs de chaque seance enseignee.</p>
        </div>
        <button className={styles.primaryBtn} onClick={handleSave}><Save size={18} /> Enregistrer la seance</button>
      </header>

      <section className={styles.panel}>
        <div className={styles.formGrid}>
          <Field label="Cycle"><input value={cycle} onChange={(e) => setCycle(e.target.value)} className={styles.input} /></Field>
          <Field label="Filiere"><select value={selection.filiereId} onChange={(e) => setSelection({ ...selection, filiereId: e.target.value })} className={styles.select}>{!options.filieres.length && <option value="">Aucune filiere affectee</option>}{options.filieres.map((item: any) => <option key={item.id_filiere} value={item.id_filiere}>{item.nom}</option>)}</select></Field>
          <Field label="Semestre"><select value={selection.semestre} onChange={(e) => setSelection({ ...selection, semestre: e.target.value })} className={styles.select}>{semesters.map((item) => <option key={item} value={item}>{item}</option>)}</select></Field>
          <Field label="Module"><select value={selection.moduleId} onChange={(e) => setSelection({ ...selection, moduleId: e.target.value })} className={styles.select}>{!moduleOptions.length && <option value="">Aucun module</option>}{moduleOptions.map((item: any) => <option key={item.id_module} value={item.id_module}>{item.nom}</option>)}</select></Field>
          <Field label="Element"><select value={selection.elementId} onChange={(e) => setSelection({ ...selection, elementId: e.target.value })} className={styles.select}>{!elementOptions.length && <option value="">Aucun element</option>}{elementOptions.map((item: any) => <option key={item.id_element} value={item.id_element}>{item.nom}</option>)}</select></Field>
          <Field label="Groupe"><select value={selection.groupeId} onChange={(e) => setSelection({ ...selection, groupeId: e.target.value })} className={styles.select}><option value="">Tous</option>{options.groupes.map((item: any) => <option key={item.id_groupe} value={item.id_groupe}>{item.type || 'Groupe'} {item.numero}</option>)}</select></Field>
          <Field label="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={styles.input} /></Field>
          <Field label="Heure debut"><input type="time" value={heureDebut} onChange={(e) => setHeureDebut(e.target.value)} className={styles.input} /></Field>
          <Field label="Heure fin"><input type="time" value={heureFin} onChange={(e) => setHeureFin(e.target.value)} className={styles.input} /></Field>
        </div>
        <div className={styles.formGrid} style={{ marginTop: '1rem' }}>
          <Field label="Activites de la seance"><textarea value={activities} onChange={(e) => setActivities(e.target.value)} className={styles.textarea} /></Field>
          <Field label="Objectifs pedagogiques"><textarea value={objectives} onChange={(e) => setObjectives(e.target.value)} className={styles.textarea} /></Field>
        </div>
      </section>

      <div className={styles.statGrid}>
        <div className={styles.statCard}><span className={styles.statValue}>{entries.length}</span><span className={styles.statLabel}>Seances enregistrees</span></div>
        <div className={styles.statCard}><span className={styles.statValue}>{new Set(entries.map((entry) => entry.elementId)).size}</span><span className={styles.statLabel}>Elements couverts</span></div>
        <div className={styles.statCard}><span className={styles.statValue}>{new Set(entries.map((entry) => entry.groupeId)).size}</span><span className={styles.statLabel}>Groupes concernes</span></div>
      </div>

      <section className={styles.tableCard}>
        <div className={styles.cardHeader}>
          <h2>Historique du cahier de textes</h2>
          <div className={styles.inlineActions}>
            <div className={styles.searchBox}><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher..." /></div>
            <select value={semestreFilter} onChange={(e) => { setSemestreFilter(e.target.value); setModuleFilter(''); setElementFilter(''); }} className={styles.select}><option value="">Tous semestres</option>{semesters.map((item) => <option key={item} value={item}>{item}</option>)}</select>
            <select value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setElementFilter(''); }} className={styles.select}><option value="">Tous modules</option>{historyModuleOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
            <select value={elementFilter} onChange={(e) => setElementFilter(e.target.value)} className={styles.select} disabled={!moduleFilter}><option value="">Tous elements</option>{historyElementOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
            <button className={styles.iconAction} type="button" onClick={downloadElementReport} disabled={!elementFilter || !reportEntries.length} title="Telecharger le rapport complet de cet element"><FileDown size={16} /> Rapport element</button>
          </div>
        </div>
        <table className={styles.table}>
          <thead><tr><th>Date</th><th>Filiere / Groupe</th><th>Module / Element</th><th>Activites</th><th>Objectifs</th><th>Telecharger</th></tr></thead>
          <tbody>
            {filteredEntries.map((entry) => (
              <tr key={entry.id}>
                <td>{new Date(entry.date).toLocaleDateString('fr-FR')}<p className={styles.muted}>{entry.heureDebut} - {entry.heureFin}</p></td>
                <td>{entry.filiere}<p className={styles.muted}>{entry.semestre} - {entry.groupe}</p></td>
                <td>{entry.module}<p className={styles.muted}>{entry.element}</p></td>
                <td>{entry.activities}</td>
                <td>{entry.objectives}</td>
                <td><button className={styles.iconAction} type="button" onClick={() => downloadEntry(entry)} title="Telecharger cette seance"><Download size={15} /> PDF</button></td>
              </tr>
            ))}
            {!filteredEntries.length && <tr><td colSpan={6} className={styles.emptyCell}>Aucune seance enregistree.</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className={styles.field}><span>{label}</span>{children}</label>
);

export default TeacherLogbook;
