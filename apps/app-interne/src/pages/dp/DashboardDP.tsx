import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Clock,
  FolderOpen,
  GraduationCap,
  Layers,
  Loader2,
  MapPin,
  Users,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const statusStyle: Record<string, string> = {
  ADMIS: 'bg-emerald-100 text-emerald-700',
  REFUSE: 'bg-red-100 text-red-700',
  EN_ETUDE: 'bg-amber-100 text-amber-700',
  SOUMIS: 'bg-blue-100 text-blue-700',
};

const DashboardDP: React.FC = () => {
  const { user } = useAuth();
  const ecoleId = user?.ecole_id;

  const [stats, setStats] = useState({
    etudiants: 0,
    professeurs: 0,
    admissions: 0,
    admissionsAttente: 0,
    admissionsAdmis: 0,
    admissionsRefuses: 0,
    filieres: 0,
    departements: 0,
  });
  const [directorSchool, setDirectorSchool] = useState<any | null>(null);
  const [activeYear, setActiveYear] = useState<any | null>(null);
  const [departements, setDepartements] = useState<any[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [recentDossiers, setRecentDossiers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchStats = async () => {
      setLoading(true);
      try {
        const ecoleRes = ecoleId ? await api.getEcole(ecoleId) : null;
        const director = (ecoleRes?.directeurs || []).find((item: any) => item.personne_id === user?.sub);
        const campusId = user?.campus_id || director?.campus_id;

        const [
          resEtud,
          resProf,
          resAdm,
          anneesRes,
          filieresRes,
          departementsRes,
        ] = await Promise.all([
          api.getEtudiants({ limit: 1, ...(ecoleId ? { ecoleId } : {}), ...(campusId ? { campusId } : {}) }),
          api.getProfesseurs({ limit: 1, ...(ecoleId ? { ecoleId } : {}), ...(campusId ? { campusId } : {}) }),
          api.getAdmissions({ limit: 5, ...(ecoleId ? { ecoleId } : {}), ...(campusId ? { campusId } : {}) }),
          api.getAnneesUniversitaires(),
          api.getFilieres({ limit: 500, ...(ecoleId ? { ecoleId } : {}) }),
          api.getDepartements({ limit: 500 }),
        ]);

        if (!mounted) return;

        const scopedDepartements = (departementsRes.data || []).filter((departement: any) => {
          return ecoleId ? departement.ecole_id === ecoleId : true;
        });
        const scopedFilieres = filieresRes.data || [];
        const admissions = resAdm.data || [];
        const admissionCounts = resAdm.meta?.counts || {
          attente: admissions.filter((admission: any) => !['ADMIS', 'REFUSE'].includes(admission.statut)).length,
          admis: admissions.filter((admission: any) => admission.statut === 'ADMIS').length,
          refuses: admissions.filter((admission: any) => admission.statut === 'REFUSE').length,
        };

        setStats({
          etudiants: resEtud.meta.total,
          professeurs: resProf.meta.total,
          admissions: resAdm.meta.total,
          admissionsAttente: admissionCounts.attente,
          admissionsAdmis: admissionCounts.admis,
          admissionsRefuses: admissionCounts.refuses,
          filieres: scopedFilieres.length,
          departements: scopedDepartements.length,
        });
        setDirectorSchool(ecoleRes);
        setActiveYear((anneesRes.data || []).find((annee: any) => annee.est_active) || anneesRes.data?.[0] || null);
        setDepartements(scopedDepartements);
        setFilieres(scopedFilieres);
        setRecentDossiers(admissions);
      } catch (err) {
        console.error('Failed to fetch dashboard stats:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchStats();

    return () => {
      mounted = false;
    };
  }, [ecoleId, user?.campus_id, user?.sub]);

  const directorAssignment = useMemo(() => {
    return (directorSchool?.directeurs || []).find((director: any) => director.personne_id === user?.sub) || null;
  }, [directorSchool, user?.sub]);

  const directorCampus = useMemo(() => {
    if (directorAssignment?.campus) return directorAssignment.campus;

    const campusId = user?.campus_id;
    if (!campusId) return null;

    return (directorSchool?.campus || [])
      .map((row: any) => row.campus)
      .find((campus: any) => campus?.id_campus === campusId) || null;
  }, [directorAssignment, directorSchool, user?.campus_id]);

  const campusLabel = directorCampus
    ? [directorCampus.nom, directorCampus.ville].filter(Boolean).join(' - ')
    : 'Campus non associé';

  const kpis = [
    {
      label: 'Total Étudiants',
      value: stats.etudiants.toString(),
      change: `${stats.filieres} filières`,
      up: true,
      icon: Users,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Corps Professoral',
      value: stats.professeurs.toString(),
      change: `${stats.departements} départements`,
      up: true,
      icon: GraduationCap,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Dossiers en attente',
      value: stats.admissionsAttente.toString(),
      change: `${stats.admissionsAdmis} admis · ${stats.admissionsRefuses} refusés`,
      up: false,
      icon: FolderOpen,
      color: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
        <p className="text-sm text-gray-500 mt-1">
          {directorSchool?.nom || 'École non associée'} · {campusLabel} · {activeYear?.libelle || 'Année non renseignée'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-start gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${kpi.color}`}>
              <kpi.icon size={22} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-500 truncate">{kpi.label}</p>
              <p className="text-2xl font-bold text-gray-900 mt-0.5">{loading ? '...' : kpi.value}</p>
              <p className={`text-xs mt-1 flex items-center gap-1 ${kpi.up ? 'text-emerald-600' : 'text-amber-600'}`}>
                {kpi.up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {loading ? 'Chargement...' : kpi.change}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Derniers dossiers reçus</h2>
            <a href="/dp/admissions" className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">
              Voir tout →
            </a>
          </div>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-10 flex flex-col items-center justify-center text-gray-400">
                <Loader2 className="animate-spin mb-2" size={24} />
                <p>Chargement des dossiers...</p>
              </div>
            ) : (
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Candidat</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Filière</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Date</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {recentDossiers.map((dossier) => (
                    <tr key={dossier.id_dossier} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3 font-medium text-gray-900">{dossier.personne?.prenom} {dossier.personne?.nom}</td>
                      <td className="px-5 py-3 text-gray-500">{dossier.filiere?.nom || '-'}</td>
                      <td className="px-5 py-3 text-gray-400 text-xs">
                        {dossier.date_soumission ? new Date(dossier.date_soumission).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusStyle[dossier.statut] || 'bg-gray-100 text-gray-600'}`}>
                          {dossier.statut || '-'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {recentDossiers.length === 0 && (
                    <tr><td colSpan={4} className="px-5 py-10 text-center text-gray-400">Aucun dossier récent</td></tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Structure associée</h2>
          </div>
          <div className="divide-y divide-gray-50">
            <div className="px-5 py-4 flex items-start gap-3">
              <Building2 size={18} className="mt-0.5 text-indigo-500" />
              <div>
                <p className="text-xs font-semibold uppercase text-gray-400">École</p>
                <p className="text-sm font-medium text-gray-900">{directorSchool?.nom || '-'}</p>
              </div>
            </div>
            <div className="px-5 py-4 flex items-start gap-3">
              <MapPin size={18} className="mt-0.5 text-amber-500" />
              <div>
                <p className="text-xs font-semibold uppercase text-gray-400">Campus</p>
                <p className="text-sm font-medium text-gray-900">{directorCampus ? campusLabel : '-'}</p>
              </div>
            </div>
            <div className="px-5 py-4 flex items-start gap-3">
              <Clock size={18} className="mt-0.5 text-emerald-500" />
              <div>
                <p className="text-xs font-semibold uppercase text-gray-400">Année active</p>
                <p className="text-sm font-medium text-gray-900">{activeYear?.libelle || '-'}</p>
              </div>
            </div>
            <div className="px-5 py-4 flex items-start gap-3">
              <Layers size={18} className="mt-0.5 text-blue-500" />
              <div>
                <p className="text-xs font-semibold uppercase text-gray-400">Départements</p>
                <p className="text-sm font-medium text-gray-900">{departements.length}</p>
              </div>
            </div>
            <div className="px-5 py-4 flex items-start gap-3">
              <BookOpen size={18} className="mt-0.5 text-purple-500" />
              <div>
                <p className="text-xs font-semibold uppercase text-gray-400">Filières</p>
                <p className="text-sm font-medium text-gray-900">{filieres.length}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardDP;
