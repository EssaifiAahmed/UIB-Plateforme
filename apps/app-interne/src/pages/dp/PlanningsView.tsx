import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Download, FileText, Image, Loader2, Upload, X } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

type UploadedPlanning = {
  id: string;
  filiereId: number;
  filiereName: string;
  niveau: string;
  fileName: string;
  fileType: string;
  uploadedAt: string;
  dataUrl: string;
};

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2', 'Cycle 1', 'Cycle 2', 'Cycle 3'];
const STORAGE_KEY = 'uib_uploaded_timetables';

const PlanningsView: React.FC = () => {
  const { user } = useAuth();
  const ecoleId = user?.ecole_id;
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [filieres, setFilieres] = useState<any[]>([]);
  const [selectedFiliereId, setSelectedFiliereId] = useState<number | ''>('');
  const [selectedNiveau, setSelectedNiveau] = useState('L1');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [plannings, setPlannings] = useState<UploadedPlanning[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    const fetchFilieres = async () => {
      try {
        const resFil = await api.getFilieres({ limit: 100, ...(ecoleId ? { ecoleId } : {}) });
        setFilieres(resFil.data);
        if (resFil.data.length > 0) setSelectedFiliereId(resFil.data[0].id_filiere);
      } catch (err) {
        console.error('Failed to fetch filieres:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFilieres();
  }, [ecoleId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plannings));
  }, [plannings]);

  const selectedFiliere = filieres.find(f => f.id_filiere === selectedFiliereId);
  const currentPlanning = useMemo(() => {
    return plannings.find(p => p.filiereId === selectedFiliereId && p.niveau === selectedNiveau) || null;
  }, [plannings, selectedFiliereId, selectedNiveau]);

  const handleUpload = (file?: File) => {
    if (!file || !selectedFiliere) return;
    const isSupported = file.type === 'application/pdf' || file.type.startsWith('image/');
    if (!isSupported) {
      alert("Veuillez importer un fichier PDF ou une image.");
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      const nextPlanning: UploadedPlanning = {
        id: `${selectedFiliere.id_filiere}-${selectedNiveau}-${Date.now()}`,
        filiereId: selectedFiliere.id_filiere,
        filiereName: selectedFiliere.nom,
        niveau: selectedNiveau,
        fileName: file.name,
        fileType: file.type,
        uploadedAt: new Date().toISOString(),
        dataUrl: reader.result as string,
      };

      setPlannings(prev => [
        nextPlanning,
        ...prev.filter(p => !(p.filiereId === selectedFiliere.id_filiere && p.niveau === selectedNiveau)),
      ]);
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    };
    reader.onerror = () => {
      setUploading(false);
      alert("Impossible de lire le fichier sélectionné.");
    };
    reader.readAsDataURL(file);
  };

  const removeCurrentPlanning = () => {
    if (!currentPlanning) return;
    if (confirm("Supprimer l'emploi du temps importé pour cette filière et ce niveau ?")) {
      setPlannings(prev => prev.filter(p => p.id !== currentPlanning.id));
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Emplois du temps</h1>
          <p className="text-sm text-gray-500 mt-1">Importez les emplois du temps officiels par filière et niveau.</p>
        </div>
        <button
          onClick={() => inputRef.current?.click()}
          disabled={!selectedFiliere || uploading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          Importer un emploi du temps
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,image/*"
          className="hidden"
          onChange={e => handleUpload(e.target.files?.[0])}
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-gray-400 uppercase">Filière</label>
          <select
            value={selectedFiliereId}
            onChange={e => setSelectedFiliereId(Number(e.target.value))}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            {filieres.map(f => <option key={f.id_filiere} value={f.id_filiere}>{f.nom}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-gray-400 uppercase">Niveau</label>
          <select
            value={selectedNiveau}
            onChange={e => setSelectedNiveau(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            {niveaux.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden min-h-[560px]">
          {currentPlanning ? (
            <div className="h-full">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{currentPlanning.fileName}</p>
                  <p className="text-xs text-gray-500">
                    Importé le {new Date(currentPlanning.uploadedAt).toLocaleString('fr-FR')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={currentPlanning.dataUrl}
                    download={currentPlanning.fileName}
                    className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                    title="Télécharger"
                  >
                    <Download size={18} />
                  </a>
                  <button
                    onClick={removeCurrentPlanning}
                    className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                    title="Supprimer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              {currentPlanning.fileType === 'application/pdf' ? (
                <iframe title="Aperçu emploi du temps" src={currentPlanning.dataUrl} className="w-full h-[620px] border-0" />
              ) : (
                <div className="p-5 bg-gray-50 min-h-[620px] flex items-start justify-center">
                  <img src={currentPlanning.dataUrl} alt={currentPlanning.fileName} className="max-w-full rounded-lg shadow-sm border border-gray-100" />
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => inputRef.current?.click()}
              className="w-full min-h-[560px] flex flex-col items-center justify-center text-center p-8 bg-gray-50/60 hover:bg-indigo-50/40 transition-colors"
            >
              <div className="w-16 h-16 rounded-2xl bg-white border border-gray-100 shadow-sm flex items-center justify-center mb-4">
                <Calendar className="text-indigo-600" size={30} />
              </div>
              <h2 className="text-lg font-bold text-gray-900">Aucun emploi du temps importé</h2>
              <p className="text-sm text-gray-500 mt-2 max-w-md">
                Sélectionnez la filière et le niveau, puis importez le document officiel au format PDF ou image.
              </p>
            </button>
          )}
        </div>

        <aside className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 h-max">
          <h2 className="font-semibold text-gray-900 mb-4">Documents importés</h2>
          {plannings.length === 0 ? (
            <p className="text-sm text-gray-500">Aucun document pour le moment.</p>
          ) : (
            <div className="space-y-2">
              {plannings.map(p => {
                const active = p.id === currentPlanning?.id;
                const Icon = p.fileType === 'application/pdf' ? FileText : Image;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      setSelectedFiliereId(p.filiereId);
                      setSelectedNiveau(p.niveau);
                    }}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${active ? 'border-indigo-200 bg-indigo-50' : 'border-gray-100 hover:bg-gray-50'}`}
                  >
                    <div className="flex items-start gap-3">
                      <Icon size={18} className={active ? 'text-indigo-600' : 'text-gray-400'} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{p.filiereName}</p>
                        <p className="text-xs text-gray-500">{p.niveau} · {p.fileName}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default PlanningsView;
