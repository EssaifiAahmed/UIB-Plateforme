import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  CheckCircle,
  Clock,
  FileCheck,
  Loader2,
  ClipboardCheck,
  Wand2,
  Printer,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import styles from './Documents.module.css';

const statusLabels: Record<string, string> = {
  EN_ATTENTE: 'En attente',
  ACCEPTEE: 'Approuvee',
  DELIVREE: 'Delivree papier',
  REFUSEE: 'Refusee',
};

const documentTypeLabels: Record<string, string> = {
  ATTESTATION_INSCRIPTION: "Attestation d'inscription",
  CERTIFICAT_SCOLARITE: 'Certificat de scolarite',
  RELEVE_NOTES: 'Releve de notes',
  ATTESTATION_REUSSITE: 'Attestation de reussite',
  DIPLOME: 'Diplome',
};

const DocumentsPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<any[]>([]);
  const [filter, setFilter] = useState('Tous');
  const [searchTerm, setSearchTerm] = useState('');
  const [generatingId, setGeneratingId] = useState<number | null>(null);
  const [generatedDocument, setGeneratedDocument] = useState<any | null>(null);

  const agentSchoolId = user?.ecole?.id || user?.ecole?.id_ecole || user?.ecole_id;
  const agentCampusId = user?.ecole?.campus?.id_campus || user?.campus_id;
  const agentSchoolName = user?.ecole?.nom || 'Ma Scolarite';

  useEffect(() => {
    if (agentSchoolId && agentCampusId) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [agentSchoolId, agentCampusId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await api.getDocumentRequests({ ecoleId: agentSchoolId, campusId: agentCampusId });
      const list = Array.isArray(data) ? data : (data.data || []);
      setRequests(list);
    } catch (error) {
      console.error('Failed to fetch document requests:', error);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: number, newStatus: string) => {
    try {
      await api.updateDocumentRequest(id, {
        statut: newStatus,
        traitee_par: user?.agent_id || undefined,
      });
      await fetchData();
      alert('Statut mis a jour avec succes.');
    } catch (error) {
      console.error('Failed to update document status:', error);
      alert('Erreur lors de la mise a jour du statut.');
    }
  };

  const buildLocalPreview = async (request: any) => {
    let studentDetail = await api.getEtudiant(request.etudiant_id).catch(() => null);
    if (!studentDetail?.inscriptions?.[0]?.filiere && !studentDetail?.admission_filiere && agentSchoolId) {
      const scopedPayload = await api.getEtudiants({
        limit: 500,
        ecoleId: Number(agentSchoolId),
        ...(agentCampusId ? { campusId: Number(agentCampusId) } : {}),
      }).catch(() => null);
      const scopedStudents = Array.isArray(scopedPayload) ? scopedPayload : (scopedPayload?.data || []);
      const scopedStudent = scopedStudents.find((item: any) => Number(item.id_etudiant) === Number(request.etudiant_id));
      if (scopedStudent) {
        studentDetail = { ...studentDetail, ...scopedStudent };
      }
    }
    const student = studentDetail || request.etudiant || {};
    const personne = student.personne || request.etudiant?.personne || {};
    const inscription = student.inscriptions?.[0] || {};
    const dossiers = personne.candidat?.dossiers || [];
    const voeuEntries = dossiers.flatMap((dossier: any) =>
      (dossier.voeux || []).map((voeu: any) => ({ voeu, dossier })),
    );
    const admittedEntry =
      voeuEntries.find(({ voeu, dossier }: any) => voeu.statut === 'ADMIS' || dossier.statut === 'ADMIS') ||
      voeuEntries.find(({ voeu }: any) => Boolean(voeu.filiere)) ||
      (dossiers[0] ? { voeu: null, dossier: dossiers[0] } : null);
    const admissionFiliere = student.admission_filiere || admittedEntry?.voeu?.filiere || {};
    const admissionDossier = student.admission_dossier || admittedEntry?.dossier || {};
    const filiere = inscription.filiere || admissionFiliere || {};
    const campus = student.campus || admissionDossier.campus || {};
    const ecole = filiere.departement?.ecole || admissionDossier.ecole || user?.ecole || {};
    const section = inscription.groupe?.section;
    const now = new Date();
    const fullName = [personne.prenom, personne.nom].filter(Boolean).join(' ').trim() || '-';

    return {
      demande: request,
      document: {
        numero_document: `DOC-${request.type_document}-${now.getFullYear()}-${String(request.id_demande).padStart(5, '0')}`,
        date_generation: now.toISOString(),
      },
      preview: {
        title: documentTypeLabels[request.type_document] || request.type_document,
        type: request.type_document,
        numero_document: `DOC-${request.type_document}-${now.getFullYear()}-${String(request.id_demande).padStart(5, '0')}`,
        date_generation: now.toISOString(),
        generatedLocally: true,
        etudiant: {
          id_etudiant: request.etudiant_id,
          nom_complet: fullName,
          nom: personne.nom || '-',
          prenom: personne.prenom || '-',
          code_apogee: student.code_apogee || request.etudiant?.code_apogee || '-',
          code_massar: student.code_massar || '-',
          cin: personne.cin || personne.passeport || '-',
          date_naissance: personne.date_naissance,
          email: personne.email_academique || personne.email_personnel || '-',
        },
        scolarite: {
          ecole: ecole.nom || agentSchoolName || '-',
          campus: campus.nom || campus.ville || '-',
          filiere: filiere.nom || '-',
          niveau: inscription.niveau?.nom || '-',
          section: section ? `Section ${section.numero}` : '-',
          annee_universitaire: inscription.annee?.libelle || '-',
          statut_inscription: inscription.status || '-',
        },
      },
    };
  };

  const handleGenerate = async (request: any) => {
    try {
      setGeneratingId(request.id_demande);
      let payload: any;
      try {
        payload = await api.generateDocumentFromRequest(request.id_demande);
      } catch (apiError) {
        console.warn('Backend generation unavailable, using local printable preview:', apiError);
        payload = await buildLocalPreview(request);
        await api.updateDocumentRequest(request.id_demande, {
          statut: 'ACCEPTEE',
          traitee_par: user?.agent_id || undefined,
        }).catch(() => null);
      }
      setGeneratedDocument(payload);
      await fetchData();
    } catch (error) {
      console.error('Failed to generate document:', error);
      alert('Erreur lors de la generation du document.');
    } finally {
      setGeneratingId(null);
    }
  };

  const renderDocumentBody = (preview: any) => {
    const student = preview?.etudiant || {};
    const scolarite = preview?.scolarite || {};

    if (preview?.type === 'RELEVE_NOTES') {
      return `
        <p>Le service de scolarite certifie que l'etudiant(e) <strong>${student.nom_complet}</strong>
        est rattache(e) a la filiere
        <strong>${scolarite.filiere}</strong>, niveau <strong>${scolarite.niveau}</strong>, au titre de
        l'annee universitaire <strong>${scolarite.annee_universitaire}</strong>.</p>
        <p>Le releve de notes officiel sera edite et remis en format papier par le service de scolarite.</p>
      `;
    }

    if (preview?.type === 'ATTESTATION_REUSSITE') {
      return `
        <p>Le service de scolarite atteste que l'etudiant(e) <strong>${student.nom_complet}</strong>,
        ne(e) le <strong>${student.date_naissance ? new Date(student.date_naissance).toLocaleDateString('fr-FR') : '-'}</strong>,
        a satisfait aux conditions de reussite
        du niveau <strong>${scolarite.niveau}</strong> dans la filiere <strong>${scolarite.filiere}</strong>.</p>
      `;
    }

    return `
      <p>Le service de scolarite atteste que l'etudiant(e) <strong>${student.nom_complet}</strong>,
      est regulierement inscrit(e) a
      <strong>${scolarite.ecole}</strong>, campus <strong>${scolarite.campus}</strong>, dans la filiere
      <strong>${scolarite.filiere}</strong>, niveau <strong>${scolarite.niveau}</strong>, section
      <strong>${scolarite.section}</strong>, au titre de l'annee universitaire
      <strong>${scolarite.annee_universitaire}</strong>.</p>
      <p>Cette attestation est delivree a l'interesse(e) pour servir et valoir ce que de droit.</p>
    `;
  };

  const buildPrintableHtml = (payload: any) => {
    const preview = payload?.preview || {};
    const student = preview.etudiant || {};
    const scolarite = preview.scolarite || {};
    const generationDate = preview.date_generation ? new Date(preview.date_generation).toLocaleDateString('fr-FR') : new Date().toLocaleDateString('fr-FR');

    return `<!doctype html>
      <html>
        <head>
          <title>${preview.title || 'Document officiel'}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; background: #f8fafc; }
            .page { width: 794px; min-height: 1123px; margin: 24px auto; background: #fff; padding: 56px; box-sizing: border-box; border: 1px solid #e2e8f0; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0066b3; padding-bottom: 18px; }
            .brand { font-size: 22px; font-weight: 800; color: #00416f; }
            .meta { text-align: right; font-size: 12px; color: #475569; line-height: 1.6; }
            h1 { text-align: center; text-transform: uppercase; margin: 70px 0 42px; font-size: 24px; letter-spacing: 0; }
            p { font-size: 16px; line-height: 1.9; }
            .info { margin: 34px 0; border: 1px solid #cbd5e1; border-radius: 8px; padding: 18px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 13px; }
            .info strong { display: block; color: #64748b; font-size: 11px; text-transform: uppercase; margin-bottom: 4px; }
            .signature { margin-top: 90px; display: flex; justify-content: flex-end; }
            .signature div { width: 230px; text-align: center; border-top: 1px solid #0f172a; padding-top: 10px; font-weight: 700; }
            .footer { margin-top: 90px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 11px; color: #64748b; text-align: center; }
            @media print { body { background: #fff; } .page { margin: 0; border: 0; width: auto; min-height: auto; } }
          </style>
        </head>
        <body>
          <main class="page">
            <div class="header">
              <div class="brand">Universite Internationale Bleue</div>
              <div class="meta">
                N: ${preview.numero_document || '-'}<br />
                Date: ${generationDate}
              </div>
            </div>
            <h1>${preview.title || 'Document officiel'}</h1>
            <section class="info">
              <div><strong>Etudiant</strong>${student.nom_complet || '-'}</div>
              <div><strong>Ecole</strong>${scolarite.ecole || '-'}</div>
              <div><strong>Campus</strong>${scolarite.campus || '-'}</div>
              <div><strong>Filiere</strong>${scolarite.filiere || '-'}</div>
              <div><strong>Niveau / Section</strong>${scolarite.niveau || '-'} / ${scolarite.section || '-'}</div>
            </section>
            ${renderDocumentBody(preview)}
            <div class="signature"><div>Service Scolarite</div></div>
            <div class="footer">Document genere depuis le systeme interne UIB. Remise en format papier.</div>
          </main>
        </body>
      </html>`;
  };

  const handlePrintGeneratedDocument = () => {
    if (!generatedDocument) return;
    const printWindow = window.open('', '_blank', 'width=900,height=1100');
    if (!printWindow) return;
    printWindow.document.write(buildPrintableHtml(generatedDocument));
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 300);
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement des demandes de documents...</p>
      </div>
    );
  }

  if (!agentSchoolId || !agentCampusId) {
    return (
      <div className={styles.loadingContainer}>
        <FileCheck size={32} color="#f59e0b" />
        <p>Compte scolarite non associe a une ecole et un campus.</p>
        <p style={{ fontSize: '0.875rem' }}>Corrigez l'affectation depuis Super Admin puis reconnectez-vous.</p>
      </div>
    );
  }

  const filteredRequests = requests.filter((req) => {
    const matchesFilter = filter === 'Tous' || req.statut === filter;
    const studentName = req.etudiant?.personne
      ? `${req.etudiant.personne.prenom} ${req.etudiant.personne.nom}`
      : (req.etudiant?.nom || '');
    const matchesSearch =
      studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(req.etudiant_id || '').includes(searchTerm);

    return matchesFilter && matchesSearch;
  });

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerInfo}>
          <h1 className={styles.title}>Demandes de Documents</h1>
          <p className={styles.subtitle}>
            Gere les demandes papier et les statuts de retrait pour <strong>{agentSchoolName}</strong>
          </p>
        </div>
      </header>

      <div className={styles.statsRow}>
        <div className={styles.statBox}>
          <Clock className={styles.pendingIcon} />
          <div>
            <p className={styles.statLabel}>En attente</p>
            <p className={styles.statValue}>{requests.filter((r) => r.statut === 'EN_ATTENTE').length}</p>
          </div>
        </div>
        <div className={styles.statBox}>
          <CheckCircle className={styles.approvedIcon} />
          <div>
            <p className={styles.statLabel}>Approuvees</p>
            <p className={styles.statValue}>{requests.filter((r) => r.statut === 'ACCEPTEE').length}</p>
          </div>
        </div>
        <div className={styles.statBox}>
          <ClipboardCheck className={styles.deliveredIcon} />
          <div>
            <p className={styles.statLabel}>Delivrees papier</p>
            <p className={styles.statValue}>{requests.filter((r) => r.statut === 'DELIVREE').length}</p>
          </div>
        </div>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.searchWrapper}>
          <Search size={18} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Rechercher par etudiant..."
            className={styles.searchInput}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className={styles.filters}>
          <button className={`${styles.filterTab} ${filter === 'Tous' ? styles.active : ''}`} onClick={() => setFilter('Tous')}>Tous</button>
          <button className={`${styles.filterTab} ${filter === 'EN_ATTENTE' ? styles.active : ''}`} onClick={() => setFilter('EN_ATTENTE')}>En attente</button>
          <button className={`${styles.filterTab} ${filter === 'ACCEPTEE' ? styles.active : ''}`} onClick={() => setFilter('ACCEPTEE')}>Approuvees</button>
          <button className={`${styles.filterTab} ${filter === 'DELIVREE' ? styles.active : ''}`} onClick={() => setFilter('DELIVREE')}>Delivrees</button>
        </div>
      </div>

      <div className={styles.tableCard}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Etudiant</th>
              <th>Type de Document</th>
              <th>Date Demande</th>
              <th>Statut & Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.length > 0 ? (
              filteredRequests.map((req) => {
                const studentName = req.etudiant?.personne
                  ? `${req.etudiant.personne.prenom} ${req.etudiant.personne.nom}`
                  : (req.etudiant?.nom || 'Etudiant non specifie');

                return (
                  <tr key={req.id_demande}>
                    <td className={styles.reqId}>#{req.id_demande}</td>
                    <td>
                      <p className={styles.studentName}>{studentName}</p>
                    </td>
                    <td>
                      <div className={styles.docType}>
                        <FileText size={16} />
                        {req.type_document.replace(/_/g, ' ')}
                      </div>
                    </td>
                    <td className={styles.date}>
                      {req.date_demande ? new Date(req.date_demande).toLocaleDateString('fr-FR') : 'N/A'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', alignItems: 'center' }}>
                        <select
                          className={`${styles.statusSelect} ${styles[req.statut.toLowerCase().replace(/_/g, '')] || ''}`}
                          value={req.statut}
                          onChange={(e) => handleStatusChange(req.id_demande, e.target.value)}
                        >
                          <option value="EN_ATTENTE">En attente</option>
                          <option value="ACCEPTEE">Approuvee</option>
                          <option value="DELIVREE">Delivree papier</option>
                          <option value="REFUSEE">Refusee</option>
                        </select>
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          {statusLabels[req.statut] || req.statut}
                        </span>
                        {req.statut !== 'REFUSEE' && (
                          <button
                            type="button"
                            onClick={() => handleGenerate(req)}
                            disabled={generatingId === req.id_demande}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              border: '1px solid #cbd5e1',
                              borderRadius: '0.5rem',
                              padding: '0.45rem 0.7rem',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              color: '#0066b3',
                              background: '#fff',
                              cursor: generatingId === req.id_demande ? 'not-allowed' : 'pointer',
                            }}
                          >
                            {generatingId === req.id_demande ? <Loader2 size={14} className={styles.spinner} /> : <Wand2 size={14} />}
                            Generer
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className={styles.emptyTable}>Aucune demande trouvee.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {generatedDocument && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <div style={{ width: 'min(860px, 100%)', maxHeight: '92vh', overflow: 'auto', borderRadius: '0.75rem', background: '#fff', boxShadow: '0 24px 60px rgba(15, 23, 42, 0.24)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', borderBottom: '1px solid #e2e8f0', padding: '1rem 1.25rem' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>{generatedDocument.preview?.title || 'Document officiel genere'}</h2>
                <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.85rem' }}>N: {generatedDocument.preview?.numero_document}</p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={handlePrintGeneratedDocument}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', border: 0, borderRadius: '0.5rem', background: '#0066b3', color: '#fff', padding: '0.65rem 0.9rem', fontWeight: 800 }}
                >
                  <Printer size={16} />
                  Imprimer
                </button>
                <button
                  type="button"
                  onClick={() => setGeneratedDocument(null)}
                  style={{ border: '1px solid #cbd5e1', borderRadius: '0.5rem', background: '#fff', color: '#0f172a', padding: '0.65rem' }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div style={{ padding: '1.5rem', background: '#f8fafc' }}>
              <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '0.75rem', padding: '2rem', color: '#0f172a' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0066b3', paddingBottom: '1rem' }}>
                  <strong style={{ color: '#00416f', fontSize: '1.1rem' }}>Universite Internationale Bleue</strong>
                  <span style={{ color: '#64748b', fontSize: '0.85rem' }}>
                    {generatedDocument.preview?.date_generation ? new Date(generatedDocument.preview.date_generation).toLocaleDateString('fr-FR') : '-'}
                  </span>
                </div>
                <h3 style={{ textAlign: 'center', textTransform: 'uppercase', margin: '2.5rem 0', fontSize: '1.4rem' }}>
                  {generatedDocument.preview?.title}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.75rem', border: '1px solid #cbd5e1', borderRadius: '0.5rem', padding: '1rem', marginBottom: '1.5rem' }}>
                  <InfoPreview label="Etudiant" value={generatedDocument.preview?.etudiant?.nom_complet} />
                  <InfoPreview label="Ecole" value={generatedDocument.preview?.scolarite?.ecole} />
                  <InfoPreview label="Campus" value={generatedDocument.preview?.scolarite?.campus} />
                  <InfoPreview label="Filiere" value={generatedDocument.preview?.scolarite?.filiere} />
                  <InfoPreview label="Niveau / Section" value={`${generatedDocument.preview?.scolarite?.niveau || '-'} / ${generatedDocument.preview?.scolarite?.section || '-'}`} />
                </div>
                <p style={{ lineHeight: 1.9, fontSize: '1rem' }}>
                  {generatedDocument.preview?.generatedLocally
                    ? "Le document est prepare localement avec les informations academiques disponibles. Apres deploiement de l'API, la generation sera aussi enregistree dans les documents officiels."
                    : "Le document officiel a ete genere avec les informations academiques de l'etudiant et enregistre dans le dossier. Utilisez le bouton Imprimer pour produire la version papier a remettre."}
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4rem' }}>
                  <div style={{ width: 220, textAlign: 'center', borderTop: '1px solid #0f172a', paddingTop: '0.75rem', fontWeight: 800 }}>
                    Service Scolarite
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const InfoPreview = ({ label, value }: { label: string; value?: string }) => (
  <div>
    <span style={{ display: 'block', color: '#64748b', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase' }}>{label}</span>
    <strong style={{ color: '#0f172a', fontSize: '0.92rem' }}>{value || '-'}</strong>
  </div>
);

export default DocumentsPage;
