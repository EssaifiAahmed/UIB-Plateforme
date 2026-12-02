import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, Loader2, LockKeyhole, Pencil, School, X } from 'lucide-react';
import { api, resolveApiFileUrl } from '../../lib/api';
import { detectAcademicYear } from '../../lib/academicYear';
import styles from './Profile.module.css';

const toDateInput = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};

const buildForm = (student: any) => {
  const person = student?.personne || {};
  return {
    email_personnel: person.email_personnel || '',
    date_naissance: toDateInput(person.date_naissance),
    nationalite: person.nationalite || '',
    sexe: person.sexe || '',
    telephone: person.telephone || '',
    adresse: person.adresse || '',
    photo_url: person.photo_url || '',
  };
};

const Profile: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState<any | null>(null);
  const [activeAcademicYearId, setActiveAcademicYearId] = useState<number | null>(null);
  const [editingEnabled, setEditingEnabled] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState(buildForm(null));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [profile, setting, academicYears] = await Promise.all([
          api.getCurrentStudent(),
          api.getStudentProfileEditingSetting().catch(() => ({ enabled: false })),
          api.getAnneesUniversitaires().catch(() => ({ data: [] })),
        ]);
        setStudent(profile);
        setForm(buildForm(profile));
        setEditingEnabled(setting.enabled === true);
        const years = Array.isArray(academicYears) ? academicYears : (academicYears?.data || []);
        setActiveAcademicYearId(detectAcademicYear(years));
      } catch (loadError) {
        console.error('Failed to load student profile:', loadError);
        setError('Impossible de charger le profil étudiant.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const person = student?.personne || {};
  const inscription = useMemo(() => {
    const inscriptions = student?.inscriptions || [];
    return inscriptions.find((item: any) => Number(item.annee_id || item.annee?.id_annee) === activeAcademicYearId)
      || inscriptions.find((item: any) => item.annee?.est_active)
      || inscriptions[0]
      || {};
  }, [student, activeAcademicYearId]);
  const admissionDossiers = person?.candidat?.dossiers || [];
  const admissionDossier = student?.admission_dossier || admissionDossiers[0] || {};
  const admittedVoeu = student?.admission_filiere
    ? { filiere: student.admission_filiere }
    : admissionDossiers.flatMap((dossier: any) => dossier.voeux || []).find((voeu: any) => voeu.statut === 'ADMIS') || admissionDossier?.voeux?.[0] || {};
  const admissionFiliere = admittedVoeu?.filiere || student?.admission_filiere || {};
  const filiere = inscription?.filiere?.id_filiere ? inscription.filiere : admissionFiliere;
  const ecole = filiere?.departement?.ecole || admissionDossier?.ecole || {};
  const campus = student?.campus || {};
  const section = inscription?.groupe?.section || {};
  const learningGroups = (inscription?.groupes || [])
    .map((membership: any) => membership.groupe || membership)
    .filter((group: any) => group?.id_groupe || group?.numero);
  const learningGroupLabel = learningGroups.length
    ? learningGroups.map((group: any) => `${group.type || 'Groupe'} ${group.numero}`).join(' / ')
    : (inscription?.groupe?.numero ? `${inscription.groupe.type || 'Groupe'} ${inscription.groupe.numero}` : '-');
  const fullName = `${person.prenom || ''} ${person.nom || ''}`.trim() || '-';
  const initials = `${person.prenom?.[0] || ''}${person.nom?.[0] || ''}`.toUpperCase() || 'ET';
  const photoUrl = resolveApiFileUrl(editing ? form.photo_url : person.photo_url);

  const birthDate = useMemo(() => {
    if (!person.date_naissance) return '-';
    return new Date(person.date_naissance).toLocaleDateString('fr-FR');
  }, [person.date_naissance]);

  const startEditing = () => {
    setForm(buildForm(student));
    setMessage('');
    setError('');
    setEditing(true);
  };

  const cancelEditing = () => {
    setForm(buildForm(student));
    setEditing(false);
    setError('');
  };

  const handlePhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('La photo doit être au format JPG, PNG ou WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('La photo ne doit pas dépasser 5 Mo.');
      return;
    }
    try {
      setUploading(true);
      setError('');
      const uploaded = await api.uploadFile(file);
      const url = uploaded?.url || uploaded?.file_url || uploaded?.path;
      if (!url) throw new Error("L'URL de la photo est introuvable.");
      setForm((current) => ({ ...current, photo_url: url }));
    } catch (uploadError: any) {
      setError(uploadError?.message || 'Impossible de téléverser la photo.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const saveProfile = async () => {
    try {
      setSaving(true);
      setError('');
      setMessage('');
      const updated = await api.updateMyStudentProfile({
        ...form,
        email_personnel: form.email_personnel.trim() || undefined,
        date_naissance: form.date_naissance || undefined,
      });
      setStudent(updated);
      setForm(buildForm(updated));
      setEditing(false);
      setMessage('Vos informations personnelles ont été enregistrées.');
    } catch (saveError: any) {
      setError(saveError?.message || 'Impossible de modifier le profil.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className={styles.profilePage}><Loader2 className="animate-spin" /> Chargement du profil...</div>;
  }

  return (
    <div className={styles.profilePage}>
      <header className={styles.header}>
        <div>
          <h2 className={styles.pageTitle}>Profil Etudiant</h2>
          <p className={styles.pageSubtitle}>{editingEnabled ? 'La modification de vos informations personnelles est autorisée.' : 'Votre profil est actuellement en lecture seule.'}</p>
        </div>
        {editingEnabled ? (
          editing ? (
            <div className={styles.headerActions}>
              <button type="button" className={styles.secondaryButton} onClick={cancelEditing} disabled={saving || uploading}><X size={16} /> Annuler</button>
              <button type="button" className={styles.primaryButton} onClick={saveProfile} disabled={saving || uploading}>{saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Enregistrer</button>
            </div>
          ) : <button type="button" className={styles.secondaryButton} onClick={startEditing}><Pencil size={16} /> Modifier mes informations</button>
        ) : <span className={styles.lockedBadge}><LockKeyhole size={15} /> Modification désactivée</span>}
      </header>

      {message && <div className={styles.successMessage}>{message}</div>}
      {error && <div className={styles.errorMessage}>{error}</div>}

      <div className={styles.grid}>
        <section className={`${styles.card} ${styles.personalCard}`}>
          <div className={styles.profileHeader}>
            <div className={styles.avatarWrapper}>
              {photoUrl ? <img src={photoUrl} alt={fullName} className={styles.avatarLarge} /> : <div className={`${styles.avatarLarge} ${styles.avatarFallback}`}>{initials}</div>}
              {editing && (
                <>
                  <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} hidden />
                  <button type="button" className={styles.photoButton} onClick={() => photoInputRef.current?.click()} disabled={uploading} title="Changer la photo">
                    {uploading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
                  </button>
                </>
              )}
            </div>
            <div className={styles.profileHeaderText}>
              <h3 className={styles.studentName}>{fullName}</h3>
              <span className={styles.statusChip}>{inscription.status || 'ETUDIANT'}</span>
              {editing && <p className={styles.photoHint}>Photo JPG, PNG ou WebP · 5 Mo maximum</p>}
            </div>
          </div>

          <div className={styles.detailsSection}>
            <h4 className={styles.sectionTitle}>Informations personnelles</h4>
            {editing ? (
              <div className={styles.editGrid}>
                <ProfileField label="Date de naissance"><input type="date" value={form.date_naissance} onChange={(event) => setForm({ ...form, date_naissance: event.target.value })} /></ProfileField>
                <ProfileField label="Email personnel"><input type="email" value={form.email_personnel} onChange={(event) => setForm({ ...form, email_personnel: event.target.value })} /></ProfileField>
                <ProfileField label="Téléphone"><input value={form.telephone} onChange={(event) => setForm({ ...form, telephone: event.target.value })} /></ProfileField>
                <ProfileField label="Nationalité"><input value={form.nationalite} onChange={(event) => setForm({ ...form, nationalite: event.target.value })} /></ProfileField>
                <ProfileField label="Sexe"><select value={form.sexe} onChange={(event) => setForm({ ...form, sexe: event.target.value })}><option value="">Non renseigné</option><option value="M">Masculin</option><option value="F">Féminin</option></select></ProfileField>
                <ProfileField label="Adresse" wide><textarea value={form.adresse} onChange={(event) => setForm({ ...form, adresse: event.target.value })} /></ProfileField>
              </div>
            ) : (
              <div className={styles.detailsGrid}>
                <Detail label="Date de naissance" value={birthDate} />
                <Detail label="Email académique" value={person.email_academique || '-'} />
                <Detail label="Email personnel" value={person.email_personnel || '-'} />
                <Detail label="Téléphone" value={person.telephone || '-'} />
                <Detail label="Nationalité" value={person.nationalite || '-'} />
                <Detail label="Sexe" value={person.sexe || '-'} />
                <Detail label="Adresse" value={person.adresse || '-'} wide />
              </div>
            )}
          </div>
        </section>

        <section className={`${styles.card} ${styles.academicCard}`}>
          <div className={styles.cardHeader}><School className={styles.headerIcon} /><h3 className={styles.cardTitle}>Dossier Academique</h3></div>
          <div className={styles.academicDetails}>
            <div className={styles.academicGrid}>
              <Detail label="Ecole" value={ecole?.nom || '-'} bold />
              <Detail label="Campus" value={[campus.nom, campus.ville].filter(Boolean).join(' - ') || '-'} />
              <Detail label="Filiere" value={filiere.nom || '-'} />
              <Detail label="Niveau" value={inscription?.niveau?.nom || inscription?.niveau?.code || '-'} />
              <Detail label="Section" value={section.numero ? `Section ${section.numero}` : '-'} />
              <Detail label="Groupes TD / TP" value={learningGroupLabel} />
              <Detail label="Annee universitaire" value={inscription?.annee?.libelle || '-'} />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

const Detail = ({ label, value, wide = false, bold = false }: { label: string; value: string; wide?: boolean; bold?: boolean }) => (
  <div className={styles.detailItem} style={wide ? { gridColumn: '1 / -1' } : undefined}><label>{label}</label><p className={bold ? styles.boldText : undefined}>{value}</p></div>
);

const ProfileField = ({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) => (
  <label className={styles.editField} style={wide ? { gridColumn: '1 / -1' } : undefined}><span>{label}</span>{children}</label>
);

export default Profile;
