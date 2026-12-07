import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronRight, Plus, Layers, Book, Hash, Pencil, Trash2, Loader2, Building, Save } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { detectAcademicYear } from '../../lib/academicYear';

// --- Types ---
type Element = { id: number; nom: string; code: string; module_id: number; poids?: number; };
type Semestre = 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6';
type Module = { id: number; nom: string; code: string; elements: Element[]; semestre?: Semestre; };
type FiliereCycle = 'Prepa' | 'Licence' | 'Master' | 'Cycle' | 'Doctorat';
type Filiere = { 
  id: number; 
  nom: string; 
  code: string; 
  type: FiliereCycle; 
  dureeAnnees: number;
  etudiants: number; 
  modules: Module[]; 
  departement_id?: number; 
  departement?: { 
    id_departement: number; 
    nom: string; 
    code: string; 
  }; 
  capacite_max?: number;
};
type FilterType = 'Tous' | FiliereCycle;

const CYCLE_CONFIG: Record<FiliereCycle, { label: string; dbType: 'PREPA' | 'LICENCE' | 'MASTER' | 'CYCLE_INGENIEUR' | 'DOCTORAT'; duration: number; semesters: Semestre[] }> = {
  Prepa: { label: 'Classes préparatoires', dbType: 'PREPA', duration: 2, semesters: ['S1', 'S2', 'S3', 'S4'] },
  Licence: { label: 'Licence', dbType: 'LICENCE', duration: 3, semesters: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'] },
  Master: { label: 'Master', dbType: 'MASTER', duration: 2, semesters: ['S1', 'S2', 'S3', 'S4'] },
  Cycle: { label: 'Ingénierie', dbType: 'CYCLE_INGENIEUR', duration: 3, semesters: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'] },
  Doctorat: { label: 'Doctorat', dbType: 'DOCTORAT', duration: 3, semesters: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'] },
};

const cycleFromDb = (type: string): FiliereCycle => {
  if (type === 'PREPA') return 'Prepa';
  if (type === 'MASTER' || type === 'Master') return 'Master';
  if (type === 'CYCLE_INGENIEUR' || type === 'Cycle' || type === 'CYCLE') return 'Cycle';
  if (type === 'DOCTORAT') return 'Doctorat';
  return 'Licence';
};

const getCycleLevels = (cycle: FiliereCycle) =>
  Array.from({ length: CYCLE_CONFIG[cycle].duration }, (_, index) => ({
    number: index + 1,
    label: `Année ${index + 1}`,
    semestres: [`S${index * 2 + 1}`, `S${index * 2 + 2}`] as Semestre[],
  }));

const levelLabelForSemester = (cycle: FiliereCycle, semestre?: Semestre) => {
  const level = getCycleLevels(cycle).find(item => semestre && item.semestres.includes(semestre));
  return level?.label || 'Niveau non défini';
};

const FormationsManage: React.FC = () => {
  const { user } = useAuth();
  const ecoleId = user?.ecole_id;

  // --- State ---
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [moduleCatalog, setModuleCatalog] = useState<Module[]>([]);
  const [departements, setDepartements] = useState<{ id_departement: number; nom: string; code: string; ecole_id: number }[]>([]);
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [activeAnneeId, setActiveAnneeId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<FilterType>('Tous');
  const [expandedFiliere, setExpandedFiliere] = useState<number | null>(null);
  const [expandedModule, setExpandedModule] = useState<number | null>(null);
  const [draftWeights, setDraftWeights] = useState<Record<string, number>>({});
  const hasLoadedRef = useRef(false);

  // Modals state
  const [showFiliereModal, setShowFiliereModal] = useState(false);
  const [editingFiliere, setEditingFiliere] = useState<Filiere | null>(null);
  
  const [showModuleModal, setShowModuleModal] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [targetFiliereId, setTargetFiliereId] = useState<number | null>(null);
  const [moduleMode, setModuleMode] = useState<'new' | 'existing'>('new');
  const [selectedExistingModuleId, setSelectedExistingModuleId] = useState('');
  const [moduleSemestre, setModuleSemestre] = useState<Semestre>('S1');

  const [showElementModal, setShowElementModal] = useState(false);
  const [editingElement, setEditingElement] = useState<Element | null>(null);
  const [targetModuleId, setTargetModuleId] = useState<number | null>(null);

  // Departments management state
  const [showDeptsModal, setShowDeptsModal] = useState(false);
  const [editingDept, setEditingDept] = useState<{ id_departement: number; nom: string; code: string; ecole_id: number } | null>(null);
  const [deptNom, setDeptNom] = useState('');
  const [deptCode, setDeptCode] = useState('');

  // --- Initial Data Fetch ---
  useEffect(() => {
    fetchData();
  }, [ecoleId]);

  const fetchData = async () => {
    const preserveScroll = hasLoadedRef.current;
    const scrollTop = preserveScroll ? window.scrollY : 0;
    if (!preserveScroll) setLoading(true);
    try {
      // Fetch all entities
      const [filieresRes, modulesRes, elementsRes, departementsRes, anneesRes] = await Promise.all([
        api.getFilieres({ ...(ecoleId ? { ecoleId } : {}) }).catch(() => ({ data: [] })),
        api.getModules({}).catch(() => ({ data: [] })),
        api.getElements().catch(() => ({ data: [] })),
        api.getDepartements().catch(() => ({ data: [] })),
        api.getAnneesUniversitaires().catch(() => ({ data: [] }))
      ]);

      const rawFilieres = filieresRes?.data || [];
      const rawModules = modulesRes?.data || [];
      const rawElements = elementsRes?.data || [];
      const rawDepartements = departementsRes?.data || [];
      const rawAnnees = anneesRes?.data || [];
      setAcademicYears(rawAnnees);
      const selectedAnneeId = detectAcademicYear(rawAnnees);
      setActiveAnneeId(selectedAnneeId);

      // Filter departments by school if ecoleId exists, fallback to all if empty
      const filteredDepts = ecoleId 
        ? rawDepartements.filter((d: any) => d.ecole_id === ecoleId)
        : rawDepartements;
      setDepartements(filteredDepts.length > 0 ? filteredDepts : rawDepartements);

      // Reconstruct tree
      const elementsMapped: Element[] = rawElements.map((e: any) => ({
        id: e.id_element,
        nom: e.nom,
        code: e.code,
        module_id: e.module_id
      }));

      const modulesMapped: Module[] = rawModules.map((m: any) => ({
        id: m.id_module,
        nom: m.nom,
        code: m.code,
        elements: elementsMapped.filter(el => el.module_id === m.id_module)
      }));
      setModuleCatalog(modulesMapped);

      const plansByFiliere = new Map<number, any[]>();
      const weightsByFiliere = new Map<number, Map<number, number>>();
      const elementsByFiliere = new Map<number, Element[]>();
      if (selectedAnneeId) {
        await Promise.all(
          rawFilieres.map(async (f: any) => {
            try {
              const [plans, weights] = await Promise.all([
                api.getPlanEtudes(f.id_filiere, selectedAnneeId),
                api.getElementFilieres(f.id_filiere).catch(() => []),
              ]);
              const mappedWeights = weights || [];
              plansByFiliere.set(f.id_filiere, plans);
              weightsByFiliere.set(
                f.id_filiere,
                new Map(mappedWeights.map((w: any) => [w.element_id, w.poids])),
              );
              elementsByFiliere.set(
                f.id_filiere,
                mappedWeights
                  .map((w: any) => w.element)
                  .filter(Boolean)
                  .map((e: any) => ({
                    id: e.id_element,
                    nom: e.nom,
                    code: e.code,
                    module_id: e.module_id,
                    poids: mappedWeights.find((w: any) => w.element_id === e.id_element)?.poids ?? 100,
                  })),
              );
            } catch {
              plansByFiliere.set(f.id_filiere, []);
              weightsByFiliere.set(f.id_filiere, new Map());
              elementsByFiliere.set(f.id_filiere, []);
            }
          })
        );
      }

      const filieresMapped: Filiere[] = rawFilieres.map((f: any) => {
        const mappedType = cycleFromDb(f.type);
        return {
          id: f.id_filiere,
          nom: f.nom,
          code: f.code || '',
          type: mappedType,
          dureeAnnees: f.duree_annees || CYCLE_CONFIG[mappedType].duration,
          etudiants: f._count?.inscriptions || 0,
          capacite_max: f.capacite_max || undefined,
          modules: (plansByFiliere.get(f.id_filiere) || []).map((plan: any) => {
            const moduleItem = modulesMapped.find(m => m.id === plan.module_id || m.id === plan.module?.id_module);
            const moduleId = plan.module?.id_module || moduleItem?.id;
            const filiereElements = elementsByFiliere.get(f.id_filiere) || [];
            return {
              id: moduleId,
              nom: plan.module?.nom || moduleItem?.nom || 'Module inconnu',
              code: plan.module?.code || moduleItem?.code || '',
              elements: filiereElements
                .filter(el => el.module_id === moduleId)
                .map(el => ({ ...el, poids: weightsByFiliere.get(f.id_filiere)?.get(el.id) ?? 100 })),
              semestre: plan.semestre,
            };
          }).filter((m: Module) => Boolean(m.id)),
          departement_id: f.departement_id,
          departement: f.departement
        };
      });

      setFilieres(filieresMapped);
      setDraftWeights({});
    } catch (err) {
      console.error('Erreur lors du chargement des données', err);
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
      if (preserveScroll) {
        window.requestAnimationFrame(() => window.scrollTo({ top: scrollTop, behavior: 'auto' }));
      }
    }
  };

  // --- Accordion Logic ---
  const toggleFiliere = (id: number) => {
    setExpandedFiliere(prev => prev === id ? null : id);
    setExpandedModule(null);
  };
  const toggleModule = (id: number) => setExpandedModule(prev => prev === id ? null : id);

  // --- CRUD: Filière ---
  const handleAddFiliereClick = () => { setEditingFiliere(null); setShowFiliereModal(true); };
  const handleEditFiliereClick = (filiere: Filiere, e: React.MouseEvent) => { e.stopPropagation(); setEditingFiliere(filiere); setShowFiliereModal(true); };
  const handleDeleteFiliere = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Êtes-vous sûr de vouloir supprimer cette filière ?")) {
      try {
        await api.deleteFiliere(id);
        fetchData();
        if (expandedFiliere === id) setExpandedFiliere(null);
      } catch (err) {
        alert("Erreur lors de la suppression de la filière.");
      }
    }
  };
  const saveFiliere = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const nom = fd.get('nom') as string;
    const code = fd.get('code') as string;
    const typeUI = fd.get('type') as FiliereCycle;
    const departement_id = Number(fd.get('departement_id'));
    const cycleConfig = CYCLE_CONFIG[typeUI];
    const capMaxVal = fd.get('capacite_max');
    const capacite_max = capMaxVal ? Number(capMaxVal) : undefined;

    try {
      if (editingFiliere) {
        await api.updateFiliere(editingFiliere.id, {
          nom,
          code,
          type: cycleConfig.dbType,
          departement_id,
          duree_annees: cycleConfig.duration,
          capacite_max: capacite_max || null as any,
        });
      } else {
        await api.createFiliere({
          nom,
          code,
          type: cycleConfig.dbType,
          departement_id,
          duree_annees: cycleConfig.duration,
          capacite_max: capacite_max || undefined,
        });
      }
      fetchData();
      setShowFiliereModal(false);
    } catch (err) {
      alert("Erreur lors de la sauvegarde de la filière. Veuillez vérifier que le département existe et que le code est unique.");
    }
  };

  // --- CRUD: Département ---
  const saveDepartement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptNom.trim() || !deptCode.trim()) {
      alert("Le nom et le code du département sont requis.");
      return;
    }

    try {
      const parentSchoolId = ecoleId || 1; // fallback to 1 if no user.ecole_id
      if (editingDept) {
        await api.updateDepartement(editingDept.id_departement, {
          nom: deptNom.trim(),
          code: deptCode.trim(),
        });
      } else {
        await api.createDepartement({
          nom: deptNom.trim(),
          code: deptCode.trim(),
          ecole_id: parentSchoolId,
        });
      }
      // Reset form & state
      setEditingDept(null);
      setDeptNom('');
      setDeptCode('');
      // Reload everything
      fetchData();
    } catch (err) {
      alert("Erreur lors de la sauvegarde du département. Assurez-vous que le code est unique.");
    }
  };

  const handleEditDeptClick = (dept: any) => {
    setEditingDept(dept);
    setDeptNom(dept.nom);
    setDeptCode(dept.code);
  };

  const handleCancelDeptEdit = () => {
    setEditingDept(null);
    setDeptNom('');
    setDeptCode('');
  };

  const handleDeleteDept = async (id: number) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce département ? Toutes les filières rattachées risquent d'être impactées.")) {
      try {
        await api.deleteDepartement(id);
        fetchData();
        handleCancelDeptEdit();
      } catch (err) {
        alert("Impossible de supprimer ce département car il est probablement lié à des filières existantes.");
      }
    }
  };

  // --- CRUD: Module ---
  const handleAddModuleClick = (filiereId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setTargetFiliereId(filiereId);
    setEditingModule(null);
    setModuleMode('new');
    setSelectedExistingModuleId('');
    setModuleSemestre('S1');
    setShowModuleModal(true);
  };
  const handleEditModuleClick = (filiereId: number, module: Module, e: React.MouseEvent) => {
    e.stopPropagation();
    setTargetFiliereId(filiereId);
    setEditingModule(module);
    setModuleMode('new');
    setModuleSemestre(module.semestre || 'S1');
    setShowModuleModal(true);
  };
  const handleDeleteModule = async (filiereId: number, moduleId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const moduleItem = filieres.find(f => f.id === filiereId)?.modules.find(m => m.id === moduleId);
    if (confirm("Retirer ce module du plan d'études de cette filière ?")) {
      try {
        if (!activeAnneeId || !moduleItem?.semestre) throw new Error('Année universitaire ou semestre introuvable');
        await api.removePlanEtude({
          filiere_id: filiereId,
          module_id: moduleId,
          annee_id: activeAnneeId,
          semestre: moduleItem.semestre,
        });
        fetchData();
      } catch (err) {
        alert("Erreur lors du retrait du module de la filière.");
      }
    }
  };
  const saveModule = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const nom = fd.get('nom') as string;
    const code = (fd.get('code') as string) || `MOD-${Date.now()}`;
    const semestre = fd.get('semestre') as Semestre;
    
    try {
      if (editingModule) {
        await api.updateModule(editingModule.id, { nom, code });
        if (!targetFiliereId || !activeAnneeId) throw new Error('Filière ou année universitaire introuvable');
        if (semestre !== editingModule.semestre) {
          await api.updatePlanEtudeSemester({
            filiere_id: targetFiliereId,
            module_id: editingModule.id,
            annee_id: activeAnneeId,
            semestre,
          });
        }
      } else {
        if (!targetFiliereId || !activeAnneeId) throw new Error('Filière ou année universitaire introuvable');
        let moduleId = Number(selectedExistingModuleId);
        if (moduleMode === 'new') {
          const created = await api.createModule({ nom, code });
          moduleId = created.id_module;
        }
        await api.createPlanEtude({
          filiere_id: targetFiliereId,
          module_id: moduleId,
          annee_id: activeAnneeId,
          semestre,
        });
      }
      fetchData();
      setShowModuleModal(false);
    } catch (err) {
      alert("Erreur lors de la sauvegarde du module. Vérifiez le code et l'association au plan d'études.");
    }
  };

  // --- CRUD: Élément ---
  const handleAddElementClick = (filiereId: number, moduleId: number, e: React.MouseEvent) => { e.stopPropagation(); setTargetFiliereId(filiereId); setTargetModuleId(moduleId); setEditingElement(null); setShowElementModal(true); };
  const handleEditElementClick = (filiereId: number, moduleId: number, element: Element, e: React.MouseEvent) => { e.stopPropagation(); setTargetFiliereId(filiereId); setTargetModuleId(moduleId); setEditingElement(element); setShowElementModal(true); };
  const handleDeleteElement = async (filiereId: number, moduleId: number, elementId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Supprimer cet élément ?")) {
      try {
        await api.removeElementFiliere(elementId, filiereId);
        fetchData();
      } catch (err) {
        alert("Erreur lors de la suppression de l'élément.");
      }
    }
  };
  const saveElement = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const nom = fd.get('nom') as string;
    const code = fd.get('code') as string;
    const poids = Number(fd.get('poids'));

    if (!Number.isInteger(poids) || poids < 0 || poids > 100) {
      alert("La ponderation doit etre un pourcentage entre 0 et 100.");
      return;
    }
    
    try {
      if (editingElement) {
        await api.updateElement(editingElement.id, { nom, code });
        if (targetFiliereId) {
          await api.upsertElementFiliere({
            element_id: editingElement.id,
            filiere_id: targetFiliereId,
            poids,
          });
        }
      } else {
        if (targetModuleId && targetFiliereId) {
          const moduleItem = filieres
            .find(f => f.id === targetFiliereId)
            ?.modules.find(m => m.id === targetModuleId);
          if (moduleItem && getModuleWeightSum(targetFiliereId, moduleItem) + poids > 100) {
            alert("Le total des ponderations de ce module ne peut pas depasser 100%.");
            return;
          }

          const created = await api.createElement({ module_id: targetModuleId, nom, code });
          await api.upsertElementFiliere({
            element_id: created.id_element,
            filiere_id: targetFiliereId,
            poids,
          });
        }
      }
      fetchData();
      setShowElementModal(false);
    } catch (err) {
      alert("Erreur lors de la sauvegarde de l'élément.");
    }
  };

  const getWeightKey = (filiereId: number, elementId: number) => `${filiereId}:${elementId}`;

  const getDraftWeight = (filiereId: number, element: Element) => {
    const key = getWeightKey(filiereId, element.id);
    return draftWeights[key] ?? element.poids ?? 100;
  };

  const updateDraftWeight = (filiereId: number, elementId: number, poids: number) => {
    const value = Math.min(100, Math.max(0, Number.isFinite(poids) ? poids : 0));
    setDraftWeights(prev => ({ ...prev, [getWeightKey(filiereId, elementId)]: value }));
  };

  const getModuleWeightSum = (filiereId: number, module: Module) => {
    return module.elements.reduce((sum, el) => sum + getDraftWeight(filiereId, el), 0);
  };

  const getRemainingWeightForNewElement = (filiereId: number, module: Module) => {
    return Math.max(0, 100 - getModuleWeightSum(filiereId, module));
  };

  const saveModuleWeights = async (filiereId: number, module: Module) => {
    const sum = getModuleWeightSum(filiereId, module);
    if (sum !== 100) {
      alert(`La somme des pondérations doit être exactement 100%. Somme actuelle: ${sum}%.`);
      return;
    }

    try {
      const weights = module.elements.map(el => ({
        element_id: el.id,
        poids: getDraftWeight(filiereId, el),
      }));

      await api.updateModuleElementWeights({
        filiere_id: filiereId,
        module_id: module.id,
        weights,
      });

      setFilieres(prev => prev.map(f => f.id !== filiereId ? f : {
        ...f,
        modules: f.modules.map(m => ({
          ...m,
          elements: m.id === module.id
            ? m.elements.map(el => ({ ...el, poids: getDraftWeight(filiereId, el) }))
            : m.elements,
        })),
      }));
      setDraftWeights(prev => {
        const next = { ...prev };
        module.elements.forEach(el => delete next[getWeightKey(filiereId, el.id)]);
        return next;
      });
    } catch {
      alert("Erreur lors de l'enregistrement des pondérations.");
    }
  };

  const displayedFilieres = filieres.filter(f => filterType === 'Tous' || f.type === filterType);
  const targetFiliere = targetFiliereId ? filieres.find(f => f.id === targetFiliereId) : null;
  const targetModule = targetFiliere && targetModuleId ? targetFiliere.modules.find(m => m.id === targetModuleId) : null;
  const defaultElementWeight = editingElement?.poids ?? (targetFiliere && targetModule ? getRemainingWeightForNewElement(targetFiliere.id, targetModule) : 100);
  const moduleSemesterOptions = targetFiliere ? CYCLE_CONFIG[targetFiliere.type].semesters : (['S1', 'S2', 'S3', 'S4', 'S5', 'S6'] as Semestre[]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-gray-500 space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p>Chargement des données depuis la base...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Filières & Modules</h1>
          <p className="text-sm text-gray-500 mt-1">
            Départements, filières, modules et éléments synchronisés avec la base
            {activeAnneeId && academicYears.length > 0 ? ` · ${academicYears.find(a => a.id_annee === activeAnneeId)?.libelle || 'Année active'}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowDeptsModal(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-white text-gray-700 border border-gray-200 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors shadow-sm">
            <Building size={16} className="text-gray-500" /> Gérer les départements
          </button>
          <button onClick={handleAddFiliereClick} className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm">
            <Plus size={16} /> Nouvelle filière
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {(['Tous', 'Prepa', 'Licence', 'Cycle', 'Master', 'Doctorat'] as FilterType[]).map(type => (
          <button key={type} onClick={() => setFilterType(type)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${filterType === type ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
            {type === 'Tous' ? 'Tous' : CYCLE_CONFIG[type].label}
          </button>
        ))}
      </div>

      {/* Filieres List */}
      <div className="space-y-4">
        {displayedFilieres.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-xl border border-gray-100 shadow-sm text-gray-500">Aucune filière trouvée.</div>
        ) : (
          displayedFilieres.map(f => (
            <div key={f.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Filiere Header Row */}
              <div 
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => toggleFiliere(f.id)}
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
                    <Layers size={18} className="text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900 text-lg">{f.nom}</span>
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-600">{f.code}</span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">{CYCLE_CONFIG[f.type].label}</span>
                      {f.departement && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700">
                          {f.departement.nom}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {f.dureeAnnees} niveaux · {CYCLE_CONFIG[f.type].semesters.join(', ')} · {f.modules.length} modules associés · {f.etudiants} étudiants inscrits · Capacité max : {f.capacite_max || '-'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0" onClick={e => e.stopPropagation()}>
                  <button onClick={(e) => handleEditFiliereClick(f, e)} className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Modifier">
                    <Pencil size={18} />
                  </button>
                  <button onClick={(e) => handleDeleteFiliere(f.id, e)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Supprimer">
                    <Trash2 size={18} />
                  </button>
                  <div className="w-px h-6 bg-gray-200 mx-2"></div>
                  <button onClick={() => toggleFiliere(f.id)} className="p-1">
                    {expandedFiliere === f.id ? <ChevronDown size={20} className="text-gray-400" /> : <ChevronRight size={20} className="text-gray-400" />}
                  </button>
                </div>
              </div>

              {/* Modules List */}
              {expandedFiliere === f.id && (
                <div className="border-t border-gray-100 bg-gray-50 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Modules de la filière</h3>
                    <button onClick={(e) => handleAddModuleClick(f.id, e)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-gray-200 text-gray-700 text-xs font-medium rounded-md hover:bg-gray-50 transition-colors">
                      <Plus size={14} /> Ajouter un module
                    </button>
                  </div>
                  
                  <div className="space-y-3 pl-4 border-l-2 border-indigo-100">
                    {f.modules.length === 0 ? (
                      <p className="text-sm text-gray-500 italic">Aucun module pour cette filière.</p>
                    ) : (
                      f.modules.map(m => (
                        <div key={m.id} className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                          {/* Module Header Row */}
                          <div 
                            className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer"
                            onClick={() => toggleModule(m.id)}
                          >
                            <div className="flex items-center gap-3">
                              <Book size={16} className="text-indigo-400" />
                              <span className="font-medium text-gray-800">{m.nom}</span>
                              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">{levelLabelForSemester(f.type, m.semestre)}</span>
                              {m.semestre && <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">{m.semestre}</span>}
                              <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{m.elements.length} éléments</span>
                            </div>
                            <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                              <button onClick={(e) => handleEditModuleClick(f.id, m, e)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md" title="Modifier">
                                <Pencil size={15} />
                              </button>
                              <button onClick={(e) => handleDeleteModule(f.id, m.id, e)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md" title="Supprimer">
                                <Trash2 size={15} />
                              </button>
                              <button onClick={() => toggleModule(m.id)} className="p-1 ml-1 text-gray-400">
                                {expandedModule === m.id ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                              </button>
                            </div>
                          </div>

                          {/* Elements List */}
                          {expandedModule === m.id && (
                            <div className="border-t border-gray-100 bg-gray-50/50 p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div>
                                  <h4 className="text-xs font-semibold text-gray-500">Éléments du module</h4>
                                  {m.elements.length > 0 && (
                                    <p className={`text-xs mt-1 ${getModuleWeightSum(f.id, m) === 100 ? 'text-emerald-600' : 'text-red-600'}`}>
                                      Total des pondérations: {getModuleWeightSum(f.id, m)}%
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  {m.elements.length > 0 && (
                                    <button
                                      onClick={() => saveModuleWeights(f.id, m)}
                                      disabled={getModuleWeightSum(f.id, m) !== 100}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:bg-gray-200 disabled:text-gray-500 disabled:cursor-not-allowed"
                                    >
                                      <Save size={12} /> Enregistrer les pondérations
                                    </button>
                                  )}
                                  <button onClick={(e) => handleAddElementClick(f.id, m.id, e)} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1">
                                    <Plus size={12} /> Ajouter un élément
                                  </button>
                                </div>
                              </div>
                              <ul className="space-y-2">
                                {m.elements.length === 0 ? (
                                  <li className="text-xs text-gray-400 italic">Aucun élément associé.</li>
                                ) : (
                                  m.elements.map(el => (
                                    <li key={el.id} className="flex items-center justify-between bg-white px-3 py-2 rounded-md border border-gray-100 text-sm hover:border-indigo-200 transition-colors group">
                                      <div className="flex items-center gap-2">
                                        <Hash size={14} className="text-gray-400" />
                                        <span className="text-gray-700">{el.nom}</span>
                                        <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{el.code}</span>
                                        {m.elements.length > 0 && (
                                          <label className="flex items-center gap-1 text-xs text-gray-500">
                                            Pondération (%)
                                            <input
                                              type="number"
                                              min={0}
                                              max={100}
                                              value={getDraftWeight(f.id, el)}
                                              onChange={e => updateDraftWeight(f.id, el.id, Number(e.target.value))}
                                              className="w-20 border border-gray-200 rounded-md px-2 py-1 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                            />
                                            <span>%</span>
                                          </label>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={(e) => handleEditElementClick(f.id, m.id, el, e)} className="p-1 text-gray-400 hover:text-indigo-600">
                                          <Pencil size={14} />
                                        </button>
                                        <button onClick={(e) => handleDeleteElement(f.id, m.id, el.id, e)} className="p-1 text-gray-400 hover:text-red-600">
                                          <Trash2 size={14} />
                                        </button>
                                      </div>
                                    </li>
                                  ))
                                )}
                              </ul>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* --- Modals --- */}
      
      {/* Filière Modal */}
      {showFiliereModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowFiliereModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 mb-4">{editingFiliere ? 'Modifier la filière' : 'Nouvelle filière'}</h2>
            <form onSubmit={saveFiliere} key={editingFiliere ? `filiere-edit-${editingFiliere.id}` : 'filiere-new'}>
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nom de la filière</label>
                  <input name="nom" required type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" defaultValue={editingFiliere?.nom || ''} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Capacité maximale de la filière</label>
                  <input name="capacite_max" type="number" min={1} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" defaultValue={editingFiliere?.capacite_max || ''} placeholder="Ex: 120" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Département d'appartenance</label>
                  <select name="departement_id" required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white" defaultValue={editingFiliere?.departement_id || ''}>
                    <option value="" disabled>Choisir un département</option>
                    {departements.map(d => (
                      <option key={d.id_departement} value={d.id_departement}>
                        {d.nom} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
                    <input name="code" required type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" defaultValue={editingFiliere?.code || ''} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                    <select name="type" required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white" defaultValue={editingFiliere?.type || 'Licence'}>
                      <option value="Prepa">Classes préparatoires - 2 ans</option>
                      <option value="Licence">Licence - 3 ans</option>
                      <option value="Cycle">Ingénierie - 3 ans</option>
                      <option value="Master">Master - 2 ans</option>
                      <option value="Doctorat">Doctorat - 3 ans</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowFiliereModal(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Annuler</button>
                <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Module Modal */}
      {showModuleModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowModuleModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 mb-4">{editingModule ? 'Modifier le module' : 'Ajouter un module'}</h2>
            <form onSubmit={saveModule}>
              <div className="space-y-4 mb-6">
                {!editingModule && (
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-50 p-1">
                    <button type="button" onClick={() => setModuleMode('new')} className={`rounded-lg px-3 py-2 text-sm font-semibold ${moduleMode === 'new' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-500'}`}>
                      Nouveau module
                    </button>
                    <button type="button" onClick={() => setModuleMode('existing')} className={`rounded-lg px-3 py-2 text-sm font-semibold ${moduleMode === 'existing' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-500'}`}>
                      Associer existant
                    </button>
                  </div>
                )}

                {!editingModule && moduleMode === 'existing' ? (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Module existant</label>
                    <select
                      required
                      value={selectedExistingModuleId}
                      onChange={e => setSelectedExistingModuleId(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                    >
                      <option value="" disabled>Choisir un module du catalogue</option>
                      {moduleCatalog.map(m => (
                        <option key={m.id} value={m.id}>{m.code} - {m.nom}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Code du module</label>
                      <input name="code" required type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" defaultValue={editingModule?.code || ''} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nom du module</label>
                      <input name="nom" required type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" defaultValue={editingModule?.nom || ''} />
                    </div>
                  </>
                )}
                {(
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Niveau et semestre dans la filière</label>
                    <select
                      name="semestre"
                      value={moduleSemestre}
                      onChange={e => setModuleSemestre(e.target.value as Semestre)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                    >
                      {moduleSemesterOptions.map(semestre => (
                        <option key={semestre} value={semestre}>
                          {levelLabelForSemester(targetFiliere?.type || 'Licence', semestre)} - {semestre}
                        </option>
                      ))}
                    </select>
                    {targetFiliere && (
                      <p className="mt-1 text-xs text-gray-500">
                        Cycle {CYCLE_CONFIG[targetFiliere.type].label}: {targetFiliere.dureeAnnees} niveaux disponibles.
                      </p>
                    )}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowModuleModal(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Annuler</button>
                <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Élément Modal */}
      {showElementModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowElementModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900 mb-4">{editingElement ? "Modifier l'élément" : "Ajouter un élément"}</h2>
            <form onSubmit={saveElement}>
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nom de l'élément</label>
                  <input name="nom" required type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" defaultValue={editingElement?.nom || ''} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Code de l'élément</label>
                  <input name="code" required type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" defaultValue={editingElement?.code || ''} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ponderation (%)</label>
                  <input
                    name="poids"
                    required
                    type="number"
                    min={0}
                    max={100}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    defaultValue={defaultElementWeight}
                  />
                  <p className="mt-1 text-xs text-gray-500">Le total des elements du module doit etre egal a 100%.</p>
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowElementModal(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Annuler</button>
                <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Département Management Modal */}
      {showDeptsModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => { setShowDeptsModal(false); handleCancelDeptEdit(); }}>
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-lg flex flex-col max-h-[85vh]" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Building size={20} className="text-indigo-600" /> Gestion des départements
              </h2>
              <button 
                type="button" 
                onClick={() => { setShowDeptsModal(false); handleCancelDeptEdit(); }} 
                className="text-gray-400 hover:text-gray-600 transition-colors text-sm font-semibold"
              >
                Fermer
              </button>
            </div>

            {/* Department creation / editing form */}
            <form onSubmit={saveDepartement} className="bg-gray-50 rounded-xl p-4 my-4 border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-800 mb-3">
                {editingDept ? 'Modifier le département' : 'Ajouter un nouveau département'}
              </h3>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Nom du département</label>
                  <input 
                    type="text" 
                    value={deptNom}
                    onChange={e => setDeptNom(e.target.value)}
                    placeholder="ex: Génie Informatique"
                    required 
                    className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Code</label>
                  <input 
                    type="text" 
                    value={deptCode}
                    onChange={e => setDeptCode(e.target.value)}
                    placeholder="ex: GENIE_INFO"
                    required 
                    className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white" 
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                {editingDept && (
                  <button 
                    type="button" 
                    onClick={handleCancelDeptEdit} 
                    className="px-3 py-1.5 text-xs text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-100 bg-white"
                  >
                    Annuler
                  </button>
                )}
                <button 
                  type="submit" 
                  className="px-3 py-1.5 text-xs bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold"
                >
                  {editingDept ? 'Enregistrer les modifications' : 'Créer le département'}
                </button>
              </div>
            </form>

            {/* List of departments */}
            <div className="flex-1 overflow-y-auto pr-1">
              <h3 className="text-sm font-semibold text-gray-800 mb-3">Liste des départements ({departements.length})</h3>
              {departements.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-6">Aucun département configuré pour votre école.</p>
              ) : (
                <div className="space-y-2">
                  {departements.map(d => (
                    <div key={d.id_departement} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:bg-gray-50 transition-colors">
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">{d.nom}</p>
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 text-xs font-semibold">{d.code}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => handleEditDeptClick(d)} 
                          className="p-1 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                          title="Modifier"
                        >
                          <Pencil size={15} />
                        </button>
                        <button 
                          onClick={() => handleDeleteDept(d.id_departement)} 
                          className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FormationsManage;
