import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import { AdmissionWizard } from "@/features/admission/components/AdmissionWizard";
import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAdmissionStore } from "@/features/admission/store/useAdmissionStore";
import { erpApi } from "@/lib/erpApi";
import { dossierToAdmissionFormData } from "@/features/admission/utils/dossierToAdmissionFormData";

export default function InscriptionPage() {
    const hydrateForCurrentUserFromBackend = useAdmissionStore((state) => state.hydrateForCurrentUserFromBackend);
    const hydrateSubmittedDossier = useAdmissionStore((state) => state.hydrateSubmittedDossier);
    const isLoggedIn = localStorage.getItem("is_logged_in") === "true" && !!localStorage.getItem("access_token");
    const [isHydrated, setIsHydrated] = useState(false);
    const [admissionLocked, setAdmissionLocked] = useState(false);

    useEffect(() => {
        if (!isLoggedIn) {
            setIsHydrated(true);
            return;
        }

        const email = localStorage.getItem("logged_user_email") || "";
        const phone = localStorage.getItem("logged_user_phone") || "";
        const displayName = localStorage.getItem("logged_user_name") || "";
        const [prenom = "", ...nomParts] = displayName.split(" ").filter(Boolean);
        const hydrateAndCheckDossier = async () => {
            const seedData = {
                email,
                phone,
                prenom,
                nom: nomParts.join(" "),
            };

            try {
                const dossierResponse = await erpApi.get("/admissions/my-dossier");
                if (dossierResponse.data) {
                    const dossier = dossierResponse.data;
                    const hasAcceptedChoice = (dossier.voeux || []).some((voeu: any) => voeu.statut === "ADMIS");
                    // Admis, dossier téléchargé par l'école, ou reçu téléchargé par le candidat : plus de modification.
                    if (dossier.statut === "ADMIS" || hasAcceptedChoice || dossier.telecharge_le || dossier.recu_telecharge_le) {
                        setAdmissionLocked(true);
                        setIsHydrated(true);
                        return;
                    }
                    hydrateSubmittedDossier(dossierToAdmissionFormData(dossierResponse.data, seedData), 3);
                    setIsHydrated(true);
                    return;
                }
            } catch {
                // Si le suivi n'est pas encore disponible, le candidat continue son dossier.
            }

            await hydrateForCurrentUserFromBackend(seedData, 3);
            setIsHydrated(true);
        };

        hydrateAndCheckDossier();
    }, [hydrateForCurrentUserFromBackend, hydrateSubmittedDossier, isLoggedIn]);

    if (!isLoggedIn) {
        return <Navigate to="/login-register" replace />;
    }

    if (admissionLocked) {
        return <Navigate to="/suivi-candidature" replace />;
    }

    if (!isHydrated) {
        return (
            <div className="min-h-screen bg-slate-50">
                <Header />
                <main className="py-24">
                    <div className="mx-auto max-w-xl rounded-[32px] border border-slate-100 bg-white p-10 text-center shadow-xl">
                        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#00599C]/20 border-t-[#00599C]" />
                        <p className="text-sm font-semibold text-slate-600">Chargement de votre dossier...</p>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 print:min-h-0">
            <div className="no-print"><Header /></div>
            <main className="py-20 print:p-0">
                <AdmissionWizard />
            </main>
            <div className="no-print"><Footer /></div>
        </div>
    );
}
