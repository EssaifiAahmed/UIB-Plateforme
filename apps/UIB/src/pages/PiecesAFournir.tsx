import { Printer } from "lucide-react";
import uibLogo from "@/assets/uib-logo.png";
import { PIECES_BOURSE } from "@/features/admission/schemas/admissionSchemas";

/** Dossier physique à déposer à la scolarité après l'admission. */
const PIECES_INSCRIPTION = [
  "Diplôme du baccalauréat (original)",
  "Photocopie du relevé de notes du baccalauréat",
  "Photocopie de la CNIE (étudiants étrangers : passeport, et titre de séjour si vous résidez au Maroc)",
  "Deux photos d'identité récentes",
  "Reçu de paiement des frais d'inscription",
  "Candidats Bac+2 à Bac+5 : photocopie du dernier diplôme et de ses relevés de notes",
];

const Liste = ({ titre, pieces }: { titre: string; pieces: readonly string[] }) => (
  <section className="mb-8 break-inside-avoid">
    <h2 className="text-sm font-black text-[#00599C] uppercase tracking-widest border-b-2 border-[#00599C]/20 pb-2 mb-4">{titre}</h2>
    <ul className="space-y-3">
      {pieces.map((piece) => (
        <li key={piece} className="flex items-start gap-3 text-sm text-slate-700">
          <span className="mt-0.5 w-4 h-4 shrink-0 border-2 border-slate-400 rounded-sm" aria-hidden />
          {piece}
        </li>
      ))}
    </ul>
  </section>
);

/** Liste imprimable des pièces à fournir (inscription et bourse) ; « Télécharger en PDF » = impression du navigateur. */
export default function PiecesAFournir() {
  return (
    <main className="min-h-screen bg-slate-100 py-10 print:bg-white print:py-0">
      <div className="max-w-[210mm] mx-auto bg-white shadow-sm p-12 print:shadow-none print:p-8">
        <header className="flex items-center justify-between border-b border-slate-200 pb-6 mb-8">
          <img src={uibLogo} alt="UIB" className="h-14" />
          <div className="text-right">
            <h1 className="text-xl font-black text-slate-800">Pièces à fournir</h1>
            <p className="text-xs text-slate-500">Inscription et demande de bourse</p>
          </div>
        </header>

        <Liste titre="1. Dossier d'inscription" pieces={PIECES_INSCRIPTION} />
        <Liste
          titre="2. Demande de bourse — Pièces obligatoires (PDF, max 5 Mo)"
          pieces={PIECES_BOURSE.filter((p) => p.obligatoire).map((p) => p.libelle)}
        />
        <Liste
          titre="3. Demande de bourse — Pièce facultative"
          pieces={PIECES_BOURSE.filter((p) => !p.obligatoire).map((p) => p.libelle)}
        />

        <p className="text-xs text-slate-500 border-t border-slate-200 pt-4">
          Pour les candidats ayant déjà une bourse attribuée, seule la copie du dossier de bourse (PDF) est à déposer sur la plateforme.
        </p>

        <div className="mt-8 flex justify-center print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 bg-[#00599C] text-white font-bold py-3 px-8 rounded-xl hover:bg-[#004880] transition-all"
          >
            <Printer size={18} /> Télécharger en PDF / Imprimer
          </button>
        </div>
      </div>
    </main>
  );
}
