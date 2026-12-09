const PRODUCTION_API_ORIGIN =
  'https://api-erp-uib-prod-bfezahabdudcddhb.spaincentral-01.azurewebsites.net'

export const API_ORIGIN = (
  import.meta.env.DEV
    ? 'http://localhost:3005'
    : import.meta.env.VITE_ERP_API_ORIGIN || PRODUCTION_API_ORIGIN
).replace(/\/$/, '')

export const API_URL = (
  import.meta.env.DEV
    ? '/api'
    : import.meta.env.VITE_ERP_API_URL || `${API_ORIGIN}/api`
).replace(/\/$/, '')

export const resolveApiFileUrl = (url?: string | null) => {
  if (!url) return '';

  if (url.startsWith('/')) return `${API_ORIGIN}${url}`;

  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return `${API_ORIGIN}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    return url;
  }

  return url;
};

function getStoredToken() {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
}

function getAuthHeaders() {
  const token = getStoredToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function getUploadHeaders(): Record<string, string> {
  const token = getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function getErrorMessage(res: Response, fallback: string) {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const errorBody = await res.json().catch(() => null);
    const message = errorBody?.message || errorBody?.error;
    return Array.isArray(message) ? message.join(', ') : message || fallback;
  }

  const text = await res.text().catch(() => '');
  return text || fallback;
}

/** Enregistre la réponse comme fichier, sous le nom donné par le serveur (Content-Disposition). */
async function saveDownload(res: Response, fallbackName: string) {
  const name = res.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1] || fallbackName;
  const url = URL.createObjectURL(await res.blob());
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
  return name;
}

export const api = {
  // --- Auth ---
  async login(email: string, pass: string) {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass }),
    });
    if (!res.ok) throw new Error('Invalid credentials');
    return res.json();
  },
  async requestPasswordReset(email: string) {
    const res = await fetch(`${API_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const message = Array.isArray(err.message) ? err.message[0] : err.message;
      throw new Error(message || "Impossible d'envoyer le code de réinitialisation.");
    }
    return res.json();
  },
  async resetPassword(email: string, otp: string, password: string) {
    const res = await fetch(`${API_URL}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        password,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const message = Array.isArray(err.message) ? err.message[0] : err.message;
      throw new Error(message || 'Code invalide ou expiré.');
    }
    return res.json();
  },

  // --- Super Admin / Comptes ---
  async getAccounts(params?: { page?: number; limit?: number; search?: string; role?: string }) {
    const query = new URLSearchParams({ limit: '50', ...(params as any) }).toString();
    const res = await fetch(`${API_URL}/accounts?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch accounts');
    return res.json();
  },
  async createAccount(data: any) {
    const res = await fetch(`${API_URL}/accounts`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create account');
    }
    return res.json();
  },
  async updateAccount(id: number, data: any) {
    const res = await fetch(`${API_URL}/accounts/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update account');
    }
    return res.json();
  },
  async deleteAccount(id: number) {
    const res = await fetch(`${API_URL}/accounts/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to delete account');
    }
    return res.json();
  },
  async getPresidentKpis() {
    const res = await fetch(`${API_URL}/president/kpis`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch president KPIs');
    return res.json();
  },

  // --- Étudiants ---
  async getEtudiants(params?: {
    page?: number;
    limit?: number;
    ecoleId?: number;
    campusId?: number;
    filiereId?: number;
    niveauId?: number;
    anneeId?: number;
    sectionId?: number;
    groupeId?: number;
  }) {
    const query = new URLSearchParams(
      Object.entries(params || {})
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([key, value]) => [key, String(value)]),
    ).toString();
    const res = await fetch(`${API_URL}/etudiants?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch etudiants');
    return res.json();
  },
  async getEtudiant(id: number) {
    const res = await fetch(`${API_URL}/etudiants/${id}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch etudiant');
    return res.json();
  },
  async getCurrentStudent() {
    const res = await fetch(`${API_URL}/etudiants/me`, { headers: getAuthHeaders() });
    if (res.ok) return res.json();

    const userRaw = localStorage.getItem('user') || sessionStorage.getItem('user');
    const currentUser = userRaw ? JSON.parse(userRaw) : null;
    const listRes = await fetch(`${API_URL}/etudiants?limit=500`, { headers: getAuthHeaders() });
    if (!listRes.ok) throw new Error('Failed to fetch current student');

    const payload = await listRes.json();
    const students = Array.isArray(payload) ? payload : (payload.data || []);
    const userEmail = currentUser?.email?.toLowerCase?.();
    const student = students.find((item: any) => {
      const personne = item.personne || {};
      return (
        Number(personne.id_personne) === Number(currentUser?.sub) ||
        personne.email_academique?.toLowerCase?.() === userEmail ||
        personne.email_personnel?.toLowerCase?.() === userEmail
      );
    });

    if (!student?.id_etudiant) throw new Error('Failed to fetch current student');
    return this.getEtudiant(student.id_etudiant);
  },

  async getStudentProfileEditingSetting() {
    const res = await fetch(`${API_URL}/etudiants/profile-editing/settings`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Impossible de charger le réglage du profil étudiant.'));
    return res.json();
  },
  async updateStudentProfileEditingSetting(enabled: boolean) {
    const res = await fetch(`${API_URL}/etudiants/profile-editing/settings`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ enabled }),
    });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Impossible de modifier le réglage du profil étudiant.'));
    return res.json();
  },
  async updateMyStudentProfile(data: {
    email_personnel?: string;
    date_naissance?: string;
    nationalite?: string;
    sexe?: string;
    telephone?: string;
    adresse?: string;
    photo_url?: string;
  }) {
    const res = await fetch(`${API_URL}/etudiants/me/profile`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Impossible de modifier le profil étudiant.'));
    return res.json();
  },

  // --- Professeurs ---
  async getProfesseurs(params?: { page?: number; limit?: number; ecoleId?: number; campusId?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/professeurs?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch professeurs');
    return res.json();
  },
  async getProfesseur(id: number) {
    const res = await fetch(`${API_URL}/professeurs/${id}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch professeur');
    return res.json();
  },
  async getCurrentProfessor() {
    const res = await fetch(`${API_URL}/professeurs/me`, { headers: getAuthHeaders() });
    if (res.ok) return res.json();

    const userRaw = localStorage.getItem('user') || sessionStorage.getItem('user');
    const currentUser = userRaw ? JSON.parse(userRaw) : null;
    const listRes = await fetch(`${API_URL}/professeurs?limit=500`, { headers: getAuthHeaders() });
    if (!listRes.ok) throw new Error('Failed to fetch current professor');

    const payload = await listRes.json();
    const professors = Array.isArray(payload) ? payload : (payload.data || []);
    const userEmail = currentUser?.email?.toLowerCase?.();
    const professor = professors.find((item: any) => {
      const personne = item.personne || {};
      return (
        Number(item.id_prof) === Number(currentUser?.prof_id) ||
        Number(personne.id_personne) === Number(currentUser?.personne_id || currentUser?.sub) ||
        personne.email_academique?.toLowerCase?.() === userEmail
      );
    });

    if (!professor?.id_prof) throw new Error('Failed to fetch current professor');
    return this.getProfesseur(professor.id_prof);
  },
  async createProfesseur(data: {
    email: string;
    password: string;
    nom: string;
    prenom: string;
    cin?: string;
    telephone?: string;
    statut: 'PERMANENT' | 'VACATAIRE';
    type_contrat?: 'CDI' | 'CDD_2_ANS' | 'CDD_4_ANS';
    charge_horaire_min?: number;
    date_recrutement?: string;
    ecole_id: number;
    campus_id?: number;
    filiere_ids?: number[];
  }) {
    const res = await fetch(`${API_URL}/professeurs`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create professeur');
    }
    return res.json();
  },
  async updateProfesseurAccess(id: number, data: { ecole_id: number; campus_id?: number; statut?: 'PERMANENT' | 'VACATAIRE'; filiere_ids?: number[] }) {
    const res = await fetch(`${API_URL}/professeurs/${id}/access`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update professor access');
    }
    return res.json();
  },

  // --- Admissions ---
  async getAdmissions(params?: { page?: number; limit?: number; ecoleId?: number; campusId?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/admissions?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch admissions');
    return res.json();
  },
  /** Dossier complet du candidat (ZIP « Nom_Cycle_Année ») ; le 1er téléchargement verrouille sa candidature. */
  async downloadAdmissionZip(id: number) {
    const res = await fetch(`${API_URL}/admissions/${id}/zip`, { headers: getUploadHeaders() });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Téléchargement du dossier impossible'));
    return saveDownload(res, `dossier_${id}.zip`);
  },
  /** Excel des boursiers du périmètre (président : toutes les écoles, ou celle choisie). */
  async downloadBoursiersExcel(params?: { ecoleId?: number }) {
    const query = params?.ecoleId ? `?ecoleId=${params.ecoleId}` : '';
    const res = await fetch(`${API_URL}/admissions/export/boursiers${query}`, { headers: getUploadHeaders() });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Export des demandes de bourse impossible'));
    await saveDownload(res, 'demandes_bourse.xlsx');
    return { total: Number(res.headers.get('x-total') || 0) };
  },
  async getAdmissionDrafts(params?: { page?: number; limit?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/admissions/drafts?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch admission drafts');
    return res.json();
  },

  async updateAdmissionStatus(id: number, statut: string) {
    const res = await fetch(`${API_URL}/admissions/${id}/status`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ statut }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update admission status');
    }
    return res.json();
  },
  async updateAdmissionScholarship(id: number, data: { decision: string; taux?: number }) {
    const res = await fetch(`${API_URL}/admissions/${id}/scholarship`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update scholarship decision');
    }
    return res.json();
  },

  // --- Filières ---
  async getFilieres(params?: { page?: number; limit?: number; ecoleId?: number }) {
    const query = new URLSearchParams({ limit: '100', ...(params as any) }).toString();
    const res = await fetch(`${API_URL}/filieres?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch filieres');
    return res.json();
  },
  async getFiliereCapacities(params?: { ecoleId?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/filieres/capacites?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch filiere capacities');
    return res.json();
  },
  async createSection(data: { filiere_id: number; annee_id: number; niveau_id: number; numero: number; capacite_max?: number }) {
    const res = await fetch(`${API_URL}/sections`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create section');
    }
    return res.json();
  },
  async cloneSectionsFromPreviousYear(data: { filiere_id: number; annee_id: number; niveau_id: number; source_annee_id?: number }) {
    const res = await fetch(`${API_URL}/sections/clone-from-previous-year`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to clone sections');
    }
    return res.json();
  },
  async updateNiveauCapacity(filiereId: number, niveauId: number, data: { annee_id: number; capacite_max: number }) {
    const res = await fetch(`${API_URL}/filieres/${filiereId}/niveaux/${niveauId}/capacite`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update level capacity');
    }
    return res.json();
  },
  async updateSection(id: number, data: Partial<{ capacite_max: number }>) {
    const res = await fetch(`${API_URL}/sections/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update section');
    }
    return res.json();
  },
  async deleteSection(id: number) {
    const res = await fetch(`${API_URL}/sections/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to delete section');
    }
    return res.json();
  },
  async assignInscriptionSection(inscriptionId: number, sectionId: number) {
    const res = await fetch(`${API_URL}/inscriptions-annuelles/${inscriptionId}/section`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ section_id: sectionId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to assign section');
    }
    return res.json();
  },

  async getAnneesUniversitaires() {
    const res = await fetch(`${API_URL}/annees-universitaires?limit=100`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch academic years');
    return res.json();
  },
  async createAnneeUniversitaire(data: { libelle: string; date_debut: string; date_fin: string; est_active?: boolean }) {
    const res = await fetch(`${API_URL}/annees-universitaires`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create academic year');
    }
    return res.json();
  },
  async activateAnneeUniversitaire(id: number) {
    const res = await fetch(`${API_URL}/annees-universitaires/${id}/activate`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to activate academic year');
    }
    return res.json();
  },
  async getAcademicClosures(params?: { anneeId?: number; ecoleId?: number; formationType?: string; filiereId?: number; niveauId?: number }) {
    const query = new URLSearchParams(
      Object.entries(params || {})
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([key, value]) => [key, String(value)]),
    ).toString();
    const res = await fetch(`${API_URL}/academic-closures?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch academic closures');
    return res.json();
  },
  async closeAcademicSemester(data: { annee_id: number; ecole_id?: number; formation_type: string; filiere_id: number; niveau_id: number; semestre: string; note?: string }) {
    const res = await fetch(`${API_URL}/academic-closures/semester`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to close semester');
    }
    return res.json();
  },
  async closeAcademicYear(data: { annee_id: number; ecole_id?: number; formation_type: string; filiere_id: number; niveau_id: number; required_semesters: string[]; note?: string }) {
    const res = await fetch(`${API_URL}/academic-closures/year`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to close academic year');
    }
    return res.json();
  },
  async simulateAcademicYearClosure(data: { annee_id: number; ecole_id?: number; formation_type: string; filiere_id: number; niveau_id: number; required_semesters: string[]; note?: string }) {
    const res = await fetch(`${API_URL}/academic-closures/year/simulate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to simulate academic year closure');
    }
    return res.json();
  },
  async reopenAcademicClosure(data: { annee_id: number; ecole_id?: number; formation_type: string; filiere_id: number; niveau_id: number; target_type: 'SEMESTRE' | 'ANNEE'; semestre?: string; note?: string }) {
    const res = await fetch(`${API_URL}/academic-closures/reopen`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to reopen academic closure');
    }
    return res.json();
  },
  async getNiveauxEtude() {
    const res = await fetch(`${API_URL}/niveaux-etude?limit=100`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch study levels');
    return res.json();
  },
  async getFiliere(id: number) {
    const res = await fetch(`${API_URL}/filieres/${id}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch filiere');
    return res.json();
  },
  async createFiliere(data: { nom: string; code: string; type: string; departement_id: number; duree_annees?: number; capacite_max?: number }) {
    const res = await fetch(`${API_URL}/filieres`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create filiere');
    return res.json();
  },
  async updateFiliere(id: number, data: Partial<{ nom: string; code: string; type: string; departement_id: number; duree_annees: number; capacite_max: number }>) {
    const res = await fetch(`${API_URL}/filieres/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update filiere');
    return res.json();
  },
  async deleteFiliere(id: number) {
    const res = await fetch(`${API_URL}/filieres/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete filiere');
    return res.json();
  },

  // --- Départements ---
  async getDepartements(params?: { page?: number; limit?: number }) {
    const query = new URLSearchParams({ limit: '100', ...(params as any) }).toString();
    const res = await fetch(`${API_URL}/departements?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch departements');
    return res.json();
  },
  async createDepartement(data: { nom: string; code: string; ecole_id: number }) {
    const res = await fetch(`${API_URL}/departements`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create departement');
    return res.json();
  },
  async updateDepartement(id: number, data: Partial<{ nom: string; code: string; ecole_id: number }>) {
    const res = await fetch(`${API_URL}/departements/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update departement');
    return res.json();
  },
  async deleteDepartement(id: number) {
    const res = await fetch(`${API_URL}/departements/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete departement');
    return res.json();
  },

  // --- Écoles ---
  async getEcoles(params?: { page?: number; limit?: number }) {
    const query = new URLSearchParams({ limit: '100', ...(params as any) }).toString();
    const res = await fetch(`${API_URL}/ecoles?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch ecoles');
    return res.json();
  },
  async getEcole(id: number) {
    const res = await fetch(`${API_URL}/ecoles/${id}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch ecole');
    return res.json();
  },

  // --- Modules ---
  async getModules(params?: { page?: number; limit?: number; ecoleId?: number }) {
    const query = new URLSearchParams({ limit: '500', ...(params as any) }).toString();
    const res = await fetch(`${API_URL}/modules?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch modules');
    return res.json();
  },
  async getModuleAbsenceLimits(params?: { anneeId?: number; filiereId?: number; ecoleId?: number }) {
    const query = new URLSearchParams(
      Object.fromEntries(
        Object.entries(params || {})
          .filter(([, value]) => value !== undefined && value !== null)
          .map(([key, value]) => [key, String(value)]),
      ),
    ).toString();
    const res = await fetch(`${API_URL}/module-absence-limits${query ? `?${query}` : ''}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Failed to fetch module absence limits'));
    return res.json();
  },
  async updateModuleAbsenceLimit(data: {
    annee_id: number;
    filiere_id: number;
    module_id: number;
    max_absences: number;
  }) {
    const res = await fetch(`${API_URL}/module-absence-limits`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Failed to update module absence limit'));
    return res.json();
  },
  async createModule(data: { nom: string; code: string }) {
    const res = await fetch(`${API_URL}/modules`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create module');
    return res.json();
  },
  async updateModule(id: number, data: Partial<{ nom: string; code: string }>) {
    const res = await fetch(`${API_URL}/modules/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update module');
    return res.json();
  },
  async deleteModule(id: number) {
    const res = await fetch(`${API_URL}/modules/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete module');
    return res.json();
  },

  // --- Éléments ---
  async getElements(params?: { page?: number; limit?: number; ecoleId?: number }) {
    const query = new URLSearchParams({
      limit: String(params?.limit ?? 1000),
      ...(params?.page ? { page: String(params.page) } : {}),
      ...(params?.ecoleId ? { ecoleId: String(params.ecoleId) } : {}),
    }).toString();
    const res = await fetch(`${API_URL}/elements?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch elements');
    return res.json();
  },
  async createElement(data: { module_id: number; nom: string; code: string }) {
    const res = await fetch(`${API_URL}/elements`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create element');
    return res.json();
  },
  async updateElement(id: number, data: Partial<{ nom: string; code: string }>) {
    const res = await fetch(`${API_URL}/elements/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update element');
    return res.json();
  },
  async deleteElement(id: number) {
    const res = await fetch(`${API_URL}/elements/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete element');
    return res.json();
  },

  // --- Plan d'études (pour lier Module à Filière) ---
  async createPlanEtude(data: { filiere_id: number; module_id: number; annee_id: number; semestre: string }) {
    const res = await fetch(`${API_URL}/plan-etudes`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to link module to filiere');
    return res.json();
  },
  async getPlanEtudes(filiereId: number, anneeId: number) {
    const res = await fetch(`${API_URL}/plan-etudes/filiere/${filiereId}/annee/${anneeId}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch plan etudes');
    return res.json();
  },
  async updatePlanEtudeSemester(data: { filiere_id: number; module_id: number; annee_id: number; semestre: string }) {
    const res = await fetch(`${API_URL}/plan-etudes/filiere/${data.filiere_id}/module/${data.module_id}/annee/${data.annee_id}/semestre`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ semestre: data.semestre }),
    });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Failed to update plan etude semester'));
    return res.json();
  },
  async getElementFilieres(filiereId: number) {
    const res = await fetch(`${API_URL}/element-filieres/filiere/${filiereId}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch element weights');
    return res.json();
  },
  async upsertElementFiliere(data: { element_id: number; filiere_id: number; poids: number }) {
    const res = await fetch(`${API_URL}/element-filieres`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to save element weight');
    return res.json();
  },
  async updateModuleElementWeights(data: { filiere_id: number; module_id: number; weights: { element_id: number; poids: number }[] }) {
    const res = await fetch(`${API_URL}/element-filieres/module-weights`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to save module weights');
    }
    return res.json();
  },
  async removeElementFiliere(elementId: number, filiereId: number) {
    const res = await fetch(`${API_URL}/element-filieres/element/${elementId}/filiere/${filiereId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to detach element from filiere');
    return res.json();
  },
  async removePlanEtude(data: { filiere_id: number; module_id: number; annee_id: number; semestre: string }) {
    const res = await fetch(`${API_URL}/plan-etudes/filiere/${data.filiere_id}/module/${data.module_id}/annee/${data.annee_id}/semestre/${data.semestre}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to detach module from filiere');
    return res.json();
  },

  // --- Paiements & Finance (apps/api/src/modules/paiements) ---
  async getPayments() {
    const res = await fetch(`${API_URL}/paiements`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch payments');
    return res.json();
  },
  async createPayment(data: { dossier_id: number; agent_finance_id?: number; montant: number; mode_paiement: string; reference?: string; recu_url?: string }) {
    const res = await fetch(`${API_URL}/paiements`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create payment');
    return res.json();
  },
  async updatePayment(id: number, data: Partial<{ dossier_id: number; agent_finance_id: number; montant: number; mode_paiement: string; reference: string; recu_url: string }>) {
    const res = await fetch(`${API_URL}/paiements/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update payment');
    return res.json();
  },
  async deletePayment(id: number) {
    const res = await fetch(`${API_URL}/paiements/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete payment');
    return res.json();
  },
  async submitStudentTransfer(data: { montant: number; recu_url: string; reference?: string; type_paiement?: 'SCOLARITE' | 'INTERNAT' | 'TRANSPORT' | 'INTERNAT_TRANSPORT' }) {
    const res = await fetch(`${API_URL}/finance/paiements-virement`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errorBody = await res.json().catch(() => null);
      throw new Error(errorBody?.message || errorBody?.error || 'Failed to submit transfer receipt');
    }
    return res.json();
  },
  async validateFinancePayment(id: number, data: { statut: 'VALIDE' | 'REFUSE'; montant?: number; motif?: string }) {
    const res = await fetch(`${API_URL}/finance/paiements/${id}/validation`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to validate payment');
    return res.json();
  },
  async createFinanceInvoice(data: { dossier_id: number; paiement_id?: number; montant: number; type_paiement?: string; mode_reglement: string; reference?: string; statut?: string }) {
    const res = await fetch(`${API_URL}/finance/factures`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create finance invoice');
    return res.json();
  },
  async getFinanceInvoices() {
    const res = await fetch(`${API_URL}/finance/factures`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch finance invoices');
    return res.json();
  },
  async updateFinanceInvoice(id: number, data: Partial<{ reference: string; montant: number; type_paiement: string; mode_reglement: string; statut: string }>) {
    const res = await fetch(`${API_URL}/finance/factures/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update finance invoice');
    return res.json();
  },
  async deleteFinanceInvoice(id: number) {
    const res = await fetch(`${API_URL}/finance/factures/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete finance invoice');
    return res.json();
  },
  async uploadPaymentProof(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_URL}/files/upload`, {
      method: 'POST',
      headers: getUploadHeaders(),
      body: formData,
    });
    if (!res.ok) {
      throw new Error(await getErrorMessage(res, 'Erreur lors du téléversement du fichier.'));
    }
    return res.json();
  },
  async uploadFile(file: File) {
    return this.uploadPaymentProof(file);
  },

  // --- Bourses (apps/api/src/modules/bourses) ---
  async getScholarships() {
    const res = await fetch(`${API_URL}/bourses`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch scholarships');
    return res.json();
  },

  // --- Dossiers Financiers ---
  async getDossiersFinanciers() {
    const res = await fetch(`${API_URL}/dossiers-financiers`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch financial files');
    return res.json();
  },

  async getMyFinancialDossier() {
    const res = await fetch(`${API_URL}/finance/dossiers/me`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch my financial file');
    return res.json();
  },

  async getFinanceDossiers() {
    const res = await fetch(`${API_URL}/finance/dossiers`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch finance dossiers');
    return res.json();
  },
  async getStudentServices() {
    const res = await fetch(`${API_URL}/finance/services-etudiants`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch student services');
    return res.json();
  },
  async getMyStudentServices() {
    const res = await fetch(`${API_URL}/finance/services-etudiants/me`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch my student services');
    return res.json();
  },
  async updateStudentService(etudiantId: number, data: { transport_actif: boolean; internat_actif: boolean; montant_transport: number; montant_internat: number; type_logement?: 'DOUBLE' | 'INDIVIDUELLE'; periode_paiement_services?: '1_MOIS' | '3_MOIS' | '6_MOIS' | 'ANNEE'; date_debut_service?: string; statut_paiement?: 'A_PAYER' | 'PAYE' }) {
    const res = await fetch(`${API_URL}/finance/services-etudiants/${etudiantId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update student service');
    return res.json();
  },

  // --- Inscriptions (apps/api/src/modules/inscriptions-annuelles) ---
  async getInscriptions(params?: { ecoleId?: number; campusId?: number; limit?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/inscriptions-annuelles?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch inscriptions');
    return res.json();
  },
  async createInscription(data: {
    etudiant_id: number;
    annee_id: number;
    filiere_id: number;
    niveau_id: number;
    groupe_id?: number;
    status?: 'EN_ATTENTE' | 'VALIDEE' | 'ACTIVE' | 'ABANDONNEE' | 'SUSPENDUE' | 'TARDIVE' | 'REFUSEE';
    est_redoublant?: boolean;
    est_tardive?: boolean;
  }) {
    const res = await fetch(`${API_URL}/inscriptions-annuelles`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create inscription');
    }
    return res.json();
  },
  async updateInscriptionStatus(id: number, status: string) {
    const res = await fetch(`${API_URL}/inscriptions-annuelles/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Failed to update inscription status');
    return res.json();
  },
  async updateInscription(id: number, data: {
    etudiant_id?: number;
    annee_id?: number;
    filiere_id?: number;
    niveau_id?: number;
    groupe_id?: number;
    status?: 'EN_ATTENTE' | 'VALIDEE' | 'ACTIVE' | 'ABANDONNEE' | 'SUSPENDUE' | 'TARDIVE' | 'REFUSEE';
    est_redoublant?: boolean;
    est_tardive?: boolean;
  }) {
    const res = await fetch(`${API_URL}/inscriptions-annuelles/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update inscription');
    }
    return res.json();
  },

  // --- Demandes de Documents (apps/api/src/modules/demandes-documents) ---
  async getDocumentRequests(params?: { ecoleId?: number; campusId?: number; limit?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/demandes-documents?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch document requests');
    return res.json();
  },
  async getMyDocumentRequests() {
    const res = await fetch(`${API_URL}/demandes-documents/me`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch my document requests');
    return res.json();
  },
  async getDocumentTypes(ecoleId?: number) {
    const query = new URLSearchParams(ecoleId ? { ecoleId: String(ecoleId) } : {}).toString();
    const res = await fetch(`${API_URL}/demandes-documents/types/config?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch document types');
    return res.json();
  },
  async updateDocumentTypes(data: { ecoleId?: number; types: any[] }) {
    const res = await fetch(`${API_URL}/demandes-documents/types/config`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update document types');
    return res.json();
  },
  async createMyDocumentRequest(data: { type_document: string }) {
    const res = await fetch(`${API_URL}/demandes-documents/me`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw new Error(await getErrorMessage(res, "Impossible d'envoyer la demande de document."));
    }
    return res.json();
  },
  async updateDocumentRequest(id: number, data: any) {
    const res = await fetch(`${API_URL}/demandes-documents/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update document request');
    return res.json();
  },
  async updateDocumentRequestStatus(id: number, statut: string) {
    const res = await fetch(`${API_URL}/demandes-documents/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ statut }),
    });
    if (!res.ok) throw new Error('Failed to update document status');
    return res.json();
  },
  async generateDocumentFromRequest(id: number) {
    const res = await fetch(`${API_URL}/demandes-documents/${id}/generate`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to generate document from request');
    return res.json();
  },

  // --- Absences (apps/api/src/modules/absences) ---
  async getAbsences(params?: { etudiant_id?: number; element_id?: number; ecoleId?: number; campusId?: number; filiereId?: number; niveauId?: number; anneeId?: number; sectionId?: number; formationType?: string; limit?: number }) {
    if (params?.etudiant_id) {
      const query = new URLSearchParams({
        ...(params.anneeId ? { anneeId: String(params.anneeId) } : {}),
      }).toString();
      const res = await fetch(`${API_URL}/absences/etudiant/${params.etudiant_id}${query ? `?${query}` : ''}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to fetch student absences');
      return res.json();
    }
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/absences?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch absences');
    return res.json();
  },
  async createAbsence(data: { etudiant_id: number; element_id: number; seance_id?: number; groupe_id?: number; date_absence: string; motif?: string }) {
    const res = await fetch(`${API_URL}/absences`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to log absence');
    return res.json();
  },
  async updateAbsence(id: number, data: Partial<{ est_justifiee: boolean; motif: string; justificatif_url: string }>) {
    const res = await fetch(`${API_URL}/absences/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Failed to update absence'));
    return res.json();
  },

  // --- Cahiers de textes ---
  async getCahiersTextes(params?: { ecoleId?: number; anneeId?: number; filiereId?: number; profId?: number; semestre?: string; search?: string }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/cahiers-textes${query ? `?${query}` : ''}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch logbooks');
    return res.json();
  },
  async createCahierTexte(data: {
    prof_id: number;
    annee_id: number;
    filiere_id: number;
    element_id: number;
    affectation_id?: number;
    niveau_id?: number;
    section_id?: number;
    groupe_id?: number;
    semestre: string;
    cycle?: string;
    date_seance: string;
    heure_debut: string;
    heure_fin: string;
    activites: string;
    objectifs: string;
  }) {
    const res = await fetch(`${API_URL}/cahiers-textes`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to save logbook');
    }
    return res.json();
  },

  // --- Notes (apps/api/src/modules/notes) ---
  async getNotes(etudiantId?: number, params?: { anneeId?: number; filiereId?: number; groupeId?: number; sectionId?: number; niveauId?: number; elementId?: number; semestre?: string; page?: number; limit?: number }) {
    const query = params ? `?${new URLSearchParams(params as any).toString()}` : '';
    const url = etudiantId ? `${API_URL}/notes/etudiant/${etudiantId}${query}` : `${API_URL}/notes${query}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch grades');
    return res.json();
  },
  async getGradebook(params: { anneeId: number; filiereId?: number; niveauId?: number; groupeId?: number; elementId: number; semestre?: string; profId?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/notes/gradebook?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch gradebook');
    return res.json();
  },
  async saveGradebook(data: {
    annee_id: number;
    filiere_id: number;
    niveau_id?: number;
    section_id?: number;
    groupe_id?: number;
    element_id: number;
    affectation_id?: number;
    prof_id: number;
    semestre?: string;
    weights?: Record<string, number>;
    records: { etudiant_id: number; values: Record<string, number | '' | null> }[];
  }) {
    const res = await fetch(`${API_URL}/notes/gradebook`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to save gradebook');
    }
    return res.json();
  },
  async getGradePublication(params: { anneeId: number; filiereId: number; niveauId?: number; semestre: string; elementId: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/notes/gradebook/publication?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch grade publication');
    return res.json();
  },
  async approveGradebook(data: { annee_id: number; filiere_id: number; niveau_id?: number; semestre: string; element_id: number }) {
    const res = await fetch(`${API_URL}/notes/gradebook/approve`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to approve gradebook');
    }
    return res.json();
  },
  async getGradeWeights(params: { anneeId: number; filiereId: number; elementId: number; profId?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/notes/gradebook/weights?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch grade weights');
    return res.json();
  },
  async saveGradeWeights(data: { annee_id: number; filiere_id: number; niveau_id?: number; semestre?: string; element_id: number; prof_id?: number | null; weights: Record<string, number> }) {
    const res = await fetch(`${API_URL}/notes/gradebook/weights`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to save grade weights');
    }
    return res.json();
  },
  async getElementDispenses(params: { anneeId: number; filiereId: number; niveauId?: number; moduleId?: number; elementId?: number; etudiantId?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/notes/element-dispenses?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch element dispenses');
    return res.json();
  },
  async saveElementDispense(data: { annee_id: number; filiere_id: number; element_id: number; etudiant_id: number; active: boolean; motif?: string }) {
    const res = await fetch(`${API_URL}/notes/element-dispenses`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to save element dispense');
    }
    return res.json();
  },
  async getNotesByControle(controleId: number) {
    const res = await fetch(`${API_URL}/notes/controle/${controleId}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch grades for controle');
    return res.json();
  },
  async createNote(data: { controle_id: number; etudiant_id: number; prof_id: number; valeur?: number; est_absent?: boolean; est_justifie?: boolean; est_validee?: boolean }) {
    const res = await fetch(`${API_URL}/notes`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create grade');
    }
    return res.json();
  },
  async updateNote(id: number, data: Partial<{ controle_id: number; etudiant_id: number; prof_id: number; valeur: number; est_absent: boolean; est_justifie: boolean; est_validee: boolean }>) {
    const res = await fetch(`${API_URL}/notes/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update grade');
    }
    return res.json();
  },

  // --- Affectations des Enseignants ---
  async getAffectationsByProfAndAnnee(profId: number, anneeId: number) {
    const res = await fetch(`${API_URL}/affectations-enseignants/prof/${profId}/annee/${anneeId}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch teacher assignments');
    return res.json();
  },
  async createAffectation(data: {
    prof_id: number;
    element_id: number;
    annee_id: number;
    filiere_id?: number;
    niveau_id?: number;
    type_seance: 'CM' | 'TD' | 'TP';
    section_id?: number;
    groupe_id?: number;
    volume_horaire?: number;
  }) {
    const res = await fetch(`${API_URL}/affectations-enseignants`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create teacher assignment');
    }
    return res.json();
  },
  async deleteAffectation(id: number) {
    const res = await fetch(`${API_URL}/affectations-enseignants/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete assignment');
    return res.json();
  },

  // --- Notifications (apps/api/src/modules/notifications) ---
  async sendNotification(payload: any) {
    const res = await fetch(`${API_URL}/notifications`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to send notification');
    return res.json();
  },
  async getNotificationsHistory(params?: { ecoleId?: number; campusId?: number; filiereId?: number; etudiantId?: number }) {
    const query = new URLSearchParams(
      Object.entries(params || {}).reduce((acc, [key, value]) => {
        if (value !== undefined && value !== null) acc[key] = String(value);
        return acc;
      }, {} as Record<string, string>),
    ).toString();
    const res = await fetch(`${API_URL}/notifications/all${query ? `?${query}` : ''}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch notifications history');
    return res.json();
  },
  async getCampus() {
    const res = await fetch(`${API_URL}/campus`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch campuses');
    return res.json();
  },
  async getSections(params?: { filiereId?: number; niveauId?: number; anneeId?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/sections?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch sections');
    return res.json();
  },
  async getGroupes(params?: { sectionId?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/groupes?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch student groups');
    return res.json();
  },
  async getSchedulePublications(params?: { ecoleId?: number; campusId?: number; filiereId?: number; niveauId?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/calendriers-academiques/publications?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch schedule publications');
    return res.json();
  },
  async getMySchedulePublication() {
    const res = await fetch(`${API_URL}/calendriers-academiques/publications/me`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch my schedule publication');
    return res.json();
  },
  async publishSchedule(data: any) {
    const res = await fetch(`${API_URL}/calendriers-academiques/publications`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to publish schedule');
    }
    return res.json();
  },
  async createEtudiant(data: any) {
    const res = await fetch(`${API_URL}/etudiants`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to enroll student');
    }
    return res.json();
  },
  async updateEtudiant(id: number, data: any) {
    const res = await fetch(`${API_URL}/etudiants/${id}`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update student');
    }
    return res.json();
  },
  async updateStudentServiceTarifs(data: { montant_transport: number; montant_internat?: number; montant_logement_double?: number; montant_logement_individuelle?: number }) {
    const res = await fetch(`${API_URL}/finance/services-etudiants/tarifs`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update student service tariffs');
    return res.json();
  },

  // --- Deliberations ---
  async getDeliberations() {
    const res = await fetch(`${API_URL}/deliberations?limit=100`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch deliberations');
    return res.json();
  },
  async getProgressionDecisions(params?: { anneeId?: number; ecoleId?: number; filiereId?: number; niveauId?: number; status?: string }) {
    const query = new URLSearchParams(
      Object.entries(params || {})
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .map(([key, value]) => [key, String(value)]),
    ).toString();
    const res = await fetch(`${API_URL}/deliberations/progression/students${query ? `?${query}` : ''}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch progression decisions');
    return res.json();
  },
  async decideProgression(id: number, data: { decision: 'VALIDE' | 'NON_VALIDE'; reason?: string }) {
    const res = await fetch(`${API_URL}/deliberations/progression/${id}/decision`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to apply progression decision');
    }
    return res.json();
  },
  async getDeliberation(id: number) {
    const res = await fetch(`${API_URL}/deliberations/${id}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch deliberation details');
    return res.json();
  },
  async getDeliberationNotesReview(id: number) {
    const res = await fetch(`${API_URL}/deliberations/${id}/notes-review`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch deliberation notes review');
    return res.json();
  },
  async getDeliberationNotesReviewByScope(params: {
    anneeId: number;
    filiereId: number;
    niveauId: number;
    semestre: string;
    campusId?: number;
  }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_URL}/deliberations/notes-review/scope?${query}`, { headers: getAuthHeaders() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to fetch deliberation notes preview');
    }
    return res.json();
  },
  async decideDeliberationReviewStudent(id: number, etudiantId: number, data: { decision: 'VALIDE' | 'NON_VALIDE'; reason?: string }) {
    const res = await fetch(`${API_URL}/deliberations/${id}/notes-review/${etudiantId}/decision`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to save deliberation review decision');
    }
    return res.json();
  },
  async updateDeliberationModuleFinalAverage(
    id: number,
    etudiantId: number,
    moduleId: number,
    data: { valeur: number; reason?: string },
  ) {
    const res = await fetch(`${API_URL}/deliberations/${id}/students/${etudiantId}/modules/${moduleId}/final-average`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update module final average');
    }
    return res.json();
  },
  async createDeliberation(data: {
    campus_id: number;
    annee_id: number;
    filiere_id: number;
    niveau_id: number;
    semestre: string;
    date_deliberation?: string;
    pv_contenu?: string;
    est_validee?: boolean;
    validee_par?: number;
    module_final_overrides?: Array<{
      etudiant_id: number;
      module_id: number;
      valeur: number;
      reason?: string;
    }>;
  }) {
    const res = await fetch(`${API_URL}/deliberations`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create deliberation');
    }
    return res.json();
  },
  async updateDeliberation(id: number, data: Partial<{
    date_deliberation: string;
    pv_contenu: string;
    est_validee: boolean;
  }>) {
    const res = await fetch(`${API_URL}/deliberations/${id}`, {
      method: 'PATCH',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update deliberation');
    }
    return res.json();
  },
  async deleteDeliberation(id: number) {
    const res = await fetch(`${API_URL}/deliberations/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to delete deliberation');
    }
    return res.json();
  },
  // --- Déclaration Ministère (apps/api/src/modules/ministere) ---
  async getMinistereReferentiels() {
    const res = await fetch(`${API_URL}/ministere/referentiels`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Référentiels indisponibles'));
    return res.json();
  },
  async getMinistereControle(type: 'etudiants' | 'diplomes', anneeId?: number) {
    const query = anneeId ? `?anneeId=${anneeId}` : '';
    const res = await fetch(`${API_URL}/ministere/${type}${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Contrôle impossible'));
    return res.json();
  },
  async downloadMinistereExport(type: 'etudiants' | 'diplomes', anneeId?: number) {
    const query = anneeId ? `?anneeId=${anneeId}` : '';
    const res = await fetch(`${API_URL}/ministere/${type}/export${query}`, { headers: getUploadHeaders() });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Export impossible'));
    const name = res.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1] || `${type}.xlsx`;
    const url = URL.createObjectURL(await res.blob());
    const link = Object.assign(document.createElement('a'), { href: url, download: name });
    link.click();
    URL.revokeObjectURL(url);
    return { total: Number(res.headers.get('x-total') || 0), nonConformes: Number(res.headers.get('x-non-conformes') || 0) };
  },
  async getMinistereFilieres() {
    const res = await fetch(`${API_URL}/ministere/filieres`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Filières indisponibles'));
    return res.json();
  },
  async setMinistereCodeFiliere(filiereId: number, code: string | null) {
    const res = await fetch(`${API_URL}/ministere/filieres/${filiereId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ code_ministere: code }),
    });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Rattachement impossible'));
    return res.json();
  },
  async retirerMinistereCodeFiliere(filiereId: number, code: string) {
    const res = await fetch(`${API_URL}/ministere/filieres/${filiereId}/codes/${encodeURIComponent(code)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Retrait impossible'));
    return res.json();
  },
  async getMinistereDossier(etudiantId: number) {
    const res = await fetch(`${API_URL}/ministere/etudiants/${etudiantId}/dossier`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Dossier introuvable'));
    return res.json();
  },
  async updateMinistereDossier(etudiantId: number, data: Record<string, unknown>) {
    const res = await fetch(`${API_URL}/ministere/etudiants/${etudiantId}/dossier`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Enregistrement impossible'));
    return res.json();
  },
  async importMinistereEtudiants(file: File, opts: { anneeId?: number; campusId?: number; dryRun: boolean }) {
    const params = new URLSearchParams({ dryRun: String(opts.dryRun) });
    if (opts.anneeId) params.set('anneeId', String(opts.anneeId));
    if (opts.campusId) params.set('campusId', String(opts.campusId));
    const body = new FormData();
    body.append('file', file);
    const res = await fetch(`${API_URL}/ministere/etudiants/import?${params}`, {
      method: 'POST',
      headers: getUploadHeaders(),
      body,
    });
    if (!res.ok) throw new Error(await getErrorMessage(res, 'Import impossible'));
    return res.json();
  },
};

