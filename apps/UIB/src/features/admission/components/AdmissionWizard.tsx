import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAdmissionStore } from "../store/useAdmissionStore";
import { Step3PersonalInfo } from "./Step3PersonalInfo";
import { Step4AcademicInfo } from "./Step4AcademicInfo";
import { Step5ProgramChoices } from "./Step5ProgramChoices";
import { Step7SummaryReceipt } from "./Step7SummaryReceipt";

export const AdmissionWizard: React.FC = () => {
  const { currentStep, setStep, formData } = useAdmissionStore();

  // Redirection automatique vers l'étape 3 si connecté
  useEffect(() => {
    if (formData.email && currentStep < 3) {
      setStep(3);
    }
  }, [currentStep, setStep, formData.email]);

  if (!formData.email) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center animate-in fade-in duration-500">
        <div className="bg-white shadow-2xl rounded-[40px] p-8 md:p-16 border border-slate-100">
          <span className="px-3.5 py-1.5 bg-[#00599C]/10 text-[#00599C] rounded-full text-xs font-bold uppercase tracking-wider inline-block mb-4">
            Admission UIB
          </span>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight mb-4">
            Voulez-vous candidater ?
          </h2>
          <p className="text-slate-500 text-sm max-w-md mx-auto mb-8 leading-relaxed">
            Veuillez vous inscrire ou vous connecter à votre espace personnel pour accéder au dossier de pré-inscription en ligne.
          </p>
          <Link
            to="/login-register"
            className="inline-flex items-center justify-center gap-2 bg-[#00599C] hover:bg-[#004880] text-white font-bold py-3.5 px-8 rounded-xl shadow-lg shadow-[#00599C]/20 transition-all hover:scale-105 duration-200"
          >
            S'inscrire / Se connecter <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  // Configuration des étapes pour le stepper (Pages 1, 2, 3 + Validation)
  const stepsConfig = [
    { id: 3, label: "Infos Personnelles" },
    { id: 4, label: "Formation & Notes" },
    { id: 5, label: "Demande Bourse" },
    { id: 6, label: "Félicitations" }
  ];

  const renderStep = () => {
    switch (currentStep) {
      case 3: return <Step3PersonalInfo />;
      case 4: return <Step5ProgramChoices />;
      case 5: return <Step4AcademicInfo />;
      case 6: return <Step7SummaryReceipt />; // Utilisation du Step7 pour le récap final
      default: return <Step3PersonalInfo />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4">
      <div className="mb-10">
        <span className="px-3.5 py-1.5 bg-[#00599C]/10 text-[#00599C] rounded-full text-xs font-bold uppercase tracking-wider block w-max mx-auto mb-3">
          Dossier de Candidature
        </span>
        <h1 className="text-3xl md:text-4xl font-black text-center text-slate-800 tracking-tight">
          Pré-inscription en Ligne
        </h1>
        <p className="text-center text-slate-500 mt-2 text-sm max-w-md mx-auto leading-relaxed">
          Complétez les 3 pages de votre dossier pour finaliser votre inscription à l'UIB.
        </p>
      </div>

      {/* Stepper Premium */}
      <div className="relative flex justify-between items-center mb-12 max-w-3xl mx-auto px-2 sm:px-6">
        <div className="absolute left-8 right-8 top-5 h-1 bg-slate-200 -z-0 hidden sm:block" />

        {stepsConfig.map((step, index) => {
          const isCompleted = currentStep > step.id;
          const isCurrent = currentStep === step.id;
          const canNavigateToStep = step.id < currentStep && currentStep !== 6;

          return (
            <button
              key={step.id}
              type="button"
              onClick={() => canNavigateToStep && setStep(step.id)}
              disabled={!canNavigateToStep}
              className={`flex flex-col items-center flex-1 relative z-10 group ${canNavigateToStep ? "cursor-pointer" : "cursor-default"}`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 shadow-sm ${
                  isCompleted
                    ? "bg-[#009B4D] text-white ring-4 ring-[#009B4D]/20 group-hover:bg-[#008040]"
                    : isCurrent
                    ? "bg-[#00599C] text-white ring-4 ring-[#00599C]/20 scale-110 shadow-md"
                    : "bg-white text-slate-400 border-2 border-slate-200"
                }`}
              >
                {index + 1}
              </div>
              <span
                className={`text-[10px] sm:text-xs mt-3 text-center block max-w-[110px] leading-tight transition-colors ${
                  isCurrent
                    ? "font-black text-[#00599C]"
                    : isCompleted
                    ? "font-bold text-slate-700"
                    : "font-medium text-slate-400"
                }`}
              >
                {step.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="bg-white shadow-2xl rounded-[32px] p-6 md:p-12 border border-slate-100/80 transition-all duration-300">
        {renderStep()}
      </div>
    </div>
  );
};
