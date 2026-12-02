import React, { useState, useEffect, useMemo } from 'react';
import { Search, Loader2, Download, Eye, X, FileText, GraduationCap, UserRound } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { detectAcademicYear } from '../../lib/academicYear';

const EtudiantsList: React.FC = () => {
  const { user } = useAuth();
  const ecoleId = user?.ecole_id;

  const [etudiants, setEtudiants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [cycle, setCycle] = useState('Tous');
  const [filiere, setFiliere] = useState('Toutes');
  const [section, setSection] = useState('Toutes');
  const [niveau, setNiveau] = useState('Tous');
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [studentDetails, setStudentDetails] = useState<any | null>(null);
  const [studentNotes, setStudentNotes] = useState<any[]>([]);
  const [studentDocuments, setStudentDocuments] = useState<any[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [catalogFilieres, setCatalogFilieres] = useState<any[]>([]);
  const [catalogNiveaux, setCatalogNiveaux] = useState<any[]>([]);
  const [catalogModules, setCatalogModules] = useState<any[]>([]);
  const [catalogElements, setCatalogElements] = useState<any[]>([]);
  const [capacityRows, setCapacityRows] = useState<any[]>([]);
  const [activeAnneeId, setActiveAnneeId] = useState<number | null>(null);
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [selectedAnneeId, setSelectedAnneeId] = useState<number | null>(null);
  const [notesPlanModuleIds, setNotesPlanModuleIds] = useState<number[]>([]);
  const [notesElementIds, setNotesElementIds] = useState<number[]>([]);
  const [notesFiliereId, setNotesFiliereId] = useState('');
  const [notesModuleId, setNotesModuleId] = useState('');
  const [notesElementId, setNotesElementId] = useState('');

  const buildStudentQuery = () => {
    const params: any = {
      limit: 500,
      ...(ecoleId ? { ecoleId } : {}),
      ...(selectedAnneeId ? { anneeId: selectedAnneeId } : {}),
    };

    return params;
  };

  useEffect(() => {
    const fetchEtudiants = async () => {
      try {
        setLoading(true);
        setError('');

        const [filieresRes, niveauxRes, modulesRes, elementsRes, anneesRes, capacitiesRes] = await Promise.all([
          api.getFilieres({ limit: 500, ...(ecoleId ? { ecoleId } : {}) }).catch(() => ({ data: [] })),
          api.getNiveauxEtude().catch(() => ({ data: [] })),
          api.getModules({ limit: 500, ...(ecoleId ? { ecoleId } : {}) }).catch(() => ({ data: [] })),
          api.getElements().catch(() => ({ data: [] })),
          api.getAnneesUniversitaires().catch(() => ({ data: [] })),
          api.getFiliereCapacities({ ...(ecoleId ? { ecoleId } : {}) }).catch(() => ({ data: [] })),
        ]);
        const response = await api.getEtudiants(buildStudentQuery());
        setEtudiants(response.data || []);
        setCatalogFilieres(filieresRes.data || []);
        setCatalogNiveaux(niveauxRes.data || niveauxRes || []);
        setCatalogModules(modulesRes.data || []);
        setCatalogElements(elementsRes.data || []);
        setCapacityRows(capacitiesRes.data || []);
        const annees = anneesRes.data || anneesRes || [];
        setAcademicYears(annees);
        const detectedId = detectAcademicYear(annees);
        setActiveAnneeId(detectedId);
        setSelectedAnneeId((current) => current || detectedId || annees?.[0]?.id_annee || null);
      } catch (err) {
        console.error('Failed to fetch students:', err);
        setError("Impossible de charger la liste des étudiants pour le moment.");
        setEtudiants([]);
      } finally {
        setLoading(false);
      }
    };
    fetchEtudiants();
  }, [ecoleId, selectedAnneeId]);

  useEffect(() => {
    const loadFilierePlan = async () => {
      setNotesPlanModuleIds([]);
      setNotesElementIds([]);
      setNotesModuleId('');
      setNotesElementId('');

      const effectiveAnneeId = selectedAnneeId || activeAnneeId;
      if (!notesFiliereId || !effectiveAnneeId) return;

      try {
        const [plan, weights] = await Promise.all([
          api.getPlanEtudes(Number(notesFiliereId), effectiveAnneeId),
          api.getElementFilieres(Number(notesFiliereId)).catch(() => []),
        ]);
        const rows = Array.isArray(plan) ? plan : plan?.data || [];
        setNotesPlanModuleIds(rows.map((row: any) => row.module_id || row.module?.id_module).filter(Boolean));
        setNotesElementIds((weights || []).map((row: any) => row.element_id).filter(Boolean));
      } catch (err) {
        console.error('Failed to fetch filiere plan for notes:', err);
      }
    };

    loadFilierePlan();
  }, [notesFiliereId, activeAnneeId, selectedAnneeId]);

  const exportToCSV = () => {
    const headers = ['Matricule', 'Nom', 'Prénom', 'Email Académique', 'Email Personnel', 'Cycle', 'Filière', 'Section', 'Niveau', 'Campus', 'Statut'];
    const rows = displayed.map(e => [
      e.code_apogee || '',
      e.personne?.nom || '',
      e.personne?.prenom || '',
      e.personne?.email_academique || '',
      e.personne?.email_personnel || '',
      formatCycle(getDisplayFiliere(e, selectedAnneeId)?.type),
      getDisplayFiliere(e, selectedAnneeId)?.nom || 'Admis sans inscription',
      sectionLabel(getStudentInscription(e, selectedAnneeId)),
      getStudentInscription(e, selectedAnneeId)?.niveau?.code || '-',
      e.campus?.nom || '',
      getStudentInscription(e, selectedAnneeId)?.status || 'EN_ATTENTE'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `etudiants_export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const displayed = etudiants.filter(e => {
    const fullName = `${e.personne?.prenom || ''} ${e.personne?.nom || ''}`.toLowerCase();
    const matchSearch = fullName.includes(search.toLowerCase()) || String(e.code_apogee || '').toLowerCase().includes(search.toLowerCase());
    
    const currentInscription = getStudentInscription(e, selectedAnneeId);
    const displayFiliere = getDisplayFiliere(e, selectedAnneeId);
    const matchCycle = cycle === 'Tous' || displayFiliere?.type === cycle;
    const matchFiliere = filiere === 'Toutes' || displayFiliere?.id_filiere?.toString() === filiere;
    const matchSection = section === 'Toutes' || currentInscription?.groupe?.section?.id_section?.toString() === section;
    const matchNiveau = niveau === 'Tous' || currentInscription?.niveau?.id_niveau?.toString() === niveau;
    
    return matchSearch && matchCycle && matchFiliere && matchSection && matchNiveau;
  });

  const selectedFiliere = catalogFilieres.find((item: any) => String(item.id_filiere) === filiere);
  const selectedFiliereType = selectedFiliere?.type || (filiere !== 'Toutes'
    ? capacityRows.find((row: any) => String(row.id_filiere) === filiere)?.type
    : '');

  const scopedCapacityRows = useMemo(() => (
    capacityRows.filter((row: any) => {
      const matchesCycle = cycle === 'Tous' || row.type === cycle;
      const matchesFiliere = filiere === 'Toutes' || String(row.id_filiere) === filiere;
      return matchesCycle && matchesFiliere;
    })
  ), [capacityRows, cycle, filiere]);

  const cycleList = ['Tous', ...Array.from(new Set(catalogFilieres.map(f => f.type).filter(Boolean)))];
  const filieresList = useMemo(() => [
    { id: 'Toutes', label: 'Toutes les filières' },
    ...Array.from(
      new Map(
        catalogFilieres
          .filter(f => cycle === 'Tous' || f.type === cycle)
          .map((f: any) => [String(f.id_filiere), { id: String(f.id_filiere), label: f.nom }]),
      ).values(),
    ),
  ], [catalogFilieres, cycle]);
  const availableSectionItems = useMemo(() => (
    scopedCapacityRows
      .flatMap((row: any) => row.sections || [])
      .filter((sectionItem: any) => (
        niveau === 'Tous' || String(sectionItem.niveau?.id_niveau || sectionItem.niveau_id) === niveau
      ))
  ), [scopedCapacityRows, niveau]);
  const sectionList: Array<{ id: string; label: string; niveauId?: string }> = [
    { id: 'Toutes', label: 'Toutes les sections' },
    ...Array.from(
      new Map(
        availableSectionItems
          .map((s: any) => [s.id_section?.toString(), {
            id: s.id_section?.toString(),
            label: `Section ${s.numero}`,
            niveauId: String(s.niveau?.id_niveau || s.niveau_id || ''),
          }]),
      ).values(),
    ),
  ];
  const configuredNiveaux = useMemo(() => {
    const fromCapacities = scopedCapacityRows.flatMap((row: any) => row.niveaux || []);
    const levels = fromCapacities
      .map((row: any) => row.niveau || row)
      .filter((niveauItem: any) => niveauItem?.id_niveau);
    const source = levels.length
      ? levels
      : catalogNiveaux.filter((niveauItem: any) => niveauMatchesFiliereType(niveauItem, selectedFiliereType || (cycle === 'Tous' ? '' : cycle)));

    return Array.from(
      new Map(source.map((niveauItem: any) => [
        String(niveauItem.id_niveau),
        { id: String(niveauItem.id_niveau), label: niveauItem.code || niveauItem.nom, raw: niveauItem },
      ])).values(),
    ).sort((a: any, b: any) => getLevelOrder(a.raw) - getLevelOrder(b.raw));
  }, [scopedCapacityRows, catalogNiveaux, selectedFiliereType, cycle]);
  const niveauxList = [
    { id: 'Tous', label: 'Tous les niveaux' },
    ...configuredNiveaux,
  ];

  useEffect(() => {
    if (filiere !== 'Toutes' && !filieresList.some((item) => item.id === filiere)) {
      setFiliere('Toutes');
      setSection('Toutes');
      setNiveau('Tous');
    }
  }, [filiere, filieresList]);

  useEffect(() => {
    if (niveau !== 'Tous' && !niveauxList.some((item) => item.id === niveau)) {
      setNiveau('Tous');
      setSection('Toutes');
    }
  }, [niveau, niveauxList]);

  useEffect(() => {
    if (section !== 'Toutes' && !sectionList.some((item) => item.id === section)) {
      setSection('Toutes');
    }
  }, [section, sectionList]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'INSCRIT': return 'bg-emerald-100 text-emerald-700';
      case 'ACTIVE': return 'bg-emerald-100 text-emerald-700';
      case 'ADMIS': return 'bg-emerald-100 text-emerald-700';
      case 'EN_ATTENTE': return 'bg-amber-100 text-amber-700';
      case 'TRANSFERE': return 'bg-blue-100 text-blue-700';
      case 'REFUSE': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const openStudentDetails = async (etudiant: any) => {
    setSelectedStudent(etudiant);
    setDetailsLoading(true);
    setStudentDetails(null);
    setStudentNotes([]);
    setStudentDocuments([]);
    setNotesFiliereId(getDisplayFiliere(etudiant, selectedAnneeId)?.id_filiere?.toString?.() || '');
    setNotesModuleId('');
    setNotesElementId('');
    try {
      const [details, notes, docs] = await Promise.all([
        api.getEtudiant(etudiant.id_etudiant).catch(() => etudiant),
        api.getNotes(etudiant.id_etudiant).catch(() => []),
        api.getDocumentRequests().catch(() => ({ data: [] })),
      ]);
      setStudentDetails(details);
      setStudentNotes(Array.isArray(notes) ? notes : notes.data || []);
      const rawDocs = docs?.data || docs || [];
      setStudentDocuments(Array.isArray(rawDocs) ? rawDocs.filter((d: any) => d.etudiant_id === etudiant.id_etudiant) : []);
    } finally {
      setDetailsLoading(false);
    }
  };

  const selectableModules = notesFiliereId
    ? catalogModules.filter((m: any) => notesPlanModuleIds.includes(m.id_module))
    : [];
  const selectableElements = catalogElements.filter((el: any) => {
    const belongsToSelectedFiliere = !notesFiliereId || notesElementIds.includes(el.id_element);
    const belongsToSelectedModule = !notesModuleId || el.module_id?.toString() === notesModuleId;
    return belongsToSelectedFiliere && belongsToSelectedModule;
  });
  const displayedElementNotes = studentNotes.filter((n: any) => !notesElementId || n.controle?.element_id?.toString() === notesElementId || n.controle?.element?.id_element?.toString() === notesElementId);
  const selectedStudentInscription = getStudentInscription(studentDetails || selectedStudent, selectedAnneeId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestion des Étudiants</h1>
          <p className="text-sm text-gray-500 mt-1">{displayed.length} étudiant(s) affiché(s) sur {etudiants.length}</p>
        </div>
        <button
          onClick={exportToCSV}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Download size={16} /> Exporter CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher par nom..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={selectedAnneeId || ''}
          onChange={e => {
            setSelectedAnneeId(e.target.value ? Number(e.target.value) : null);
            setSection('Toutes');
            setNiveau('Tous');
          }}
          className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        >
          {academicYears.map((annee: any) => (
            <option key={annee.id_annee} value={annee.id_annee}>
              {annee.libelle}{Number(annee.id_annee) === Number(activeAnneeId) ? ' (Active)' : ''}
            </option>
          ))}
        </select>
        <select
          value={cycle}
          onChange={e => {
            setCycle(e.target.value);
            setFiliere('Toutes');
            setSection('Toutes');
            setNiveau('Tous');
          }}
          className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        >
          {cycleList.map(c => <option key={c as string} value={c as string}>{formatCycle(c as string)}</option>)}
        </select>
        <select value={filiere} onChange={e => { setFiliere(e.target.value); setSection('Toutes'); setNiveau('Tous'); }}
          className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
          {filieresList.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
        </select>
        <select
          value={section}
          onChange={e => {
            const nextSection = e.target.value;
            setSection(nextSection);
            const selectedSection = sectionList.find((item) => item.id === nextSection);
            if (selectedSection?.niveauId) {
              setNiveau(selectedSection.niveauId);
            }
          }}
          className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        >
          {sectionList.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <select value={niveau} onChange={e => setNiveau(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
          {niveauxList.map(n => <option key={n.id} value={n.id}>{n.label}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-10 flex flex-col items-center justify-center text-gray-400">
            <Loader2 className="animate-spin mb-2" size={24} />
            <p>Chargement des étudiants...</p>
          </div>
        ) : error ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-red-600">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-3 px-4 py-2 rounded-lg bg-red-50 text-red-700 text-sm font-semibold hover:bg-red-100"
            >
              Recharger
            </button>
          </div>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Nom & Prénom', 'Cycle', 'Filière', 'Section', 'Niveau', 'Campus', 'Statut', 'Actions'].map(h => (
                  <th key={h} className={`px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {displayed.length === 0 ? (
                <tr><td colSpan={8} className="px-5 py-10 text-center text-gray-400 text-sm">Aucun étudiant trouvé</td></tr>
              ) : displayed.map(e => {
                const currentInscription = getStudentInscription(e, selectedAnneeId);
                const displayFiliere = getDisplayFiliere(e, selectedAnneeId);
                const currentSection = currentInscription?.groupe?.section;

                return (
                  <tr key={e.id_etudiant} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3 font-medium text-gray-900">{e.personne?.prenom} {e.personne?.nom}</td>
                    <td className="px-5 py-3 text-gray-600">{formatCycle(displayFiliere?.type)}</td>
                    <td className="px-5 py-3 text-gray-600">
                      <div>{displayFiliere?.nom || 'Non inscrit'}</div>
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {currentInscription ? (
                        <span className={`inline-flex rounded px-2 py-1 text-xs font-bold ${currentSection ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
                          {currentSection?.numero ? `Section ${currentSection.numero}` : 'Non affecté'}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-5 py-3 text-gray-600">{currentInscription?.niveau?.code || '-'}</td>
                    <td className="px-5 py-3 text-gray-600">{e.campus?.nom || e.admission_dossier?.campus?.nom || '-'}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getStatusBadge(currentInscription?.status || e.admission_dossier?.statut || 'EN_ATTENTE')}`}>
                        {currentInscription?.status || e.admission_dossier?.statut || 'EN_ATTENTE'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => openStudentDetails(e)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                      >
                        <Eye size={14} /> Détails
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setSelectedStudent(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[88vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Fiche complète étudiant</h2>
                <p className="text-sm text-gray-500">{selectedStudent.personne?.prenom} {selectedStudent.personne?.nom}</p>
              </div>
              <button onClick={() => setSelectedStudent(null)} className="p-2 text-gray-400 hover:text-gray-700 rounded-lg"><X size={20} /></button>
            </div>

            {detailsLoading ? (
              <div className="p-12 flex flex-col items-center text-gray-400">
                <Loader2 className="animate-spin mb-3" size={28} />
                <p>Chargement de la fiche étudiant...</p>
              </div>
            ) : (
              <div className="p-6 overflow-y-auto max-h-[calc(88vh-76px)] space-y-6">
                <div className="flex flex-wrap items-start gap-5">
                  <div className="w-24 h-24 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center border border-indigo-100">
                    {(studentDetails?.personne?.photo_url || selectedStudent.personne?.photo_url) ? (
                      <img src={studentDetails?.personne?.photo_url || selectedStudent.personne?.photo_url} alt="Photo étudiant" className="w-full h-full rounded-2xl object-cover" />
                    ) : (
                      <UserRound size={38} />
                    )}
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 flex-1">
                    <StudentInfo label="Nom complet" value={`${studentDetails?.personne?.prenom || selectedStudent.personne?.prenom || ''} ${studentDetails?.personne?.nom || selectedStudent.personne?.nom || ''}`} />
                    <StudentInfo label="Email académique" value={studentDetails?.personne?.email_academique || selectedStudent.personne?.email_academique || '-'} />
                    <StudentInfo label="CIN" value={studentDetails?.personne?.cin || selectedStudent.personne?.cin || '-'} />
                    <StudentInfo label="Téléphone" value={studentDetails?.personne?.telephone || '-'} />
                    <StudentInfo label="Campus" value={studentDetails?.campus?.nom || selectedStudent.campus?.nom || '-'} />
                    <StudentInfo label="Adresse" value={studentDetails?.personne?.adresse || '-'} />
                  </div>
                </div>

                <section>
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><GraduationCap size={18} /> Parcours & informations académiques</h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <StudentInfo label="Code Massar" value={studentDetails?.code_massar || selectedStudent.code_massar || '-'} />
                    <StudentInfo label="Série Bac" value={studentDetails?.bac_serie || '-'} />
                    <StudentInfo label="Note Bac" value={studentDetails?.bac_note?.toString?.() || '-'} />
                    <StudentInfo label="Mention Bac" value={studentDetails?.bac_mention || '-'} />
                    <StudentInfo label="Dernier diplôme" value={studentDetails?.dernier_diplome || '-'} />
                    <StudentInfo label="Filière actuelle" value={selectedStudentInscription?.filiere?.nom || getDisplayFiliere(selectedStudent, selectedAnneeId)?.nom || 'Non inscrit'} />
                    <StudentInfo label="Niveau actuel" value={selectedStudentInscription?.niveau?.code || '-'} />
                  </div>
                </section>

                <section>
                  <h3 className="font-semibold text-gray-900 mb-3">Consultation des notes par élément</h3>
                  <p className="text-sm text-gray-500 mb-3">
                    Filière: {selectedStudentInscription?.filiere?.nom || getDisplayFiliere(selectedStudent, selectedAnneeId)?.nom || 'Non inscrit'}
                  </p>
                  <div className="grid md:grid-cols-2 gap-3 mb-4">
                    <select value={notesModuleId} onChange={e => { setNotesModuleId(e.target.value); setNotesElementId(''); }} className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 outline-none">
                      <option value="">Choisir un module</option>
                      {selectableModules.map((m: any) => <option key={m.id_module} value={m.id_module}>{m.code} - {m.nom}</option>)}
                    </select>
                    <select value={notesElementId} onChange={e => setNotesElementId(e.target.value)} className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 outline-none">
                      <option value="">Choisir un élément</option>
                      {selectableElements.map((el: any) => <option key={el.id_element} value={el.id_element}>{el.code} - {el.nom}</option>)}
                    </select>
                  </div>
                  {!notesElementId ? (
                    <p className="text-sm text-gray-500 bg-gray-50 rounded-xl p-4 border border-gray-100">Sélectionnez un module puis un élément pour afficher les notes saisies.</p>
                  ) : displayedElementNotes.length === 0 ? (
                    <p className="text-sm text-gray-500 bg-gray-50 rounded-xl p-4 border border-gray-100">Aucune note saisie pour cet élément.</p>
                  ) : (
                    <div className="rounded-xl border border-gray-100 overflow-hidden">
                      <table className="min-w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            {['Élément/Contrôle', 'Valeur', 'Absent', 'Observation'].map(h => <th key={h} className="px-4 py-2 text-left text-xs text-gray-400 uppercase">{h}</th>)}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {displayedElementNotes.map((n: any) => (
                            <tr key={n.id_note || `${n.controle_id}-${n.etudiant_id}`}>
                              <td className="px-4 py-2 text-gray-700">{n.controle?.element?.nom || n.controle?.type || 'Contrôle'}</td>
                              <td className="px-4 py-2 font-semibold text-gray-900">{n.valeur ?? '-'}</td>
                              <td className="px-4 py-2 text-gray-600">{n.est_absent ? 'Oui' : 'Non'}</td>
                              <td className="px-4 py-2 text-gray-500">{n.observation || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section>
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><FileText size={18} /> Documents saisis par l'étudiant</h3>
                  {studentDocuments.length === 0 ? (
                    <p className="text-sm text-gray-500 bg-gray-50 rounded-xl p-4 border border-gray-100">Aucun document ou demande associée trouvé.</p>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-3">
                      {studentDocuments.map((d: any) => (
                        <div key={d.id_demande || d.id_document || JSON.stringify(d)} className="rounded-xl border border-gray-100 p-4 bg-white">
                          <p className="font-semibold text-gray-900 text-sm">{d.type_document || d.type || 'Document'}</p>
                          <p className="text-xs text-gray-500 mt-1">Statut: {d.statut || d.status || '-'}</p>
                          {d.url && <a href={d.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-indigo-600 mt-2 inline-block">Ouvrir le document</a>}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const getStudentInscription = (etudiant: any, anneeId?: number | null) => {
  const inscriptions = Array.isArray(etudiant?.inscriptions) ? etudiant.inscriptions : [];
  if (!inscriptions.length) return null;

  if (anneeId) {
    const scopedInscription = inscriptions.find((inscription: any) =>
      Number(inscription?.annee_id || inscription?.annee?.id_annee) === Number(anneeId),
    );
    if (scopedInscription) return scopedInscription;
  }

  return inscriptions[0] || null;
};

const getDisplayFiliere = (etudiant: any, anneeId?: number | null) => {
  return getStudentInscription(etudiant, anneeId)?.filiere || null;
};

const normalizeAcademicText = (value?: string | null) =>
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

const niveauMatchesFiliereType = (niveau: any, type?: string) => {
  if (!type) return true;
  const label = normalizeAcademicText(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const keywordMap: Record<string, string[]> = {
    PREPA: ['prepa', 'preparatoire', 'classe preparatoire', 'cycle preparatoire', 'cp1', 'cp2'],
    LICENCE: ['licence'],
    MASTER: ['master'],
    CYCLE_INGENIEUR: ['ingenieur', 'engineering', 'cycle ingenieur', 'ci1', 'ci2', 'ci3'],
  };
  const hasCycleKeyword = (keywordMap[type] || []).some((keyword) => label.includes(keyword));
  if (hasCycleKeyword) return true;
  const mentionsOtherCycle = ['prepa', 'preparatoire', 'licence', 'master', 'ingenieur'].some((keyword) => label.includes(keyword));
  if (mentionsOtherCycle) return false;
  return getLevelOrder(niveau) <= getDurationForFiliereType(type);
};

const formatCycle = (type?: string) => {
  switch (type) {
    case 'PREPA':
      return 'Prépa';
    case 'LICENCE':
      return 'Licence';
    case 'MASTER':
      return 'Master';
    case 'CYCLE_INGENIEUR':
      return 'Cycle ingénieur';
    case 'Tous':
      return 'Tous les cycles';
    default:
      return type || 'Non défini';
  }
};

const sectionLabel = (inscription?: any) => {
  const section = inscription?.groupe?.section;
  return section?.numero ? `Section ${section.numero}` : '-';
};

const StudentInfo = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl bg-gray-50 border border-gray-100 p-3 min-w-0">
    <p className="text-xs font-semibold text-gray-400 uppercase">{label}</p>
    <p className="text-sm font-semibold text-gray-900 mt-1 break-words">{value}</p>
  </div>
);

export default EtudiantsList;
