import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import { Navigate } from "react-router-dom";
import { Step7SummaryReceipt } from "@/features/admission/components/Step7SummaryReceipt";

/** Reçu de pré-inscription, à réimprimer ou enregistrer en PDF à tout moment. */
export default function RecuCandidature() {
  if (localStorage.getItem("is_logged_in") !== "true" || !localStorage.getItem("access_token")) {
    return <Navigate to="/login-register" replace />;
  }
  return (
    <div className="min-h-screen bg-slate-50 print:min-h-0">
      <div className="no-print"><Header /></div>
      <main className="mx-auto max-w-4xl px-4 py-24 print:p-0">
        <Step7SummaryReceipt consultation />
      </main>
      <div className="no-print"><Footer /></div>
    </div>
  );
}
