import React, { useEffect, useMemo, useState } from 'react';
import { Building2, GraduationCap, Layers, Loader2, Mail, MapPin, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

const roleLabel = (role?: string) => (role || '-').replaceAll('_', ' ');
const campusLabel = (campus?: any) => campus ? [campus.nom, campus.ville].filter(Boolean).join(' - ') : '-';

const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [studentProfile, setStudentProfile] = useState<any | null>(null);
  const [directorSchool, setDirectorSchool] = useState<any | null>(null);
  const [departements, setDepartements] = useState<any[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const isStudent = user?.roles?.includes('ETUDIANT' as any);
  const isDirector = user?.roles?.includes('DIRECTEUR_PEDAGOGIQUE' as any);
  const isScolarite = user?.roles?.includes('AGENT_SCOLARITE' as any);
  const isScopedProfile = isDirector || isScolarite || user?.roles?.includes('PROFESSEUR' as any);

  useEffect(() => {
    let mounted = true;

    const fetchProfileScope = async () => {
      setLoading(true);

      try {
        if (isStudent) {
          const student = await api.getCurrentStudent();
          if (!mounted) return;

          const inscription = student?.inscriptions?.[0];
          const admissionDossiers = student?.personne?.candidat?.dossiers || [];
          const admissionDossier = student?.admission_dossier || admissionDossiers[0] || {};
          const admittedVoeu = student?.admission_filiere
            ? { filiere: student.admission_filiere }
            : (admissionDossiers || [])
              .flatMap((dossier: any) => dossier.voeux || [])
              .find((voeu: any) => voeu.statut === 'ADMIS') || admissionDossier?.voeux?.[0] || {};
          const filiere = inscription?.filiere?.id_filiere ? inscription.filiere : admittedVoeu?.filiere;
          const departement = filiere?.departement;

          setStudentProfile(student);
          setDirectorSchool(departement?.ecole || admissionDossier?.ecole || null);
          setDepartements(departement ? [departement] : []);
          setFilieres(filiere ? [filiere] : []);
          return;
        }

        setStudentProfile(null);

        if (!isScopedProfile || !user?.ecole_id) {
          setDirectorSchool(null);
          setDepartements([]);
          setFilieres([]);
          return;
        }

        const [ecole, departementsRes, filieresRes] = await Promise.all([
          api.getEcole(user.ecole_id),
          api.getDepartements({ limit: 500 }),
          api.getFilieres({ limit: 500, ecoleId: user.ecole_id }),
        ]);

        if (!mounted) return;

        setDirectorSchool(ecole);
        setDepartements(
          (departementsRes.data || []).filter((departement: any) => departement.ecole_id === user.ecole_id),
        );
        setFilieres(filieresRes.data || []);
      } catch (err) {
        console.error('Failed to fetch profile scope:', err);
        if (mounted) {
          setStudentProfile(null);
          setDirectorSchool(null);
          setDepartements([]);
          setFilieres([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchProfileScope();

    return () => {
      mounted = false;
    };
  }, [isScopedProfile, isStudent, user?.ecole_id]);

  const directorAssignment = useMemo(() => {
    return (directorSchool?.directeurs || []).find((director: any) => director.personne_id === user?.sub) || null;
  }, [directorSchool, user?.sub]);

  const associatedCampus = useMemo(() => {
    if (studentProfile?.campus) return studentProfile.campus;
    if (user?.ecole?.campus) return user.ecole.campus;
    if (directorAssignment?.campus) return directorAssignment.campus;

    const campusId = user?.campus_id;
    if (!campusId) return null;

    return (directorSchool?.campus || [])
      .map((row: any) => row.campus)
      .find((campus: any) => campus?.id_campus === campusId) || null;
  }, [directorAssignment, directorSchool, studentProfile, user?.campus_id, user?.ecole?.campus]);

  const studentPerson = studentProfile?.personne;
  const fullName = isStudent
    ? [studentPerson?.prenom, studentPerson?.nom].filter(Boolean).join(' ')
    : [user?.prenom, user?.nom].filter(Boolean).join(' ');
  const displayEmail = isStudent
    ? (studentPerson?.email_academique || studentPerson?.email_personnel || user?.email)
    : user?.email;
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'U';

  const profileRows = [
    { label: 'Nom complet', value: fullName || '-' },
    { label: 'Adresse email', value: displayEmail || '-' },
    ...(!isStudent ? [{ label: 'Identifiant personne', value: user?.sub ? `#${user.sub}` : '-' }] : []),
    { label: 'Ecole associee', value: directorSchool?.nom || user?.ecole?.nom || '-' },
    { label: 'Campus associe', value: campusLabel(associatedCampus) },
  ];

  const title = isStudent ? 'Profil etudiant' : isScolarite ? 'Profil scolarite' : isDirector ? 'Profil directeur' : 'Profil utilisateur';

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        <p className="text-sm text-gray-500 mt-1">Donnees chargees depuis le compte connecte et la base de donnees.</p>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 flex flex-col items-center justify-center text-gray-400">
          <Loader2 className="animate-spin mb-3" size={26} />
          <p>Chargement du profil...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-1 bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-full bg-indigo-600 text-white flex items-center justify-center text-2xl font-bold shadow-md shadow-indigo-100">
                {initials}
              </div>
              <h2 className="mt-4 text-lg font-bold text-gray-900">{fullName || '-'}</h2>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {(user?.roles || []).map((role) => (
                  <span key={role} className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {roleLabel(role)}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 border-t border-gray-100 pt-5 space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <User size={17} className="text-gray-400" />
                <span className="font-medium text-gray-800">{isStudent ? (fullName || '-') : (user?.sub ? `#${user.sub}` : '-')}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Mail size={17} className="text-gray-400" />
                <span className="font-medium text-gray-800 truncate">{displayEmail || '-'}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Shield size={17} className="text-gray-400" />
                <span className="font-medium text-gray-800">{roleLabel(user?.roles?.[0])}</span>
              </div>
            </div>
          </div>

          <div className="xl:col-span-2 space-y-6">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Building2 size={18} />
                </div>
                <h3 className="font-semibold text-gray-900">Informations du compte</h3>
              </div>
              <div className="divide-y divide-gray-50">
                {profileRows.map((row) => (
                  <div key={row.label} className="px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <span className="text-xs font-semibold uppercase text-gray-400">{row.label}</span>
                    <span className="sm:col-span-2 text-sm font-medium text-gray-900">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Layers size={18} />
                    </div>
                    <h3 className="font-semibold text-gray-900">Departements</h3>
                  </div>
                  <span className="text-sm font-bold text-gray-900">{departements.length}</span>
                </div>
                <div className="divide-y divide-gray-50">
                  {departements.length ? (
                    departements.map((departement) => (
                      <div key={departement.id_departement} className="px-5 py-3">
                        <p className="text-sm font-semibold text-gray-900">{departement.nom}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{departement.code || '-'}</p>
                      </div>
                    ))
                  ) : (
                    <p className="px-5 py-8 text-center text-sm text-gray-400">Aucun departement associe en base</p>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <GraduationCap size={18} />
                    </div>
                    <h3 className="font-semibold text-gray-900">Filieres</h3>
                  </div>
                  <span className="text-sm font-bold text-gray-900">{filieres.length}</span>
                </div>
                <div className="divide-y divide-gray-50">
                  {filieres.length ? (
                    filieres.map((filiere) => (
                      <div key={filiere.id_filiere} className="px-5 py-3">
                        <p className="text-sm font-semibold text-gray-900">{filiere.nom}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{filiere.code || '-'}</p>
                      </div>
                    ))
                  ) : (
                    <p className="px-5 py-8 text-center text-sm text-gray-400">Aucune filiere associee en base</p>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <MapPin size={18} />
                </div>
                <h3 className="font-semibold text-gray-900">Campus</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5">
                {associatedCampus ? (
                  <div className="rounded-lg border border-gray-100 p-4">
                    <p className="text-sm font-semibold text-gray-900">{associatedCampus.nom}</p>
                    <p className="text-xs text-gray-500 mt-1">{associatedCampus.ville || '-'}</p>
                    <p className="text-xs text-gray-400 mt-1">{associatedCampus.adresse || '-'}</p>
                  </div>
                ) : (
                  <p className="md:col-span-2 py-4 text-center text-sm text-gray-400">Aucun campus associe en base</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
