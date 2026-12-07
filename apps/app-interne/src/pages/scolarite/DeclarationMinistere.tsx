import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, Download, FileSpreadsheet, GraduationCap, Landmark, Link2, Loader2,
  Pencil, RefreshCw, Search, Upload, Users, X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { HANDICAPS, MENTIONS } from './ministereLibelles';

// ── Types renvoyés par /api/ministere ──────────────────────────
type Anomalie = { champ: string; message: string };
type LigneControle = {
  etudiantId: number; nomComplet: string; filiere: string; niveau: string;
  ligne: Record<string, string>; anomalies: Anomalie[];
};
type Controle = { annee: { id: number; libelle: string }; total: number; conformes: number; nonConformes: number; lignes: LigneControle[] };
type FiliereAccreditee = { etablissement: string; diplome: string; code: string; filiere: string; dureeAnnees: number; anneeAccreditation: number };
type Referentiels = {
  pays: string[]; provinces: string[]; diplomes: string[];
  seriesBac: { code: string; libelle: string; libelleAr: string; type: string }[];
  filieresAccreditees: FiliereAccreditee[];
};
type FiliereLocale = {
  id_filiere: number; nom: string; code: string; type: string; ecole: string;
  code_ministere: string | null; filiere_accreditee: FiliereAccreditee | null;
  accreditations: { code: string; campus: string | null; annee: number; filiere: string | null }[];
  suggestions: (FiliereAccreditee & { score: number })[];
};
type ResultatImport = {
  dryRun: boolean; total: number; valides: number; crees: number; misAJour: number; erreurs: number;
  resultats: { numero: number; nomComplet: string; statut: 'valide' | 'cree' | 'mis_a_jour' | 'erreur'; anomalies: Anomalie[] }[];
};
type Annee = { id_annee: number; libelle: string; est_active: boolean };

const ONGLETS = [
  { id: 'etudiants', label: 'Étudiants inscrits', icon: Users },
  { id: 'diplomes', label: 'Diplômés', icon: GraduationCap },
  { id: 'filieres', label: 'Codes filières', icon: Link2 },
  { id: 'import', label: 'Import Excel', icon: Upload },
] as const;
type Onglet = (typeof ONGLETS)[number]['id'];

const CHAMPS: Record<string, string> = {
  massar: 'Massar/CNE', cnie: 'CNIE', passeport: 'Passeport', nom: 'Nom', prenom: 'Prénom', sexe: 'Sexe',
  dateNaissance: 'Naissance', pays: 'Pays', codeFiliere: 'Code filière', niveau: 'Niveau', situation: 'Situation',
  diplomeAcces: "Diplôme d'accès", serieBac: 'Série bac', anneeBac: 'Année bac', specialite: 'Spécialité',
  mention: 'Mention', lieuObtention: "Lieu d'obtention", premiereAnnee: '1re inscription', handicap: 'Handicap',
  resident: 'Résident', fonctionnaire: 'Fonctionnaire', bourse: 'Bourse', mobilite: 'Mobilité',
  nomAr: 'Nom arabe', prenomAr: 'Prénom arabe', anneeDiplomation: 'Diplomation', ligne: 'Ligne',
};
/** Champs envoyés au PATCH (le reste du dossier est en lecture seule). */
const CHAMPS_EDITABLES = [
  'nom_ar', 'prenom_ar', 'cin', 'passeport', 'code_massar', 'sexe', 'date_naissance', 'pays_origine', 'diplome_acces',
  'specialite_diplome_acces', 'mention_diplome_acces', 'lieu_obtention_diplome', 'premiere_annee_inscription', 'bac_serie',
  'bac_annee', 'handicap', 'est_resident', 'est_fonctionnaire', 'est_en_mobilite', 'annexe_affectation', 'documents_fournis',
];
const SITUATIONS: Record<string, string> = { N: 'Nouveau', R: 'Redoublant', P: 'Promu' };

