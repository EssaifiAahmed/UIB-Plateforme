import React from "react";
import { AlertTriangle, Download, X } from "lucide-react";

interface ReceiptConfirmModalProps {
  open: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ReceiptConfirmModal: React.FC<ReceiptConfirmModalProps> = ({
  open,
  loading = false,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800">Confirmation de téléchargement</h3>
              <p className="text-xs text-slate-500">Reçu officiel de pré-inscription</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-4 text-sm text-slate-600 leading-relaxed">
          Si vous téléchargez votre reçu officiel maintenant, <strong className="text-slate-800">votre candidature sera définitivement verrouillée</strong> et vous ne pourrez plus modifier vos informations ni vos vœux.
        </p>
        <p className="mt-2 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3.5 py-2.5">
          Voulez-vous vraiment télécharger le reçu PDF ?
        </p>

        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#00599C] text-white text-sm font-bold hover:bg-[#004880] transition-colors shadow-md shadow-[#00599C]/20 disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {loading ? "Téléchargement..." : "Confirmer et télécharger"}
          </button>
        </div>
      </div>
    </div>
  );
};
