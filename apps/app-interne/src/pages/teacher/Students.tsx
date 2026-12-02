import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Loader2, Mail, MapPin, Phone, Search, User, Users, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import styles from './TeacherCommon.module.css';
import {
  buildTeacherOptions,
  filterAffectations,
  loadTeacherWorkspace,
  studentIdOf,
  studentNameOf,
  toArray,
  type TeacherWorkspace,
} from './teacherWorkspace';

const getFiliereLabel = (filiere: any) => (
  filiere?.nom_filiere ||
  filiere?.libelle ||
  filiere?.nom ||
  filiere?.code_filiere ||
  'Filiere'
);

const getNiveauLabel = (niveau: any) => (
  niveau?.nom_niveau ||
  niveau?.libelle ||
  niveau?.nom ||
  niveau?.code_niveau ||
  'Niveau'
);

const getInitials = (name: string) => {
  const parts = name.split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] || ''}${parts[1]?.[0] || ''}`.toUpperCase() || 'ET';
};

const getPhotoUrl = (student: any) => {
  const value = student?.personne?.photo_url || student?.photo_url || student?.photo;
  if (!value) return '';
  if (/^https?:\/\//i.test(value) || value.startsWith('/')) return value;
  return `/${value}`;
};

const getStudentKey = (student: any) => String(
  studentIdOf(student) ||
  student.id_etudiant ||
  student.matricule ||
  student.code_apogee ||
  student.personne?.id_personne ||
  studentNameOf(student),
);

const getSectionLabel = (inscription: any) => {
  const section = inscription?.section || inscription?.groupe?.section || {};
  return (
    section.nom_section ||
    section.libelle ||
    section.nom ||
    (section.numero ? `Section ${section.numero}` : '') ||
    (section.numero_section ? `Section ${section.numero_section}` : '') ||
    (inscription?.section_id ? `Section ${inscription.section_id}` : '') ||
    'Non affecte'
  );
};

const getGroupeLabel = (inscription: any) => {
  const groupe = inscription?.groupe || {};
  return (
    groupe.nom_groupe ||
    groupe.libelle ||
    groupe.nom ||
    (groupe.numero ? `Groupe ${groupe.numero}` : '') ||
    (groupe.numero_groupe ? `Groupe ${groupe.numero_groupe}` : '') ||
    (inscription?.groupe_id ? `Groupe ${inscription.groupe_id}` : '') ||
    '-'
  );
};

const getStudentCampus = (student: any, inscription: any) => (
  inscription?.campus ||
  student?.campus ||
  student?.admission_dossier?.campus ||
  student?.personne?.candidat?.dossiers?.[0]?.campus ||
  null
);

const getCampusLabel = (campus: any) => (
  campus?.nom_campus ||
  campus?.nom ||
  campus?.libelle ||
  campus?.ville ||
  '-'
);

const hasSection = (inscription: any) => {
  const label = getSectionLabel(inscription);
  return Boolean(
    inscription?.section_id ||
    inscription?.section?.id_section ||
    inscription?.groupe?.section?.id_section ||
    (label && label !== 'Non affecte'),
  );
};

const getMatchingInscriptions = (student: any, filiereId: string, niveauId: string) => {
  const inscriptions = Array.isArray(student?.inscriptions) ? student.inscriptions : [];
  return inscriptions.filter((inscription: any) => (
    (!filiereId || String(inscription.filiere_id || inscription.filiere?.id_filiere) === filiereId) &&
    (!niveauId || String(inscription.niveau_id || inscription.niveau?.id_niveau) === niveauId)
  ));
};

const pickDisplayInscription = (student: any, filiereId: string, niveauId: string) => {
  const matching = getMatchingInscriptions(student, filiereId, niveauId);
  const candidates = matching.length > 0 ? matching : (Array.isArray(student?.inscriptions) ? student.inscriptions : []);

  return [...candidates].sort((a: any, b: any) => {
    const sectionScore = Number(hasSection(b)) - Number(hasSection(a));
    if (sectionScore !== 0) return sectionScore;
    return Number(b.id_inscription || 0) - Number(a.id_inscription || 0);
  })[0] || {};
};

const scopeAndDedupeStudents = (items: any[], filiereId: string, niveauId: string) => {
  const byStudent = new Map<string, any>();

  items.forEach((student) => {
    const inscription = pickDisplayInscription(student, filiereId, niveauId);
    const matchesSelection = (
      (!filiereId || String(inscription.filiere_id || inscription.filiere?.id_filiere) === filiereId) &&
      (!niveauId || String(inscription.niveau_id || inscription.niveau?.id_niveau) === niveauId)
    );
    if (!matchesSelection) return;

    const key = getStudentKey(student);
    const normalized = { ...student, __displayInscription: inscription };
    const existing = byStudent.get(key);
    if (!existing || (!hasSection(existing.__displayInscription) && hasSection(inscription))) {
      byStudent.set(key, normalized);
    }
  });

  return Array.from(byStudent.values());
};

const TeacherStudents: React.FC = () => {
  const { user } = useAuth();
  const [workspace, setWorkspace] = useState<TeacherWorkspace | null>(null);
  const [selectedFiliereId, setSelectedFiliereId] = useState('');
  const [selectedNiveauId, setSelectedNiveauId] = useState('');
  const [students, setStudents] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await loadTeacherWorkspace(user?.prof_id);
        if (!mounted) return;

        const options = buildTeacherOptions(data.affectations);
        const firstFiliereId = String(options.filieres[0]?.id_filiere || '');
        const firstNiveauId = String(
          buildTeacherOptions(filterAffectations(data.affectations, { filiereId: firstFiliereId })).niveaux[0]?.id_niveau ||
          '',
        );

        setWorkspace(data);
        setSelectedFiliereId(firstFiliereId);
        setSelectedNiveauId(firstNiveauId);
      } catch (err) {
        console.error(err);
        if (mounted) setError("Impossible de charger les affectations du professeur.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [user?.prof_id]);

  const filiereOptions = useMemo(
    () => buildTeacherOptions(workspace?.affectations || []).filieres,
    [workspace],
  );

  const niveauOptions = useMemo(() => {
    const scopedAffectations = filterAffectations(workspace?.affectations || [], {
      filiereId: selectedFiliereId,
    });
    return buildTeacherOptions(scopedAffectations).niveaux;
  }, [workspace, selectedFiliereId]);

  useEffect(() => {
    if (!selectedFiliereId) {
      setSelectedNiveauId('');
      return;
    }

    if (!niveauOptions.some((niveau: any) => String(niveau.id_niveau) === selectedNiveauId)) {
      setSelectedNiveauId(String(niveauOptions[0]?.id_niveau || ''));
    }
  }, [niveauOptions, selectedFiliereId, selectedNiveauId]);

  useEffect(() => {
    let mounted = true;

    const loadStudents = async () => {
      if (!selectedFiliereId || !selectedNiveauId) {
        setStudents([]);
        return;
      }

      try {
        setStudentsLoading(true);
        const response = await api.getEtudiants({
          limit: 500,
          filiereId: Number(selectedFiliereId),
          niveauId: Number(selectedNiveauId),
        });
        const scopedStudents = scopeAndDedupeStudents(toArray(response), selectedFiliereId, selectedNiveauId);
        if (mounted) setStudents(scopedStudents);
      } catch (err) {
        console.error(err);
        if (mounted) {
          setStudents([]);
          setError('Impossible de charger les etudiants de ce niveau.');
        }
      } finally {
        if (mounted) setStudentsLoading(false);
      }
    };

    loadStudents();
    return () => {
      mounted = false;
    };
  }, [selectedFiliereId, selectedNiveauId]);

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return students;
    return students.filter((student) => {
      const person = student.personne || {};
      const inscription = student.__displayInscription || pickDisplayInscription(student, selectedFiliereId, selectedNiveauId);
      const campus = getStudentCampus(student, inscription);
      return [
        studentNameOf(student),
        student.matricule,
        student.code_apogee,
        person.email_academique,
        person.email_personnel,
        getSectionLabel(inscription),
        getGroupeLabel(inscription),
        getCampusLabel(campus),
        campus?.ville,
      ].some((value) => String(value || '').toLowerCase().includes(query));
    });
  }, [students, search, selectedFiliereId, selectedNiveauId]);

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} size={32} />
        <p>Chargement des etudiants...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Mes etudiants</h1>
          <p className={styles.subtitle}>
            Consultez les etudiants par filiere et niveau selon vos affectations.
          </p>
        </div>
        <div className={styles.dateDisplay}>
          <Users size={20} />
          <span>{visibleStudents.length} etudiant(s)</span>
        </div>
      </div>

      {error && <div className={styles.emptyState}>{error}</div>}

      <div className={styles.panel}>
        <div className={styles.formGrid}>
          <label className={styles.field}>
            Filiere
            <select
              className={`${styles.input} ${styles.select}`}
              value={selectedFiliereId}
              onChange={(event) => {
                setSelectedFiliereId(event.target.value);
                setSearch('');
              }}
            >
              {filiereOptions.length === 0 && <option value="">Aucune filiere affectee</option>}
              {filiereOptions.map((filiere: any) => (
                <option key={filiere.id_filiere} value={filiere.id_filiere}>
                  {getFiliereLabel(filiere)}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.field}>
            Niveau
            <select
              className={`${styles.input} ${styles.select}`}
              value={selectedNiveauId}
              onChange={(event) => {
                setSelectedNiveauId(event.target.value);
                setSearch('');
              }}
              disabled={!selectedFiliereId || niveauOptions.length === 0}
            >
              {niveauOptions.length === 0 && <option value="">Aucun niveau affecte</option>}
              {niveauOptions.map((niveau: any) => (
                <option key={niveau.id_niveau} value={niveau.id_niveau}>
                  {getNiveauLabel(niveau)}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.field}>
            Recherche
            <div className={styles.searchBox}>
              <Search size={18} />
              <input
                className={styles.searchInput}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Nom, email, section..."
              />
            </div>
          </label>
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.cardHeader}>
          <h2>Liste des etudiants</h2>
          {studentsLoading && (
            <span className={styles.inlineActions}>
              <Loader2 className={styles.spinnerSmall} size={18} />
              Chargement
            </span>
          )}
        </div>

        <table className={styles.table}>
          <thead>
            <tr>
              <th>Etudiant</th>
                <th>Section</th>
              <th>Groupe</th>
              <th>Contact</th>
              <th>Campus</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleStudents.map((student) => {
              const name = studentNameOf(student);
              const person = student.personne || {};
              const inscription = student.__displayInscription || pickDisplayInscription(student, selectedFiliereId, selectedNiveauId);
              const campus = getStudentCampus(student, inscription);
              const campusLabel = getCampusLabel(campus);
              const photoUrl = getPhotoUrl(student);
              return (
                <tr key={studentIdOf(student)}>
                  <td>
                    <div className={styles.studentIdentity}>
                      <div className={styles.studentPhoto}>
                        {photoUrl ? <img src={photoUrl} alt={name} /> : getInitials(name)}
                      </div>
                      <div>
                        <p className={styles.studentName}>{name}</p>
                        <p className={styles.studentId}>
                          {person.cin || person.cne || inscription.niveau?.code_niveau || '-'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>{getSectionLabel(inscription)}</td>
                  <td>{getGroupeLabel(inscription)}</td>
                  <td>
                    <div className={styles.studentMeta}>
                      <span><Mail size={14} /> {person.email_academique || person.email_personnel || '-'}</span>
                      <span><Phone size={14} /> {person.telephone || person.tel || '-'}</span>
                    </div>
                  </td>
                  <td>
                    <span className={styles.studentMetaLine}>
                      <MapPin size={14} />
                      <span>
                        <strong>{campusLabel}</strong>
                        {campus?.ville && campus.ville !== campusLabel && <small>{campus.ville}</small>}
                      </span>
                    </span>
                  </td>
                  <td>
                    <span className={styles.statusBadge}>
                      {student.statut || inscription.statut || 'Actif'}
                    </span>
                  </td>
                  <td>
                    <button className={styles.iconAction} type="button" onClick={() => setSelectedStudent(student)}>
                      <Eye size={16} />
                      Details
                    </button>
                  </td>
                </tr>
              );
            })}
            {!studentsLoading && visibleStudents.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <div className={styles.emptyState}>
                    Aucun etudiant trouve pour cette filiere et ce niveau.
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedStudent && (() => {
        const name = studentNameOf(selectedStudent);
        const person = selectedStudent.personne || {};
        const inscription = selectedStudent.__displayInscription || pickDisplayInscription(selectedStudent, selectedFiliereId, selectedNiveauId);
        const campus = getStudentCampus(selectedStudent, inscription);
        const photoUrl = getPhotoUrl(selectedStudent);

        return (
          <div className={styles.modalOverlay} role="dialog" aria-modal="true">
            <div className={styles.profilePanel}>
              <div className={styles.profileHeader}>
                <div className={styles.studentIdentity}>
                  <div className={styles.profilePhoto}>
                    {photoUrl ? <img src={photoUrl} alt={name} /> : getInitials(name)}
                  </div>
                  <div>
                    <h2>{name}</h2>
                  </div>
                </div>
                <button className={styles.closeButton} type="button" onClick={() => setSelectedStudent(null)}>
                  <X size={20} />
                </button>
              </div>

              <div className={styles.profileGrid}>
                <div>
                  <span>Nom complet</span>
                  <strong>{name}</strong>
                </div>
                <div>
                  <span>CIN / CNE</span>
                  <strong>{person.cin || person.cne || '-'}</strong>
                </div>
                <div>
                  <span>Email academique</span>
                  <strong>{person.email_academique || '-'}</strong>
                </div>
                <div>
                  <span>Telephone</span>
                  <strong>{person.telephone || person.tel || '-'}</strong>
                </div>
                <div>
                  <span>Filiere</span>
                  <strong>{getFiliereLabel(inscription.filiere)}</strong>
                </div>
                <div>
                  <span>Niveau</span>
                  <strong>{getNiveauLabel(inscription.niveau)}</strong>
                </div>
                <div>
                  <span>Section</span>
                  <strong>{getSectionLabel(inscription)}</strong>
                </div>
                <div>
                  <span>Groupe</span>
                  <strong>{getGroupeLabel(inscription)}</strong>
                </div>
                <div>
                  <span>Campus</span>
                  <strong>{getCampusLabel(campus)}</strong>
                  {campus?.ville && campus.ville !== getCampusLabel(campus) && <small>{campus.ville}</small>}
                </div>
                <div>
                  <span>Statut</span>
                  <strong>{selectedStudent.statut || inscription.statut || 'Actif'}</strong>
                </div>
              </div>

              <div className={styles.profileFooter}>
                <User size={18} />
                Profil etudiant consulte en lecture seule.
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default TeacherStudents;