const btn = 'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold shadow-sm disabled:cursor-not-allowed disabled:opacity-50';
const btnPrimaire = `${btn} bg-[#0066b3] text-white hover:bg-[#00558f]`;
const btnSecondaire = `${btn} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const champ = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0066b3] focus:outline-none focus:ring-2 focus:ring-[#0066b3]/20';

const DeclarationMinistere: React.FC = () => {
  const { user } = useAuth();
  const [onglet, setOnglet] = useState<Onglet>('etudiants');
  const [annees, setAnnees] = useState<Annee[]>([]);
  const [anneeId, setAnneeId] = useState<number>();
  const [refs, setRefs] = useState<Referentiels | null>(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    Promise.all([api.getAnneesUniversitaires(), api.getMinistereReferentiels()])
      .then(([a, r]) => {
        const liste: Annee[] = Array.isArray(a) ? a : a.data || [];
        setAnnees(liste);
        setAnneeId((liste.find((x) => x.est_active) || liste[0])?.id_annee);
        setRefs(r);
      })
      .catch((e: Error) => setErreur(e.message));
  }, []);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-950">
            <Landmark className="h-6 w-6 text-[#0066b3]" /> Déclaration Ministère
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Listes officielles des étudiants et des diplômés au format du Ministère
            {user?.ecole?.nom ? <> — <strong>{user.ecole.nom}</strong></> : null}.
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          Année universitaire
          <select className={`${champ} w-auto`} value={anneeId ?? ''} onChange={(e) => setAnneeId(Number(e.target.value))}>
            {annees.map((a) => (
              <option key={a.id_annee} value={a.id_annee}>{a.libelle}{a.est_active ? ' (active)' : ''}</option>
            ))}
          </select>
        </label>
      </header>

      {erreur && <Alerte message={erreur} onClose={() => setErreur('')} />}

      <nav className="flex flex-wrap gap-1 border-b border-slate-200" role="tablist">
        {ONGLETS.map((o) => (
          <button
            key={o.id}
            role="tab"
            aria-selected={onglet === o.id}
            onClick={() => setOnglet(o.id)}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold ${
              onglet === o.id ? 'border-[#0066b3] text-[#0066b3]' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <o.icon className="h-4 w-4" /> {o.label}
          </button>
        ))}
      </nav>

      {anneeId && refs && (
        <>
          {(onglet === 'etudiants' || onglet === 'diplomes') && (
            <OngletControle key={`${onglet}-${anneeId}`} type={onglet} anneeId={anneeId} refs={refs} onErreur={setErreur} />
          )}
          {onglet === 'filieres' && <OngletFilieres refs={refs} onErreur={setErreur} />}
          {onglet === 'import' && <OngletImport anneeId={anneeId} onErreur={setErreur} />}
        </>
      )}
      {!erreur && (!anneeId || !refs) && <Chargement texte="Chargement des référentiels…" />}
    </div>
  );
};

// ── Contrôle + export (étudiants / diplômés) ───────────────────

const OngletControle: React.FC<{ type: 'etudiants' | 'diplomes'; anneeId: number; refs: Referentiels; onErreur: (m: string) => void }> = ({
  type, anneeId, refs, onErreur,
}) => {
  const [data, setData] = useState<Controle | null>(null);
  const [chargement, setChargement] = useState(true);
  const [export_, setExport] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [seulementKo, setSeulementKo] = useState(false);
  const [edition, setEdition] = useState<number | null>(null);

  const [version, setVersion] = useState(0);
  const recharger = () => { setChargement(true); setVersion((v) => v + 1); };

  useEffect(() => {
    let actif = true; // ignore une réponse arrivée après changement d'année/onglet
    api.getMinistereControle(type, anneeId)
      .then((d: Controle) => actif && setData(d))
      .catch((e: Error) => actif && onErreur(e.message))
      .finally(() => actif && setChargement(false));
    return () => { actif = false; };
  }, [type, anneeId, onErreur, version]);

  const lignes = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return (data?.lignes || []).filter(
      (l) => (!seulementKo || l.anomalies.length) &&
        (!q || `${l.nomComplet} ${l.filiere} ${l.ligne.massar} ${l.ligne.cnie}`.toLowerCase().includes(q)),
    );
  }, [data, recherche, seulementKo]);

  const exporter = async () => {
    setExport(true);
    try {
      await api.downloadMinistereExport(type, anneeId);
    } catch (e) {
      onErreur((e as Error).message);
    } finally {
      setExport(false);
    }
  };

  if (chargement && !data) return <Chargement texte="Contrôle de conformité en cours…" />;
  if (!data) return null;
  const taux = data.total ? Math.round((data.conformes / data.total) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Carte titre={type === 'etudiants' ? 'Inscrits à déclarer' : 'Diplômés à déclarer'} valeur={data.total} />
        <Carte titre="Lignes conformes" valeur={data.conformes} ton="ok" detail={`${taux} %`} />
        <Carte titre="À corriger" valeur={data.nonConformes} ton={data.nonConformes ? 'ko' : 'ok'} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input className={`${champ} w-72 pl-9`} placeholder="Nom, filière, Massar, CNIE…" value={recherche}
              onChange={(e) => setRecherche(e.target.value)} aria-label="Rechercher" />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={seulementKo} onChange={(e) => setSeulementKo(e.target.checked)} />
            Seulement les lignes à corriger
          </label>
        </div>
        <div className="flex gap-2">
          <button className={btnSecondaire} onClick={recharger} disabled={chargement}>
            <RefreshCw className={`h-4 w-4 ${chargement ? 'animate-spin' : ''}`} /> Recontrôler
          </button>
          <button className={btnPrimaire} onClick={exporter} disabled={export_ || !data.total}>
            {export_ ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Exporter {type === 'etudiants' ? 'la liste des étudiants' : 'la liste des diplômés'} (.xlsx)
          </button>
        </div>
      </div>
      {data.nonConformes > 0 && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Le fichier peut être exporté dès maintenant : il contient un onglet « Anomalies » qui liste les corrections restantes.
          Corrigez-les avant le dépôt sur la plateforme du Ministère.
        </p>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Étudiant</th>
              <th className="px-4 py-3">Filière</th>
              <th className="px-4 py-3">{type === 'etudiants' ? 'Niveau / situation' : 'Diplomation'}</th>
              <th className="px-4 py-3">Conformité</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lignes.map((l) => (
              <tr key={`${l.etudiantId}-${l.filiere}`} className="align-top hover:bg-slate-50/60">
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">{l.nomComplet}</p>
                  <p className="text-xs text-slate-500">{l.ligne.massar || '—'} · {l.ligne.cnie || l.ligne.passeport || '—'}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="text-slate-800">{l.filiere}</p>
                  <p className="text-xs text-slate-500">Code : {l.ligne.codeFiliere || 'non rattaché'}</p>
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {type === 'etudiants'
                    ? <>{l.niveau} · {SITUATIONS[l.ligne.situation] || l.ligne.situation}</>
                    : l.ligne.anneeDiplomation}
                </td>
                <td className="px-4 py-3">
                  {l.anomalies.length === 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Conforme
                    </span>
                  ) : (
                    <ul className="space-y-1">
                      {l.anomalies.map((a, i) => (
                        <li key={i} className="text-xs text-red-700">
                          <span className="font-semibold">{CHAMPS[a.champ] || a.champ} :</span> {a.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <button className={`${btnSecondaire} px-3 py-1.5`} onClick={() => setEdition(l.etudiantId)}>
                    <Pencil className="h-3.5 w-3.5" /> Compléter
                  </button>
                </td>
              </tr>
            ))}
            {!lignes.length && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">Aucune ligne à afficher.</td></tr>
            )}
          </tbody>
        </table>
      </section>

      {edition !== null && (
        <ModaleDossier etudiantId={edition} refs={refs} onClose={() => setEdition(null)}
          onSaved={() => { setEdition(null); recharger(); }} />
      )}
    </div>
  );
};

// ── Modale : compléter le dossier Ministère ─────────────────────

type Dossier = Record<string, string | number | boolean | null>;

const ModaleDossier: React.FC<{ etudiantId: number; refs: Referentiels; onClose: () => void; onSaved: () => void }> = ({
  etudiantId, refs, onClose, onSaved,
}) => {
  const [f, setF] = useState<Dossier | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    api.getMinistereDossier(etudiantId)
      .then((d: Dossier) => setF({ ...d, date_naissance: d.date_naissance ? String(d.date_naissance).slice(0, 10) : '' }))
      .catch((e: Error) => setErreur(e.message));
  }, [etudiantId]);

  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', echap);
    return () => window.removeEventListener('keydown', echap);
  }, [onClose]);

  const set = (k: string, v: string | boolean | number | null) => setF((cur) => (cur ? { ...cur, [k]: v } : cur));
  const val = (k: string) => (f?.[k] ?? '') as string;

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f) return;
    setEnCours(true);
    setErreur('');
    const data = Object.fromEntries(Object.entries(f).filter(([k]) => CHAMPS_EDITABLES.includes(k)));
    try {
      await api.updateMinistereDossier(etudiantId, {
        ...data,
        bac_annee: data.bac_annee ? Number(data.bac_annee) : undefined,
        date_naissance: data.date_naissance || undefined,
        sexe: data.sexe || undefined,
        mention_diplome_acces: data.mention_diplome_acces || undefined,
      });
      onSaved();
    } catch (err) {
      setErreur((err as Error).message);
    } finally {
      setEnCours(false);
    }
  };

  const texte = (k: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="space-y-1 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <input className={champ} value={val(k)} onChange={(e) => set(k, e.target.value)} {...props} />
    </label>
  );
  const ouiNon = (k: string, label: string) => (
    <label className="flex items-center gap-2 text-sm text-slate-700">
      <input type="checkbox" checked={!!f?.[k]} onChange={(e) => set(k, e.target.checked)} /> {label}
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-labelledby="titre-dossier">
      <form onSubmit={enregistrer} className="my-8 w-full max-w-4xl rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="titre-dossier" className="text-lg font-semibold text-slate-950">
            Dossier Ministère {f ? `— ${f.prenom} ${f.nom}` : ''}
          </h2>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Fermer"><X className="h-5 w-5" /></button>
        </div>

        {!f ? (
          erreur ? <div className="p-6"><Alerte message={erreur} /></div> : <Chargement texte="Chargement du dossier…" />
        ) : (
          <div className="space-y-6 px-6 py-5">
            {erreur && <Alerte message={erreur} onClose={() => setErreur('')} />}

            <Bloc titre="Identité">
              {texte('code_massar', 'N° Massar / CNE', { placeholder: 'R130000000 (vide = « be » si étranger)' })}
              {texte('cin', 'N° CNIE (marocains)')}
              {texte('passeport', 'N° passeport (étrangers)')}
              {texte('nom_ar', 'Nom en arabe', { dir: 'rtl', lang: 'ar' })}
              {texte('prenom_ar', 'Prénom en arabe', { dir: 'rtl', lang: 'ar' })}
              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-700">Sexe</span>
                <select className={champ} value={val('sexe')} onChange={(e) => set('sexe', e.target.value)}>
                  <option value="">—</option><option value="M">Masculin</option><option value="F">Féminin</option>
                </select>
              </label>
              {texte('date_naissance', 'Date de naissance', { type: 'date' })}
              <ListeRecherche label="Pays d'origine" valeur={val('pays_origine')} options={refs.pays} id="pays"
                onChange={(v) => set('pays_origine', v)} />
            </Bloc>

            <Bloc titre="Diplôme d'accès">
              <ListeRecherche label="Diplôme d'accès" valeur={val('diplome_acces')} options={refs.diplomes} id="diplomes"
                onChange={(v) => set('diplome_acces', v)} />
              {texte('specialite_diplome_acces', 'Spécialité (si post-bac)')}
              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-700">Mention</span>
                <select className={champ} value={val('mention_diplome_acces')} onChange={(e) => set('mention_diplome_acces', e.target.value)}>
                  <option value="">— (déduite de la mention du bac)</option>
                  {Object.entries(MENTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <ListeRecherche label="Lieu d'obtention (province)" valeur={val('lieu_obtention_diplome')} options={refs.provinces}
                id="provinces" onChange={(v) => set('lieu_obtention_diplome', v)} />
              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-700">Série du baccalauréat</span>
                <select className={champ} value={val('bac_serie')} onChange={(e) => set('bac_serie', e.target.value)}>
                  <option value="">—</option>
                  {['Marocain', 'Etranger'].map((t) => (
                    <optgroup key={t} label={t === 'Marocain' ? 'Bac marocain' : 'Bac étranger'}>
                      {refs.seriesBac.filter((s) => s.type === t).map((s) => (
                        <option key={s.code} value={s.code}>{s.libelle} ({s.code})</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              {texte('bac_annee', "Année d'obtention du bac", { type: 'number', min: 1950, max: 2100, placeholder: 'ex. 2024' })}
              {texte('premiere_annee_inscription', "1re année d'inscription à l'établissement", { placeholder: 'AAAA/AAAA+1', pattern: '\\d{4}/\\d{4}' })}
            </Bloc>

            <Bloc titre="Situation">
              <label className="space-y-1 text-sm">
                <span className="font-medium text-slate-700">Handicap</span>
                <select className={champ} value={val('handicap') || 'N'} onChange={(e) => set('handicap', e.target.value)}>
                  {Object.entries(HANDICAPS).map(([k, v]) => <option key={k} value={k}>{k} — {v}</option>)}
                </select>
              </label>
              {texte('annexe_affectation', 'Annexe d’affectation (hors ville)')}
              {texte('documents_fournis', 'Documents fournis')}
              <div className="flex flex-col justify-end gap-2 pb-1">
                {ouiNon('est_resident', 'Résident (cité universitaire)')}
                {ouiNon('est_fonctionnaire', 'Fonctionnaire')}
                {ouiNon('est_en_mobilite', 'En mobilité')}
              </div>
            </Bloc>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-4">
          <button type="button" className={btnSecondaire} onClick={onClose}>Annuler</button>
          <button type="submit" className={btnPrimaire} disabled={!f || enCours}>
            {enCours && <Loader2 className="h-4 w-4 animate-spin" />} Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
};

/** Champ texte avec auto-complétion native sur une nomenclature. */
const ListeRecherche: React.FC<{ label: string; valeur: string; options: string[]; id: string; onChange: (v: string) => void }> = ({
  label, valeur, options, id, onChange,
}) => (
  <label className="space-y-1 text-sm">
    <span className="font-medium text-slate-700">{label}</span>
    <input className={champ} list={`liste-${id}`} value={valeur} onChange={(e) => onChange(e.target.value)} placeholder="Tapez pour chercher…" />
    <datalist id={`liste-${id}`}>{options.map((o) => <option key={o} value={o} />)}</datalist>
  </label>
);

// ── Rattachement filières ↔ codes accrédités ───────────────────

const OngletFilieres: React.FC<{ refs: Referentiels; onErreur: (m: string) => void }> = ({ refs, onErreur }) => {
  const [filieres, setFilieres] = useState<FiliereLocale[] | null>(null);
  const [choix, setChoix] = useState<Record<number, string>>({});
  const [enCours, setEnCours] = useState<number | null>(null);

  const charger = useCallback(() => {
    api.getMinistereFilieres()
      .then((l: FiliereLocale[]) => {
        setFilieres(l);
        setChoix(Object.fromEntries(l.map((f) => [f.id_filiere, f.suggestions[0]?.code || ''])));
      })
      .catch((e: Error) => onErreur(e.message));
  }, [onErreur]);
  useEffect(charger, [charger]);

  const enregistrer = async (f: FiliereLocale, code: string, retirer = false) => {
    setEnCours(f.id_filiere);
    try {
      await (retirer ? api.retirerMinistereCodeFiliere(f.id_filiere, code) : api.setMinistereCodeFiliere(f.id_filiere, code));
      charger();
    } catch (e) {
      onErreur((e as Error).message);
    } finally {
      setEnCours(null);
    }
  };

  const parEtablissement = useMemo(() => {
    const groupes = new Map<string, FiliereAccreditee[]>();
    refs.filieresAccreditees.forEach((f) => groupes.set(f.etablissement, [...(groupes.get(f.etablissement) || []), f]));
    return [...groupes.entries()];
  }, [refs]);

  if (!filieres) return <Chargement texte="Chargement des filières…" />;
  const rattachees = filieres.filter((f) => f.code_ministere).length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Chaque filière de l'ERP doit être rattachée à son <strong>code filière accrédité</strong> (nomenclature du Ministère) pour
        apparaître correctement dans les déclarations. <strong>{rattachees}/{filieres.length}</strong> filières rattachées.
        Une filière ouverte sur deux campus a <strong>un code par campus</strong> : la déclaration utilise celui du campus de
        l'étudiant. Les propositions sont classées par pertinence (intitulé, type de diplôme, école, campus).
      </p>
      <section className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
        {filieres.map((f) => (
          <div key={f.id_filiere} className="grid gap-3 px-5 py-4 lg:grid-cols-[1fr_1.4fr_auto] lg:items-center">
            <div>
              <p className="font-semibold text-slate-900">{f.nom}</p>
              <p className="text-xs text-slate-500">{f.ecole} · {f.type} · {f.code}</p>
              {f.accreditations.length ? (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {f.accreditations.map((a) => (
                    <span key={a.code} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700"
                      title={a.filiere ?? undefined}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> {a.code} · {a.campus ?? 'tous campus'} · {a.annee}
                      <button className="ml-0.5 rounded-full p-0.5 hover:bg-emerald-100 disabled:opacity-50" disabled={enCours === f.id_filiere}
                        aria-label={`Retirer le code ${a.code}`} onClick={() => enregistrer(f, a.code, true)}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> Non rattachée
                </p>
              )}
            </div>
            <select className={champ} value={choix[f.id_filiere] || ''} aria-label={`Code accrédité pour ${f.nom}`}
              onChange={(e) => setChoix({ ...choix, [f.id_filiere]: e.target.value })}>
              <option value="">— Choisir un code accrédité —</option>
              {f.suggestions.length > 0 && (
                <optgroup label="Suggestions">
                  {f.suggestions.map((s) => (
                    <option key={`s-${s.code}`} value={s.code}>★ {s.code} — {s.filiere} · {s.diplome} · {s.etablissement} ({s.anneeAccreditation})</option>
                  ))}
                </optgroup>
              )}
              {parEtablissement.map(([etab, liste]) => (
                <optgroup key={etab} label={etab}>
                  {liste.map((a) => <option key={a.code} value={a.code}>{a.code} — {a.filiere} · {a.diplome} ({a.anneeAccreditation})</option>)}
                </optgroup>
              ))}
            </select>
            <div className="flex gap-2">
              <button className={btnPrimaire}
                disabled={enCours === f.id_filiere || !choix[f.id_filiere] || f.accreditations.some((a) => a.code === choix[f.id_filiere])}
                onClick={() => enregistrer(f, choix[f.id_filiere])}>
                {enCours === f.id_filiere ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />} Rattacher
              </button>
            </div>
          </div>
        ))}
        {!filieres.length && <p className="px-5 py-10 text-center text-slate-500">Aucune filière dans votre périmètre.</p>}
      </section>
    </div>
  );
};

// ── Import d'un fichier « Liste des étudiants » ────────────────

const OngletImport: React.FC<{ anneeId: number; onErreur: (m: string) => void }> = ({ anneeId, onErreur }) => {
  const { user } = useAuth();
  const [fichier, setFichier] = useState<File | null>(null);
  const [campus, setCampus] = useState<{ id_campus: number; nom: string }[]>([]);
  const [campusId, setCampusId] = useState<number | undefined>(user?.campus_id || undefined);
  const [resultat, setResultat] = useState<ResultatImport | null>(null);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    api.getCampus()
      .then((c: { id_campus: number; nom: string }[] | { data?: { id_campus: number; nom: string }[] }) => {
        const liste = Array.isArray(c) ? c : c.data || [];
        setCampus(liste);
        setCampusId((cur) => cur || liste[0]?.id_campus);
      })
      .catch((e: Error) => onErreur(e.message));
  }, [onErreur]);

  const lancer = async (dryRun: boolean) => {
    if (!fichier) return;
    if (!dryRun && !window.confirm(`Importer ${resultat?.valides ?? ''} ligne(s) valide(s) ? Les étudiants existants seront mis à jour.`)) return;
    setEnCours(true);
    try {
      setResultat(await api.importMinistereEtudiants(fichier, { anneeId, campusId, dryRun }));
    } catch (e) {
      onErreur((e as Error).message);
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm text-slate-600">
          Importez un fichier au format <strong>« Liste des étudiants »</strong> du Ministère (.xlsx, une ligne par étudiant, colonnes
          dans l'ordre du gabarit). L'import crée les étudiants absents (avec leur compte : ils choisissent leur mot de passe via
          « Mot de passe oublié »), met à jour les existants (même Massar, CNIE ou passeport) et les inscrit pour l'année choisie.
          Commencez toujours par <strong>Contrôler</strong> : rien n'est écrit tant que vous n'avez pas confirmé.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1 text-sm">
            <span className="font-medium text-slate-700">Fichier .xlsx</span>
            <input type="file" accept=".xlsx" className="block text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
              onChange={(e) => { setFichier(e.target.files?.[0] || null); setResultat(null); }} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium text-slate-700">Campus des nouveaux étudiants</span>
            <select className={`${champ} w-64`} value={campusId ?? ''} onChange={(e) => setCampusId(Number(e.target.value))} disabled={!!user?.campus_id}>
              {campus.map((c) => <option key={c.id_campus} value={c.id_campus}>{c.nom}</option>)}
            </select>
          </label>
          <button className={btnSecondaire} disabled={!fichier || enCours} onClick={() => lancer(true)}>
            {enCours ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />} Contrôler
          </button>
          <button className={btnPrimaire} disabled={!fichier || enCours || !resultat?.dryRun || !resultat.valides} onClick={() => lancer(false)}>
            <Upload className="h-4 w-4" /> Importer les lignes valides
          </button>
        </div>
      </section>

      {resultat && (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            <Carte titre="Lignes lues" valeur={resultat.total} />
            {resultat.dryRun
              ? <Carte titre="Prêtes à importer" valeur={resultat.valides} ton="ok" />
              : <Carte titre="Créés / mis à jour" valeur={resultat.crees + resultat.misAJour} ton="ok" detail={`${resultat.crees} créés · ${resultat.misAJour} mis à jour`} />}
            <Carte titre="En erreur" valeur={resultat.erreurs} ton={resultat.erreurs ? 'ko' : 'ok'} />
            <Carte titre="Mode" valeur={resultat.dryRun ? 'Contrôle' : 'Importé'} />
          </div>
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr><th className="px-4 py-3">Ligne</th><th className="px-4 py-3">Étudiant</th><th className="px-4 py-3">Résultat</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {resultat.resultats.map((r) => (
                  <tr key={r.numero} className="align-top">
                    <td className="px-4 py-3 text-slate-500">{r.numero}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{r.nomComplet || '—'}</td>
                    <td className="px-4 py-3">
                      {r.statut === 'erreur' ? (
                        <ul className="space-y-1">
                          {r.anomalies.map((a, i) => (
                            <li key={i} className="text-xs text-red-700"><strong>{CHAMPS[a.champ] || a.champ} :</strong> {a.message}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {{ valide: 'Valide', cree: 'Créé', mis_a_jour: 'Mis à jour' }[r.statut]}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
};

// ── Petits composants ───────────────────────────────────────────

const Carte: React.FC<{ titre: string; valeur: number | string; ton?: 'ok' | 'ko'; detail?: string }> = ({ titre, valeur, ton, detail }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{titre}</p>
    <p className={`mt-1 text-2xl font-bold ${ton === 'ok' ? 'text-emerald-700' : ton === 'ko' ? 'text-red-700' : 'text-slate-900'}`}>{valeur}</p>
    {detail && <p className="text-xs text-slate-500">{detail}</p>}
  </div>
);

const Bloc: React.FC<{ titre: string; children: React.ReactNode }> = ({ titre, children }) => (
  <fieldset className="space-y-3">
    <legend className="text-sm font-semibold uppercase tracking-wide text-[#0066b3]">{titre}</legend>
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{children}</div>
  </fieldset>
);

const Chargement: React.FC<{ texte: string }> = ({ texte }) => (
  <div className="flex min-h-[200px] items-center justify-center gap-3 text-slate-600">
    <Loader2 className="h-5 w-5 animate-spin" /> {texte}
  </div>
);

const Alerte: React.FC<{ message: string; onClose?: () => void }> = ({ message, onClose }) => (
  <div className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
    <span className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {message}</span>
    {onClose && <button onClick={onClose} aria-label="Fermer"><X className="h-4 w-4" /></button>}
  </div>
);

export default DeclarationMinistere;
