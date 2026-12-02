import React, { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, Building2, GraduationCap, IdCard, Loader2, Mail, MapPin, Phone, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getFilieresFromAffectation, getNiveauFromAffectation, loadTeacherWorkspace, uniqueBy } from './teacherWorkspace';
import styles from './Profile.module.css';

const formatDate = (value?: string) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('fr-FR');
};

const label = (value?: string | null) => value ? String(value).replaceAll('_', ' ') : '-';

const campusLabel = (campus: any) => [campus?.nom, campus?.ville].filter(Boolean).join(' - ');

const schoolCampuses = (school: any, fallbackCampus?: any) => {
  const linked = (school?.campus || []).map((item: any) => item.campus || item).filter(Boolean);
  return uniqueBy([fallbackCampus, ...linked].filter(Boolean), (item: any) => String(item.id_campus || item.id));
};

const TeacherProfile: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [workspace, setWorkspace] = useState<any>({ professor: null, academicYear: null, affectations: [] });

  useEffect(() => {
    let mounted = true;

    const fetchProfile = async () => {
      try {
        setLoading(true);
        const data = await loadTeacherWorkspace(user?.prof_id);
        if (mounted) setWorkspace(data);
      } catch (error) {
        console.error('Failed to load teacher profile:', error);
        if (mounted) setWorkspace({ professor: null, academicYear: null, affectations: [] });
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchProfile();
    return () => {
      mounted = false;
    };
  }, [user?.prof_id]);

  const professor = workspace.professor || {};
  const person = professor.personne || {};
  const affectations = workspace.affectations || [];
  const fullName = [person.prenom || user?.prenom, person.nom || user?.nom].filter(Boolean).join(' ') || 'Professeur';
  const email = person.email_academique || user?.email || '-';
  const initials = fullName.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'PR';

  const uniqueClasses = useMemo(() => {
    const keys = new Set<string>();
    affectations.forEach((affectation: any) => {
      const filiereIds = getFilieresFromAffectation(affectation).map((filiere: any) => filiere.id_filiere).join('-') || 'filiere';
      const niveau = getNiveauFromAffectation(affectation);
      const section = affectation.section?.id_section || affectation.section_id || 'section';
      const groupe = affectation.groupe?.id_groupe || affectation.groupe_id || 'all';
      keys.add(`${filiereIds}-${niveau?.id_niveau || 'niveau'}-${section}-${groupe}`);
    });
    return keys.size;
  }, [affectations]);

  const weeklyHours = affectations.reduce((sum: number, item: any) => sum + Number(item.volume_horaire || 0), 0);
  const affectationFilieres = uniqueBy(
    affectations.flatMap(getFilieresFromAffectation).filter(Boolean),
    (item: any) => String(item.id_filiere),
  );
  const fallbackProfFilieres = professor.filieres?.map((item: any) => item.filiere || item).filter(Boolean) || [];
  const filieres = affectationFilieres.length
    ? affectationFilieres
    : uniqueBy(fallbackProfFilieres, (item: any) => String(item.id_filiere));
  const departements = uniqueBy([
    ...(professor.departements?.map((item: any) => item.departement || item).filter(Boolean) || []),
    ...filieres.map((filiere: any) => filiere.departement).filter(Boolean),
  ], (item: any) => String(item.id_departement));
  const ecoles = uniqueBy([
    professor.ecole,
    user?.ecole,
    ...departements.map((departement: any) => departement.ecole).filter(Boolean),
    ...filieres.map((filiere: any) => filiere.departement?.ecole).filter(Boolean),
  ].filter(Boolean), (item: any) => String(item.id_ecole || item.id));
  const primarySchoolId = String(professor.ecole_id || professor.ecole?.id_ecole || user?.ecole_id || user?.ecole?.id_ecole || user?.ecole?.id || '');
  const schoolAssignments = ecoles.map((ecole: any) => {
    const schoolId = String(ecole.id_ecole || ecole.id || '');
    const isPrimary = schoolId && schoolId === primarySchoolId;
    const schoolFilieres = filieres.filter((filiere: any) => {
      const filiereSchoolId = String(filiere.departement?.ecole_id || filiere.departement?.ecole?.id_ecole || filiere.departement?.ecole?.id || '');
      return filiereSchoolId === schoolId;
    });
    const campusesForSchool = schoolCampuses(ecole, isPrimary ? professor.campus : null);

    return {
      ecole,
      statut: isPrimary ? label(professor.statut || 'PERMANENT') : 'VACATAIRE',
      role: isPrimary ? 'Ecole principale' : 'Intervention externe',
      filieres: schoolFilieres,
      campuses: campusesForSchool,
    };
  });
  const campuses = uniqueBy([
    professor.campus,
    user?.ecole?.campus,
    ...affectations.flatMap((affectation: any) => (affectation.seances || []).map((seance: any) => seance.edt?.campus || seance.salle?.campus).filter(Boolean)),
  ].filter(Boolean), (item: any) => String(item.id_campus || item.id));

  if (loading) {
    return (
      <div className={styles.loading}>
        <Loader2 className={styles.spinner} />
        <span>Chargement du profil professeur...</span>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Profil Professeur</h1>
        <p className={styles.subtitle}>Informations du compte connecte, rattachement academique et affectations de l'annee active.</p>
      </header>

      <div className={styles.grid}>
        <aside className={`${styles.card} ${styles.identityCard}`}>
          <div className={styles.avatar}>
            {person.photo_url ? <img src={person.photo_url} alt={fullName} /> : initials}
          </div>
          <h2 className={styles.name}>{fullName}</h2>
          <div className={styles.chips}>
            <span className={styles.chip}>{label(professor.statut || 'PROFESSEUR')}</span>
            <span className={styles.chip}>{label(professor.type_contrat)}</span>
          </div>

          <div className={styles.identityList}>
            <div className={styles.identityItem}><IdCard size={18} /><span>#{professor.id_prof || user?.prof_id || '-'}</span></div>
            <div className={styles.identityItem}><Mail size={18} /><span>{email}</span></div>
            <div className={styles.identityItem}><Phone size={18} /><span>{person.telephone || '-'}</span></div>
            <div className={styles.identityItem}><MapPin size={18} /><span>{person.adresse || professor.campus?.adresse || '-'}</span></div>
          </div>
        </aside>

        <div className={styles.contentColumn}>
          <section className={styles.card}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}><User size={19} /> Informations personnelles</h3>
            </div>
            <div className={styles.detailsGrid}>
              <Detail label="Nom complet" value={fullName} />
              <Detail label="CIN" value={person.cin || '-'} />
              <Detail label="Date de naissance" value={formatDate(person.date_naissance)} />
              <Detail label="Date de recrutement" value={formatDate(professor.date_recrutement)} />
              <Detail label="Email academique" value={email} />
              <Detail label="Telephone" value={person.telephone || '-'} />
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}><Building2 size={19} /> Rattachement academique</h3>
            </div>
            <div className={styles.detailsGrid}>
              <Detail label="Ecoles" value={ecoles.map((item: any) => item.nom).join(', ') || '-'} />
              <Detail label="Campus" value={campuses.map((item: any) => [item.nom, item.ville].filter(Boolean).join(' - ')).join(', ') || '-'} />
              <Detail label="Departements" value={departements.map((item: any) => item.nom).join(', ') || '-'} />
              <Detail label="Filieres" value={filieres.map((item: any) => item.nom).join(', ') || '-'} />
            </div>
            <div className={styles.schoolList}>
              {schoolAssignments.map((item: any) => (
                <div className={styles.schoolRow} key={item.ecole.id_ecole || item.ecole.id}>
                  <div>
                    <strong>{item.ecole.nom}</strong>
                    <p>{item.role} {item.filieres.length ? `- ${item.filieres.map((filiere: any) => filiere.nom).join(', ')}` : ''}</p>
                    <p className={styles.campusLine}>Campus: {item.campuses.map(campusLabel).filter(Boolean).join(', ') || '-'}</p>
                  </div>
                  <span className={`${styles.statusPill} ${item.statut === 'VACATAIRE' ? styles.vacataire : styles.permanent}`}>{item.statut}</span>
                </div>
              ))}
              {!schoolAssignments.length && <p className={styles.emptyMini}>Aucun rattachement ecole trouve.</p>}
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}><BriefcaseBusiness size={19} /> Charge et affectations</h3>
              <span className={styles.chip}>{workspace.academicYear?.libelle || 'Annee active'}</span>
            </div>
            <div className={styles.statsGrid}>
              <div className={styles.stat}><strong>{affectations.length}</strong><span>Elements affectes</span></div>
              <div className={styles.stat}><strong>{uniqueClasses}</strong><span>Classes</span></div>
              <div className={styles.stat}><strong>{weeklyHours}h</strong><span>Volume horaire</span></div>
            </div>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Element</th>
                  <th>Module</th>
                  <th>Filiere / Niveau</th>
                  <th>Section / Groupe</th>
                  <th>Volume</th>
                </tr>
              </thead>
              <tbody>
                {affectations.map((affectation: any) => {
                  const affectationFilieres = getFilieresFromAffectation(affectation);
                  const niveau = getNiveauFromAffectation(affectation);
                  return (
                    <tr key={affectation.id_affectation}>
                      <td>
                        <strong>{affectation.element?.nom || '-'}</strong>
                        <div className={styles.muted}>{affectation.element?.code || '-'}</div>
                      </td>
                      <td>{affectation.element?.module?.nom || '-'}</td>
                      <td>{[affectationFilieres.map((filiere: any) => filiere.nom).join(', '), niveau?.nom || niveau?.code].filter(Boolean).join(' / ') || '-'}</td>
                      <td>{[affectation.section?.numero ? `Section ${affectation.section.numero}` : '', affectation.groupe?.numero ? `${affectation.groupe.type || 'Groupe'} ${affectation.groupe.numero}` : ''].filter(Boolean).join(' / ') || '-'}</td>
                      <td>{Number(affectation.volume_horaire || 0)}h</td>
                    </tr>
                  );
                })}
                {!affectations.length && (
                  <tr>
                    <td className={styles.empty} colSpan={5}>Aucune affectation trouvee pour l'annee active.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </div>
  );
};

const Detail = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className={styles.detail}>
    <label>{label}</label>
    <p>{value}</p>
  </div>
);

export default TeacherProfile;
