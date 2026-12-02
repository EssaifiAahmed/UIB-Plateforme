import React, { useState, useEffect } from 'react';
import {
  Bell,
  Send,
  Trash2,
  Users,
  School,
  Clock,
  CheckCircle,
  Megaphone,
  User,
  Layers,
  Loader2,
  Mail
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import styles from './Notifications.module.css';

const NotificationsPage: React.FC = () => {
  const { user } = useAuth();

  // Form states
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [canal, setCanal] = useState('PLATEFORME');
  const [cible, setCible] = useState('TOUS');

  // Selection states
  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedGroupe, setSelectedGroupe] = useState('');
  const [selectedEtudiant, setSelectedEtudiant] = useState('');
  const [historyFiliere, setHistoryFiliere] = useState('');
  const [historyEtudiant, setHistoryEtudiant] = useState('');

  // Data states
  const [filieres, setFilieres] = useState<any[]>([]);
  const [groupes, setGroupes] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);

  // UI states
  const [loadingData, setLoadingData] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // School context
  const agentSchoolId = user?.ecole?.id || user?.ecole?.id_ecole || user?.ecole_id;
  const agentCampusId = user?.ecole?.campus?.id_campus || user?.campus_id;
  const currentSchool = user?.ecole?.nom || "Service scolarité";

  useEffect(() => {
    loadSelectionData();
  }, [agentSchoolId, agentCampusId]);

  useEffect(() => {
    loadHistory();
  }, [agentSchoolId, agentCampusId, historyFiliere, historyEtudiant]);

  const loadSelectionData = async () => {
    try {
      setLoadingData(true);
      const [filiereData, groupeData, studentData] = await Promise.all([
        api.getFilieres({ ecoleId: agentSchoolId }).catch(() => []),
        api.getGroupes().catch(() => []),
        api.getEtudiants({ ecoleId: agentSchoolId, campusId: agentCampusId }).catch(() => []),
      ]);
      setFilieres(Array.isArray(filiereData) ? filiereData : (filiereData.data || []));
      setGroupes(Array.isArray(groupeData) ? groupeData : (groupeData.data || []));
      setStudents(Array.isArray(studentData) ? studentData : (studentData.data || []));
    } catch (err) {
      console.error('Failed to load notification targets:', err);
    } finally {
      setLoadingData(false);
    }
  };

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await api.getNotificationsHistory({
        ecoleId: agentSchoolId ? Number(agentSchoolId) : undefined,
        campusId: agentCampusId ? Number(agentCampusId) : undefined,
        filiereId: historyFiliere ? Number(historyFiliere) : undefined,
        etudiantId: historyEtudiant ? Number(historyEtudiant) : undefined,
      });
      const list = Array.isArray(res) ? res : (res.data || []);
      setHistory(list);
    } catch (err) {
      console.error('Failed to load notifications history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const getStudentFiliereId = (student: any) => {
    const activeInscription = student?.inscriptions?.[0] || student?.inscription_active || student?.active_inscription;
    return String(student?.filiere_id || activeInscription?.filiere_id || activeInscription?.filiere?.id_filiere || '');
  };

  const historyStudents = historyFiliere
    ? students.filter((student) => getStudentFiliereId(student) === historyFiliere)
    : students;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!title.trim() || !message.trim()) {
      setError('Veuillez remplir le titre et le message.');
      return;
    }

    // Validation targets
    if (cible === 'FILIERE' && !selectedFiliere) {
      setError('Veuillez sélectionner une filière.');
      return;
    }
    if (cible === 'GROUPE' && !selectedGroupe) {
      setError('Veuillez sélectionner un groupe.');
      return;
    }
    if (cible === 'ETUDIANT' && !selectedEtudiant) {
      setError('Veuillez sélectionner un étudiant.');
      return;
    }

    try {
      setSending(true);

      const payload = {
        canal,
        sujet: title,
        contenu: message,
        cible,
        ecole_id: agentSchoolId ? Number(agentSchoolId) : undefined,
        campus_id: agentCampusId ? Number(agentCampusId) : undefined,
        filiere_id: cible === 'FILIERE' ? parseInt(selectedFiliere) : undefined,
        groupe_id: cible === 'GROUPE' ? parseInt(selectedGroupe) : undefined,
        etudiant_id: cible === 'ETUDIANT' ? parseInt(selectedEtudiant) : undefined,
      };

      await api.sendNotification(payload);

      setSuccess('Notification envoyée avec succès.');
      setTitle('');
      setMessage('');
      setSelectedFiliere('');
      setSelectedGroupe('');
      setSelectedEtudiant('');

      // Reload history
      await loadHistory();
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'envoi de la notification.');
    } finally {
      setSending(false);
    }
  };

  const getTargetText = () => {
    if (cible === 'TOUS') {
      return `Cette notification sera envoyée à tous les étudiants de ${currentSchool}`;
    }
    if (cible === 'FILIERE') {
      const fil = filieres.find(f => String(f.id_filiere) === selectedFiliere);
      return fil
        ? `Cette notification sera envoyée aux étudiants de la filière: ${fil.nom}`
        : 'Veuillez sélectionner une filière cible';
    }
    if (cible === 'GROUPE') {
      const grp = groupes.find(g => String(g.id_groupe) === selectedGroupe);
      return grp
        ? `Cette notification sera envoyée aux étudiants du groupe: ${grp.nom}`
        : 'Veuillez sélectionner un groupe cible';
    }
    if (cible === 'ETUDIANT') {
      const stud = students.find(s => String(s.id_etudiant) === selectedEtudiant);
      const studName = stud?.personne ? `${stud.personne.prenom} ${stud.personne.nom}` : (stud?.nom || '');
      return stud
        ? `Cette notification sera envoyée uniquement à l'étudiant: ${studName}`
        : 'Veuillez sélectionner un étudiant cible';
    }
    return '';
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerInfo}>
          <h1 className={styles.title}>Notifications École</h1>
          <p className={styles.subtitle}>Diffusez des informations importantes aux étudiants de <strong>{currentSchool}</strong></p>
        </div>
      </header>

      <div className={styles.grid}>
        <div className={styles.composerSection}>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>
              <Megaphone size={20} className={styles.icon} />
              Nouvelle Notification
            </h2>
            <form onSubmit={handleSend} className={styles.form}>
              {error && <div style={{ color: '#ef4444', backgroundColor: '#fef2f2', padding: '0.75rem', borderRadius: '0.5rem', fontSize: '0.875rem', fontWeight: '500' }}>{error}</div>}
              {success && <div style={{ color: '#10b981', backgroundColor: '#ecfdf5', padding: '0.75rem', borderRadius: '0.5rem', fontSize: '0.875rem', fontWeight: '500' }}>{success}</div>}

              {/* Canal Selector */}
              <div className={styles.field}>
                <label>Canal de diffusion</label>
                <select value={canal} onChange={(e) => setCanal(e.target.value)}>
                  <option value="PLATEFORME">Plateforme ERP (Notification Interne)</option>
                  <option value="EMAIL">E-mail Académique</option>
                </select>
              </div>

              {/* Cible Selector */}
              <div className={styles.field}>
                <label>Cible de diffusion</label>
                <select value={cible} onChange={(e) => { setCible(e.target.value); setError(''); setSuccess(''); }}>
                  <option value="TOUS">Tous les étudiants ({currentSchool})</option>
                  <option value="FILIERE">Par Filière</option>
                  <option value="GROUPE">Par Groupe d'étude</option>
                  <option value="ETUDIANT">Étudiant Spécifique</option>
                </select>
              </div>

              {/* Dynamic target select fields */}
              {cible === 'FILIERE' && (
                <div className={styles.field}>
                  <label>Sélectionner la Filière *</label>
                  <select value={selectedFiliere} onChange={(e) => setSelectedFiliere(e.target.value)}>
                    <option value="">-- Choisir une filière --</option>
                    {filieres.map((f: any) => (
                      <option key={f.id_filiere} value={f.id_filiere}>{f.nom} ({f.code})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Groupe Selector */}
              {cible === 'GROUPE' && (
                <div className={styles.field}>
                  <label>Sélectionner le Groupe *</label>
                  <select value={selectedGroupe} onChange={(e) => setSelectedGroupe(e.target.value)}>
                    <option value="">-- Choisir un groupe --</option>
                    {groupes.map((g: any) => (
                      <option key={g.id_groupe} value={g.id_groupe}>{g.nom} ({g.code})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Etudiant Selector */}
              {cible === 'ETUDIANT' && (
                <div className={styles.field}>
                  <label>Sélectionner l'Étudiant *</label>
                  <select value={selectedEtudiant} onChange={(e) => setSelectedEtudiant(e.target.value)}>
                    <option value="">-- Choisir un étudiant --</option>
                    {students.map((s: any) => {
                      const name = s.personne ? `${s.personne.prenom} ${s.personne.nom}` : (s.nom || '');
                      return (
                        <option key={s.id_etudiant} value={s.id_etudiant}>{name}</option>
                      );
                    })}
                  </select>
                </div>
              )}

              {/* Subject */}
              <div className={styles.field}>
                <label>Sujet de la notification</label>
                <input
                  type="text"
                  placeholder="Ex: Changement de salle, Rappel d'inscription..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {/* Content */}
              <div className={styles.field}>
                <label>Message</label>
                <textarea
                  rows={5}
                  placeholder="Écrivez votre message ici..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                ></textarea>
              </div>

              <div className={styles.targetInfo}>
                <Users size={16} />
                <span>{getTargetText()}</span>
              </div>

              <button type="submit" className={styles.sendBtn} disabled={sending}>
                {sending ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    Envoyer la notification
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <div className={styles.historySection}>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Historique</h2>
            <div className={styles.historyFilters}>
              <div className={styles.field}>
                <label>Filiere</label>
                <select
                  value={historyFiliere}
                  onChange={(e) => {
                    setHistoryFiliere(e.target.value);
                    setHistoryEtudiant('');
                  }}
                >
                  <option value="">Toutes les filieres de l'ecole</option>
                  {filieres.map((f: any) => (
                    <option key={f.id_filiere} value={f.id_filiere}>{f.nom}</option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label>Etudiant</label>
                <select value={historyEtudiant} onChange={(e) => setHistoryEtudiant(e.target.value)}>
                  <option value="">Tous les etudiants</option>
                  {historyStudents.map((s: any) => {
                    const name = s.personne ? `${s.personne.prenom} ${s.personne.nom}` : (s.nom || '');
                    return (
                      <option key={s.id_etudiant} value={s.id_etudiant}>{name}</option>
                    );
                  })}
                </select>
              </div>
            </div>
            <div className={styles.historyList}>
              {loadingHistory ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '2rem 0' }}>
                  <Loader2 size={24} className="animate-spin" style={{ color: '#00599c' }} />
                  <p style={{ fontSize: '0.875rem', color: '#64748b' }}>Chargement de l'historique...</p>
                </div>
              ) : history.length > 0 ? (
                history.map((item: any) => {
                  const destName = item.destinataire
                    ? `${item.destinataire.prenom} ${item.destinataire.nom}`
                    : 'Diffusion de masse';

                  return (
                    <div key={item.id_notification} className={styles.historyItem}>
                      <div className={styles.itemHeader}>
                        <p className={styles.itemTitle}>{item.sujet}</p>
                        <span className={styles.itemDate}>
                          {item.date_envoi ? new Date(item.date_envoi).toLocaleDateString() : 'N/A'}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.8125rem', color: '#475569', margin: '0.5rem 0', lineHeight: '1.4' }}>
                        {item.contenu}
                      </p>
                      <div className={styles.itemFooter}>
                        <span className={styles.itemReach}>
                          <User size={12} /> {destName}
                        </span>
                        <span className={styles.itemStatus} style={{ color: item.canal === 'EMAIL' ? '#2563eb' : '#10b981' }}>
                          {item.canal === 'EMAIL' ? <Mail size={12} /> : <Bell size={12} />} {item.canal}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '0.875rem', padding: '2rem 0' }}>
                  Aucune notification envoyée.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;
