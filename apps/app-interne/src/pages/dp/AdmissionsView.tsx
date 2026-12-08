import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  FolderOpen,
  GraduationCap,
  Loader2,
  Percent,
  UserRound,
  X,
  XCircle,
} from 'lucide-react';
import { API_URL, api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { HANDICAPS, MENTIONS } from '../scolarite/ministereLibelles';

type PendingDecision = {
  statut: 'ADMIS' | 'REFUSE' | 'EN_ETUDE';
  title: string;
  description: string;
  confirmLabel: string;
  className: string;
};

const AdmissionsView: React.FC = () => {
  const { user } = useAuth();
  const ecoleId = user?.ecole_id;
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('TOUS');
  const [counts, setCounts] = useState({ attente: 0, admis: 0, refuses: 0 });
  const [selectedDossier, setSelectedDossier] = useState<any | null>(null);
  const [scholarshipRate, setScholarshipRate] = useState('');
  const [pendingDecision, setPendingDecision] = useState<PendingDecision | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAdmissions();
  }, [ecoleId, user?.campus_id, user?.sub]);

  const fetchAdmissions = async () => {
    try {
      let campusId = user?.campus_id;
      if (!campusId && ecoleId) {
        const ecole = await api.getEcole(ecoleId);
        const director = (ecole.directeurs || []).find((item: any) => item.personne_id === user?.sub);
        campusId = director?.campus_id;
      }

      const response = await api.getAdmissions({
        limit: 100,
        ...(ecoleId ? { ecoleId } : {}),
        ...(campusId ? { campusId } : {}),
      });
      const rows = response.data || [];
      setAdmissions(rows);
      setCounts(response.meta?.counts || {
        attente: rows.filter((c: any) => !['ADMIS', 'REFUSE'].includes(c.statut)).length,
        admis: rows.filter((c: any) => c.statut === 'ADMIS').length,
        refuses: rows.filter((c: any) => c.statut === 'REFUSE').length,
      });
      return rows;
    } catch (err) {
      console.error('Failed to fetch admissions:', err);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const syncSelectedDossier = (rows: any[], id: number) => {
    const updated = rows.find((row) => row.id_dossier === id);
    if (updated) {
      setSelectedDossier(updated);
      setScholarshipRate(updated.taux_bourse?.toString?.() || '');
    } else {
      setSelectedDossier(null);
      setScholarshipRate('');
    }
  };

  const openDossier = (dossier: any) => {
    setSelectedDossier(dossier);
    setScholarshipRate(dossier.taux_bourse?.toString?.() || '');
    setPendingDecision(null);
  };

  const saveScholarship = async (decision: 'ATTRIBUEE' | 'REFUSEE') => {
    if (!selectedDossier) return;
    if (['ATTRIBUEE', 'REFUSEE'].includes(selectedDossier.decision_bourse || '')) {
      alert('Cette decision de bourse est deja definitive et ne peut plus etre modifiee.');
      return;
    }

    const taux = Number(scholarshipRate);
    if (decision === 'ATTRIBUEE' && (!Number.isFinite(taux) || taux < 0 || taux > 100)) {
      alert('Veuillez saisir un pourcentage de bourse entre 0 et 100.');
      return;
    }

    try {
      setSaving(true);
      await api.updateAdmissionScholarship(selectedDossier.id_dossier, {
        decision,
        taux: decision === 'ATTRIBUEE' ? taux : undefined,
      });
      const rows = await fetchAdmissions();
      syncSelectedDossier(rows, selectedDossier.id_dossier);
    } catch (err: any) {
      alert(err.message || "Erreur lors de l'enregistrement de la décision de bourse.");
    } finally {
      setSaving(false);
    }
  };

  const confirmAdmissionDecision = async () => {
    if (!selectedDossier || !pendingDecision) return;
    if (['ADMIS', 'REFUSE'].includes(selectedDossier.statut)) {
      setPendingDecision(null);
      alert('Cette decision est deja definitive et ne peut plus etre modifiee.');
      return;
    }

    try {
      setSaving(true);
      await api.updateAdmissionStatus(selectedDossier.id_dossier, pendingDecision.statut);
      const rows = await fetchAdmissions();
      syncSelectedDossier(rows, selectedDossier.id_dossier);
      setPendingDecision(null);
    } catch (err: any) {
      alert(err.message || "Erreur lors de l'enregistrement de la décision d'admission.");
    } finally {
      setSaving(false);
    }
  };

  const getBadge = (status: string) => {
    switch (status) {
      case 'ADMIS': return 'bg-emerald-100 text-emerald-700';
      case 'REFUSE': return 'bg-red-100 text-red-700';
      case 'LISTE_D_ATTENTE': return 'bg-blue-100 text-blue-700';
      case 'EN_ETUDE': return 'bg-indigo-100 text-indigo-700';
      default: return 'bg-amber-100 text-amber-700';
    }
  };

  const displayed = filter === 'TOUS' ? admissions : admissions.filter((c) => c.statut === filter);
  const isAdmissionDecisionLocked = selectedDossier ? ['ADMIS', 'REFUSE'].includes(selectedDossier.statut) : false;
  const isScholarshipDecisionLocked = selectedDossier ? ['ATTRIBUEE', 'REFUSEE'].includes(selectedDossier.decision_bourse || '') : false;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admissions & Dossiers</h1>
          <p className="text-sm text-gray-500 mt-1">Campagne 2025-26 - {admissions.length} candidatures reçues</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'En attente', value: counts.attente, className: 'border-l-amber-400' },
          { label: 'Admis', value: counts.admis, className: 'border-l-emerald-400' },
          { label: 'Refusés', value: counts.refuses, className: 'border-l-red-400' },
        ].map((card) => (
          <div key={card.label} className={`bg-white rounded-xl border border-gray-100 border-l-4 ${card.className} shadow-sm p-4`}>
            <p className="text-xs text-gray-500">{card.label}</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'TOUS', label: 'Tous' },
          { id: 'SOUMIS', label: 'Soumis' },
          { id: 'EN_ETUDE', label: 'En étude' },
          { id: 'ADMIS', label: 'Admis' },
          { id: 'REFUSE', label: 'Refusé' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === tab.id ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-10 flex flex-col items-center justify-center text-gray-400">
            <Loader2 className="animate-spin mb-2" size={24} />
            <p>Chargement des candidatures...</p>
          </div>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Candidat', 'Email', 'Choix actif', 'Bourse', 'Date', 'Statut', 'Actions'].map((h) => (
                  <th key={h} className={`px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {displayed.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-gray-400 text-sm">Aucune candidature trouvée</td></tr>
              ) : displayed.map((c) => (
                <tr key={c.id_dossier} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3 font-medium text-gray-900">{fullName(c)}</td>
                  <td className="px-5 py-3 text-gray-400 text-xs">{emailOf(c)}</td>
                  <td className="px-5 py-3 text-gray-600">{activeChoiceLabel(c)}</td>
                  <td className="px-5 py-3">
                    {c.demande_bourse ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
                        {c.decision_bourse ? `${c.decision_bourse}${c.taux_bourse ? ` ${c.taux_bourse}%` : ''}` : 'Demandée'}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">Non demandée</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-gray-400 text-xs whitespace-nowrap">
                    {formatDate(c.date_soumission) || 'Non soumis'}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getBadge(c.statut)}`}>
                      {c.statut}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => openDossier(c)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors"
                    >
                      <Eye size={14} /> Voir dossier
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedDossier && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setSelectedDossier(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Dossier de candidature</h2>
                <p className="text-sm text-gray-500">{fullName(selectedDossier)} - {selectedDossier.candidat_id ? `Candidat #${selectedDossier.candidat_id}` : 'Candidat'}</p>
              </div>
              <button onClick={() => setSelectedDossier(null)} className="p-2 text-gray-400 hover:text-gray-700 rounded-lg"><X size={20} /></button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-76px)] space-y-6 bg-gray-50/60">
              <StepCard number="1" title="Compte candidat" icon={<UserRound size={18} />}>
                <div className="grid md:grid-cols-3 gap-3">
                  <Info label="Nom complet" value={fullName(selectedDossier)} />
                  <Info label="Email" value={emailOf(selectedDossier)} />
                  <Info label="Téléphone" value={selectedDossier.personne?.telephone || '-'} />
                </div>
              </StepCard>

              <StepCard number="2" title="Informations personnelles" icon={<UserRound size={18} />}>
                <div className="grid md:grid-cols-4 gap-3">
                  <Info label="Nom" value={selectedDossier.personne?.nom || '-'} />
                  <Info label="Prénom" value={selectedDossier.personne?.prenom || '-'} />
                  <Info label="CNE / Code Massar" value={selectedDossier.cne || '-'} />
                  <Info label="Date naissance" value={formatDate(selectedDossier.personne?.date_naissance) || '-'} />
                  <Info label="Lieu de naissance" value={selectedDossier.personne?.lieu_naissance || '-'} />
                  <Info label="Situation familiale" value={selectedDossier.personne?.situation_familiale || '-'} />
                  <Info label="Père" value={selectedDossier.personne?.pere_vivant === false ? 'Décédé' : selectedDossier.personne?.nom_pere ? `${selectedDossier.personne.nom_pere} (CIN ${selectedDossier.personne?.cin_pere || '-'})` : '-'} />
                  <Info label="Mère" value={selectedDossier.personne?.mere_vivante === false ? 'Décédée' : selectedDossier.personne?.nom_mere ? `${selectedDossier.personne.nom_mere} (CIN ${selectedDossier.personne?.cin_mere || '-'})` : '-'} />
                  <Info label="Nationalité" value={selectedDossier.personne?.nationalite || '-'} />
                  <Info label="Sexe" value={selectedDossier.personne?.sexe || '-'} />
                  <Info label="Téléphone" value={selectedDossier.personne?.telephone || '-'} />
                  <Info label="Document d'identification" value={documentTypeLabel(selectedDossier)} />
                  <Info label="N° document" value={documentNumberOf(selectedDossier)} />
                  <Info label="Nom en arabe" value={[selectedDossier.personne?.nom_ar, selectedDossier.personne?.prenom_ar].filter(Boolean).join(' ') || '-'} />
                  <Info label="Pays d'origine" value={selectedDossier.pays_origine || '-'} />
                  <Info label="Handicap" value={HANDICAPS[selectedDossier.handicap] || selectedDossier.handicap || '-'} />
                  <Info label="Fonctionnaire" value={selectedDossier.est_fonctionnaire ? 'Oui' : 'Non'} />
                  <Info label="Adresse" value={selectedDossier.personne?.adresse || '-'} wide />
                </div>
              </StepCard>

              <StepCard number="3" title="Voeux de formation" icon={<FolderOpen size={18} />}>
                <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 text-xs uppercase text-gray-400">
                        <th className="px-4 py-3 text-left">Priorité</th>
                        <th className="px-4 py-3 text-left">Filière</th>
                        <th className="px-4 py-3 text-left">Code</th>
                        <th className="px-4 py-3 text-left">École</th>
                        <th className="px-4 py-3 text-left">Campus</th>
                        <th className="px-4 py-3 text-left">Statut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(selectedDossier.voeux || []).map((voeu: any) => (
                        <tr key={voeu.id_voeu} className={voeu.id_voeu === selectedDossier.active_voeu?.id_voeu ? 'bg-indigo-50/60' : ''}>
                          <td className="px-4 py-3 font-semibold text-indigo-700">Choix {voeu.ordre}</td>
                          <td className="px-4 py-3 text-gray-900">{voeu.filiere?.nom || '-'}</td>
                          <td className="px-4 py-3 text-gray-500">{voeu.filiere?.code || '-'}</td>
                          <td className="px-4 py-3 text-gray-500">{voeu.filiere?.departement?.ecole?.nom || selectedDossier.ecole?.nom || '-'}</td>
                          <td className="px-4 py-3 text-gray-500">{voeu.campus?.nom || selectedDossier.campus?.nom || '-'}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getVoeuBadge(voeu.statut)}`}>
                              {voeu.id_voeu === selectedDossier.active_voeu?.id_voeu ? 'EN ATTENTE DE VOTRE DÉCISION' : voeu.statut}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </StepCard>

              <StepCard number="4" title="Profil académique saisi" icon={<GraduationCap size={18} />}>
                <div className="grid md:grid-cols-4 gap-3">
                  <Info label="Diplôme" value={(selectedDossier.diploma_type || '-').replace('bac', 'Bac ')} />
                  <Info label="Diplôme d'accès" value={selectedDossier.diplome_acces || '-'} />
                  <Info label="Série du bac" value={selectedDossier.bac_type || selectedDossier.bac_serie || '-'} />
                  <Info label="Année du bac" value={selectedDossier.bac_annee || '-'} />
                  <Info label="Mention" value={MENTIONS[selectedDossier.mention_diplome_acces] || selectedDossier.mention_diplome_acces || '-'} />
                  <Info label="Lieu d'obtention" value={selectedDossier.lieu_obtention_diplome || '-'} />
                  {selectedDossier.diploma_type !== 'bac' && (
                    <>
                      <Info label="Année du diplôme" value={selectedDossier.annee_diplome_acces || '-'} />
                      <Info label="Établissement" value={selectedDossier.etablissement_diplome_acces || '-'} />
                      <Info label="Mention du bac" value={MENTIONS[selectedDossier.bac_mention] || selectedDossier.bac_mention || '-'} />
                      <Info label="Province du bac" value={selectedDossier.bac_province || '-'} />
                    </>
                  )}
                  <Info label="Note régionale" value={score(selectedDossier.note_regionale)} />
                  <Info label="Note nationale" value={score(selectedDossier.note_nationale)} />
                  <Info label="Moyenne Bac" value={score(selectedDossier.note_bac_total)} />
                  <Info label="S1" value={score(selectedDossier.notes_s1)} />
                  <Info label="S2" value={score(selectedDossier.notes_s2)} />
                  <Info label="S3" value={score(selectedDossier.notes_s3)} />
                  <Info label="S4" value={score(selectedDossier.notes_s4)} />
                  <Info label="S5" value={score(selectedDossier.notes_s5)} />
                  <Info label="S6" value={score(selectedDossier.notes_s6)} />
                </div>
              </StepCard>

              <StepCard number="5" title="Traitement de la bourse" icon={<Award size={18} />}>
                <div className="grid lg:grid-cols-[1fr_320px] gap-4">
                  <div className="grid md:grid-cols-3 gap-3">
                    <Info label="Demande" value={selectedDossier.demande_bourse ? 'Oui' : 'Non'} />
                    <DocumentLink label="Document RSU" url={selectedDossier.fich_rsu} />
                    <Info label="Décision actuelle" value={selectedDossier.decision_bourse ? `${selectedDossier.decision_bourse}${selectedDossier.taux_bourse ? ` (${selectedDossier.taux_bourse}%)` : ''}` : 'Non traitée'} />
                  </div>

                  {selectedDossier.demande_bourse ? (
                    <div className="rounded-xl border border-purple-100 bg-purple-50 p-4">
                      <label className="text-xs font-semibold text-purple-800 flex items-center gap-2">
                        <Percent size={14} /> Pourcentage attribué
                      </label>
                      <div className="mt-2 flex gap-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={scholarshipRate}
                          disabled={isScholarshipDecisionLocked}
                          onChange={(e) => setScholarshipRate(e.target.value)}
                          className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-purple-200 disabled:bg-slate-100 disabled:text-slate-500"
                          placeholder="Ex: 35"
                        />
                        <span className="flex items-center text-sm font-semibold text-purple-700">%</span>
                      </div>
                      {isScholarshipDecisionLocked && (
                        <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
                          Decision de bourse finale enregistree. Modification verrouillee.
                        </div>
                      )}
                      <div className="mt-3 flex gap-2">
                        <button disabled={saving || isScholarshipDecisionLocked} onClick={() => saveScholarship('ATTRIBUEE')} className="flex-1 px-3 py-2 rounded-lg bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 disabled:opacity-60">
                          Enregistrer
                        </button>
                        <button disabled={saving || isScholarshipDecisionLocked} onClick={() => saveScholarship('REFUSEE')} className="px-3 py-2 rounded-lg bg-white border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-60">
                          Refuser
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-gray-100 bg-white p-4 text-sm text-gray-500">Aucune bourse demandée par ce candidat.</div>
                  )}
                </div>
              </StepCard>

              <StepCard number="6" title="Fichiers soumis par l'étudiant" icon={<FileText size={18} />}>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <DocumentLink label="Document d'identité" url={selectedDossier.cin_url} />
                  <DocumentLink label="Photo de profil" url={selectedDossier.personne?.photo_url} type="image" />
                  <DocumentLink label="Diplôme Bac" url={selectedDossier.diplome_bac_url || selectedDossier.bac_url} />
                  <DocumentLink label="Relevé Bac" url={selectedDossier.releve_notes_bac_url || selectedDossier.releve_notes_url} />
                  <DocumentLink label="Diplôme Bac+2" url={selectedDossier.diplome_bac2_url} />
                  <DocumentLink label="Relevé Bac+2" url={selectedDossier.releve_notes_bac2_url} />
                  <DocumentLink label={`Diplôme ${niveauSuperieur(selectedDossier.diploma_type)}`} url={selectedDossier.diplome_bac3_url} />
                  <DocumentLink label={`Relevé ${niveauSuperieur(selectedDossier.diploma_type)}`} url={selectedDossier.releve_notes_bac3_url} />
                  <DocumentLink label="Document RSU" url={selectedDossier.fich_rsu} />
                  <DocumentLink label="Justificatif bourse" url={selectedDossier.justificatif_bourse_url} />
                </div>
              </StepCard>

              <StepCard number="7" title="Décision pédagogique" icon={<CheckCircle2 size={18} />}>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={selectedDossier.statut} className={getBadge(selectedDossier.statut)} />
                  {isAdmissionDecisionLocked && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-600">
                      Decision finale enregistree. Modification verrouillee.
                    </div>
                  )}
                  <button
                    disabled={saving || isAdmissionDecisionLocked}
                    onClick={() => setPendingDecision({
                      statut: 'EN_ETUDE',
                      title: 'Remettre le dossier en étude ?',
                      description: 'Le dossier restera dans la liste des candidatures à traiter.',
                      confirmLabel: 'Confirmer en étude',
                      className: 'bg-amber-600 hover:bg-amber-700',
                    })}
                    className="px-4 py-2 rounded-lg bg-amber-50 text-amber-700 text-sm font-semibold hover:bg-amber-100 disabled:opacity-60"
                  >
                    Mettre en étude
                  </button>
                  <button
                    disabled={saving || isAdmissionDecisionLocked}
                    onClick={() => setPendingDecision({
                      statut: 'ADMIS',
                      title: 'Confirmer l’admission ?',
                      description: 'Après confirmation, le candidat sera marqué comme admis et ajouté automatiquement à la gestion des étudiants.',
                      confirmLabel: 'Confirmer admission',
                      className: 'bg-emerald-600 hover:bg-emerald-700',
                    })}
                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
                  >
                    Admettre
                  </button>
                  <button
                    disabled={saving || isAdmissionDecisionLocked}
                    onClick={() => setPendingDecision({
                      statut: 'REFUSE',
                      title: 'Confirmer le refus ?',
                      description: 'Cette décision changera le statut du dossier en refusé.',
                      confirmLabel: 'Confirmer refus',
                      className: 'bg-red-600 hover:bg-red-700',
                    })}
                    className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
                  >
                    Refuser
                  </button>
                </div>

                {pendingDecision && !isAdmissionDecisionLocked && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <div className="flex gap-3">
                      <AlertTriangle className="text-amber-600 mt-0.5" size={20} />
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">{pendingDecision.title}</h4>
                        <p className="text-sm text-gray-600 mt-1">{pendingDecision.description}</p>
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button disabled={saving} onClick={confirmAdmissionDecision} className={`px-4 py-2 rounded-lg text-white text-sm font-semibold disabled:opacity-60 ${pendingDecision.className}`}>
                            {saving ? 'Enregistrement...' : pendingDecision.confirmLabel}
                          </button>
                          <button disabled={saving} onClick={() => setPendingDecision(null)} className="px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 disabled:opacity-60">
                            Annuler
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </StepCard>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const fullName = (dossier: any) => `${dossier.personne?.prenom || ''} ${dossier.personne?.nom || ''}`.trim() || '-';
const emailOf = (dossier: any) => dossier.personne?.email_personnel || dossier.personne?.email_academique || '-';
const formatDate = (value?: string) => value ? new Date(value).toLocaleDateString('fr-FR') : '';
const score = (value: any) => value === null || value === undefined || value === '' ? '-' : `${value}/20`;
const apiOrigin = API_URL.replace(/\/api\/?$/, '');

const resolveDocumentUrl = (url?: string) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) {
    return url.replace(/^http:\/\/localhost:8080/i, apiOrigin).replace(/^http:\/\/localhost:3005/i, apiOrigin);
  }
  return `${apiOrigin}${url.startsWith('/') ? url : `/${url}`}`;
};

/** Bac+3, Bac+4 et Bac+5 partagent les champs « bac3 » (dernier diplôme supérieur). */
const niveauSuperieur = (diplomaType?: string) =>
  diplomaType === 'bac+4' || diplomaType === 'bac+5' ? diplomaType.replace('bac', 'Bac') : 'Bac+3';

const documentTypeLabel = (dossier: any) => {
  if (dossier.document_type === 'TITRE_SEJOUR' || dossier.personne?.titre_sejour) return 'Titre de séjour + passeport';
  if (dossier.document_type === 'PASSPORT') return 'Passeport';
  if (dossier.document_type === 'CNI') return 'CNIE';
  return dossier.personne?.passeport ? 'Passeport' : 'CNIE';
};

const documentNumberOf = (dossier: any) => {
  const p = dossier.personne || {};
  if (p.titre_sejour) return `${p.titre_sejour} (passeport ${p.passeport || '-'})`;
  return p.passeport || p.cin || '-';
};

const activeChoiceLabel = (dossier: any) => {
  const active = dossier.active_voeu || dossier.voeux?.find((voeu: any) => voeu.statut === 'EN_ATTENTE');
  return active?.filiere?.nom || dossier.filiere?.nom || '-';
};

const getVoeuBadge = (status: string) => {
  switch (status) {
    case 'ADMIS': return 'bg-emerald-100 text-emerald-700';
    case 'REFUSE': return 'bg-red-100 text-red-700';
    default: return 'bg-amber-100 text-amber-700';
  }
};

const StepCard = ({ number, title, icon, children }: { number: string; title: string; icon: React.ReactNode; children: React.ReactNode }) => (
  <section className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
    <div className="mb-4 flex items-center gap-3">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">{number}</span>
      <span className="text-indigo-600">{icon}</span>
      <h3 className="font-semibold text-gray-900">{title}</h3>
    </div>
    {children}
  </section>
);

const Info = ({ label, value, wide }: { label: string; value: React.ReactNode; wide?: boolean }) => (
  <div className={`rounded-xl bg-gray-50 border border-gray-100 p-3 ${wide ? 'md:col-span-2' : ''}`}>
    <p className="text-xs font-semibold text-gray-400 uppercase">{label}</p>
    <p className="text-sm font-semibold text-gray-900 mt-1 break-words">{value}</p>
  </div>
);

const StatusPill = ({ status, className }: { status: string; className: string }) => (
  <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${className}`}>
    {status === 'ADMIS' && <CheckCircle2 size={13} />}
    {status === 'REFUSE' && <XCircle size={13} />}
    {!['ADMIS', 'REFUSE'].includes(status) && <Clock size={13} />}
    {status}
  </span>
);

const DocumentLink = ({ label, url, type = 'file' }: { label: string; url?: string; type?: 'file' | 'image' }) => {
  const href = resolveDocumentUrl(url);

  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
      {type === 'image' ? (
        <span className="h-10 w-10 overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
          <img src={href} alt="" className="h-full w-full object-cover" />
        </span>
      ) : (
        <FileText size={16} />
      )}
      <span>{label}</span>
    </a>
  ) : (
    <div className="flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 p-3 text-sm text-gray-400">
      <FileText size={16} /> {label} absent
    </div>
  );
};

export default AdmissionsView;
