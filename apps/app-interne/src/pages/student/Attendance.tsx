import React, { useEffect, useState } from 'react';
import { BarChart3, Clock, AlertCircle, ChevronRight, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { detectAcademicYear } from '../../lib/academicYear';
import styles from './Attendance.module.css';

const Attendance: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [absences, setAbsences] = useState<any[]>([]);
  const [studentId, setStudentId] = useState<number | null>(null);
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [selectedYearId, setSelectedYearId] = useState('');
  const [expandedModuleKey, setExpandedModuleKey] = useState<string | null>(null);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [student, yearsResponse] = await Promise.all([
          api.getCurrentStudent(),
          api.getAnneesUniversitaires().catch(() => ({ data: [] })),
        ]);
        const years = Array.isArray(yearsResponse) ? yearsResponse : (yearsResponse.data || []);
        const yearId = detectAcademicYear(years);
        const id = student?.id_etudiant || student?.id || null;

        setStudentId(id);
        setAcademicYears(years);
        setSelectedYearId(yearId ? String(yearId) : '');

        if (id) {
          const data = await api.getAbsences({
            etudiant_id: id,
            ...(yearId ? { anneeId: yearId } : {}),
            limit: 500,
          });
          setAbsences(Array.isArray(data) ? data : (data.data || []));
        } else {
          setAbsences(student?.absences || []);
        }
      } catch (error) {
        console.error('Failed to fetch attendance:', error);
        setAbsences([]);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, []);

  useEffect(() => {
    if (!studentId || !selectedYearId) return;
    const fetchYearAbsences = async () => {
      try {
        setLoading(true);
        const data = await api.getAbsences({
          etudiant_id: studentId,
          anneeId: Number(selectedYearId),
          limit: 500,
        });
        setAbsences(Array.isArray(data) ? data : (data.data || []));
      } catch (error) {
        console.error('Failed to fetch attendance year:', error);
        setAbsences([]);
      } finally {
        setLoading(false);
      }
    };
    fetchYearAbsences();
  }, [studentId, selectedYearId]);

  const getStatusStyles = (absentCount: number, maxAbsences?: number | null) => {
    if (typeof maxAbsences === 'number' && maxAbsences >= 0) {
      if (absentCount > maxAbsences) return { label: 'Seuil depasse', bg: '#FCE8E6', text: '#C5221F', border: '#FAD2CF' };
      if (maxAbsences > 0 && absentCount >= maxAbsences) return { label: 'Seuil atteint', bg: '#FFF8E1', text: '#F57F17', border: '#FFECB3' };
      if (maxAbsences > 0 && absentCount / maxAbsences >= 0.75) return { label: 'Attention', bg: '#FFF8E1', text: '#F57F17', border: '#FFECB3' };
      return { label: 'En regle', bg: '#E6F4EA', text: '#137333', border: '#CEEAD6' };
    }
    if (absentCount === 0) return { label: 'Excellent', bg: '#E6F4EA', text: '#137333', border: '#CEEAD6' };
    if (absentCount < 5) return { label: 'Bon', bg: '#E6F4EA', text: '#137333', border: '#CEEAD6' };
    if (absentCount < 10) return { label: 'Attention', bg: '#FFF8E1', text: '#F57F17', border: '#FFECB3' };
    return { label: 'Critique', bg: '#FCE8E6', text: '#C5221F', border: '#FAD2CF' };
  };

  const getTeacherName = (absence: any) => {
    const people = [
      absence.seance?.affectation?.prof?.personne,
      ...(absence.element?.affectations || []).map((affectation: any) => affectation?.prof?.personne),
    ].filter(Boolean);

    const names = people
      .map((person: any) => `${person.prenom || ''} ${person.nom || ''}`.trim())
      .filter(Boolean);

    return names[0] || 'Non assigne';
  };

  const formatAbsenceDate = (value: any) => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('fr-FR');
  };

  const formatSessionTime = (absence: any) => {
    const start = absence.seance?.heure_debut || absence.heure_debut;
    const end = absence.seance?.heure_fin || absence.heure_fin;
    if (!start && !end) return '-';
    return [start, end].filter(Boolean).join(' - ');
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement de vos absences...</p>
      </div>
    );
  }

  const summaryMap: Record<string, any> = {};
  absences.forEach((absence) => {
    const module = absence.element?.module;
    const key = module?.id_module ? `module-${module.id_module}` : (module?.nom || absence.element?.nom || 'Module inconnu');
    if (!summaryMap[key]) {
      summaryMap[key] = {
        key,
        name: module?.nom || absence.element?.nom || 'Module inconnu',
        code: module?.code || absence.element?.code || '',
        elements: new Set<string>(),
        teachers: new Set<string>(),
        instructor: 'Non assigne',
        totalHours: absence.element?.volume_horaire || 0,
        absences: 0,
        unjustified: 0,
        maxAbsences: typeof absence.module_absence_limit === 'number' ? absence.module_absence_limit : null,
        items: [],
      };
    }
    const teacherName = getTeacherName(absence);
    if (absence.element?.nom) summaryMap[key].elements.add(absence.element.nom);
    if (teacherName && teacherName !== 'Non assigne') {
      summaryMap[key].teachers.add(teacherName);
      summaryMap[key].instructor = Array.from(summaryMap[key].teachers).join(', ');
    }
    summaryMap[key].items.push(absence);
    summaryMap[key].absences += 1;
    if (!absence.est_justifiee) summaryMap[key].unjustified += 1;
  });

  const modules = Object.values(summaryMap).map((module: any) => ({
    ...module,
    elements: Array.from(module.elements || []),
    teachers: Array.from(module.teachers || []),
  }));
  const totalAbsences = absences.length;
  const pendingJustifications = absences.filter((absence) => !absence.est_justifiee).length;
  const selectedYear = academicYears.find((year) => String(year.id_annee) === selectedYearId);
  const isHistoricalYear = selectedYear ? !selectedYear.est_active : false;

  return (
    <div className={styles.attendancePage}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.pageTitle}>Assiduite et Absences</h1>
          <p className={styles.pageSubtitle}>Suivi de vos absences enregistrees par la scolarite.</p>
        </div>
        <div className={styles.headerActions}>
          {isHistoricalYear && <span className={styles.historyBadge}>Historique lecture seule</span>}
          <select
            value={selectedYearId}
            onChange={(event) => setSelectedYearId(event.target.value)}
            className={styles.yearSelect}
          >
            {academicYears.map((year) => (
              <option key={year.id_annee} value={year.id_annee}>
                {year.libelle}{year.est_active ? ' - annee active' : ''}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <div>
              <p className={styles.cardLabel}>Assiduite</p>
              <h3 className={styles.cardValue}>{totalAbsences > 0 ? 'En regle' : 'Parfait'}</h3>
            </div>
            <div className={`${styles.iconWrapper} ${styles.iconPrimary}`}>
              <BarChart3 size={20} />
            </div>
          </div>
          <div className={styles.cardFooter}>
            <span className={styles.statusChipGood}>{totalAbsences} absences</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <div>
              <p className={styles.cardLabel}>Heures manquees (est.)</p>
              <h3 className={styles.cardValue}>{totalAbsences * 2}h</h3>
            </div>
            <div className={`${styles.iconWrapper} ${styles.iconSecondary}`}>
              <Clock size={20} />
            </div>
          </div>
          <div className={styles.cardFooter} />
        </div>

        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <div>
              <p className={styles.cardLabel}>Non justifiees</p>
              <h3 className={styles.cardValue}>{pendingJustifications}</h3>
            </div>
            <div className={`${styles.iconWrapper} ${styles.iconTertiary}`}>
              <AlertCircle size={20} />
            </div>
          </div>
          <div className={styles.cardFooterCol}>
            <p className={styles.footerText}>Les justificatifs sont deposes en papier aupres de la scolarite.</p>
          </div>
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <h2 className={styles.tableTitle}>Details des absences par module</h2>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.trackerTable}>
            <thead>
              <tr>
                <th>Module / element</th>
                <th>Enseignant</th>
                <th className={styles.textCenter}>Absences</th>
                <th className={styles.textCenter}>Seuil DP</th>
                <th>Statut</th>
                <th className={styles.textRight}>Details</th>
              </tr>
            </thead>
            <tbody>
              {modules.length > 0 ? (
                modules.map((module: any, idx) => {
                  const statusStyle = getStatusStyles(module.absences, module.maxAbsences);
                  const isExpanded = expandedModuleKey === module.key;
                  return (
                    <React.Fragment key={module.key || idx}>
                      <tr className={styles.tableRow}>
                        <td>
                          <div className={styles.moduleName}>{module.name}</div>
                          {module.code && <div className={styles.moduleId}>{module.code}</div>}
                          {module.elements?.length > 0 && <div className={styles.moduleId}>{module.elements.join(', ')}</div>}
                        </td>
                        <td className={styles.instructor}>{module.instructor}</td>
                        <td className={`${styles.textCenter} ${styles.boldText}`}>{module.absences}</td>
                        <td className={`${styles.textCenter} ${styles.boldText}`}>
                          {typeof module.maxAbsences === 'number' ? `${module.absences} / ${module.maxAbsences}` : 'Non configure'}
                        </td>
                        <td>
                          <span
                            className={styles.statusBadge}
                            style={{
                              backgroundColor: statusStyle.bg,
                              color: statusStyle.text,
                              borderColor: statusStyle.border,
                            }}
                          >
                            {statusStyle.label}
                          </span>
                        </td>
                        <td className={styles.textRight}>
                          <button
                            className={`${styles.chevronBtn} ${isExpanded ? styles.chevronBtnOpen : ''}`}
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() => setExpandedModuleKey(isExpanded ? null : module.key)}
                          >
                            <ChevronRight size={20} />
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className={styles.detailsRow}>
                          <td colSpan={6}>
                            <div className={styles.detailsPanel}>
                              <div className={styles.detailsTitle}>Details des absences</div>
                              <div className={styles.detailsList}>
                                {(module.items || []).map((absence: any) => (
                                  <div key={absence.id_absence || `${module.key}-${absence.date_absence}`} className={styles.detailsItem}>
                                    <div>
                                      <span className={styles.detailsLabel}>Element</span>
                                      <strong>{absence.element?.nom || '-'}</strong>
                                    </div>
                                    <div>
                                      <span className={styles.detailsLabel}>Date</span>
                                      <strong>{formatAbsenceDate(absence.date_absence)}</strong>
                                    </div>
                                    <div>
                                      <span className={styles.detailsLabel}>Horaire</span>
                                      <strong>{formatSessionTime(absence)}</strong>
                                    </div>
                                    <div>
                                      <span className={styles.detailsLabel}>Enseignant</span>
                                      <strong>{getTeacherName(absence)}</strong>
                                    </div>
                                    <div className={styles.detailsStatus}>
                                      <span className={absence.est_justifiee ? styles.justifiedBadge : styles.unjustifiedBadge}>
                                        {absence.est_justifiee ? 'Justifiee' : 'Non justifiee'}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className={styles.emptyTable}>Aucune absence enregistree pour cette annee.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Attendance;
