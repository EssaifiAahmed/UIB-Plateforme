import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { erpApi } from "../lib/erpApi";
import uibLogo from "@/assets/uib-logo.png";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "reset" | "success">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const normalizedEmail = email.trim().toLowerCase();

  const handleRequestOtp = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!normalizedEmail) {
      toast.error("Veuillez saisir votre adresse email.");
      return;
    }

    const toastId = toast.loading("Envoi du code de reinitialisation...");
    setIsSubmitting(true);
    try {
      const response = await erpApi.post("/auth/forgot-password", { email: normalizedEmail });
      const debugOtp = response.data?.dev_otp;
      const sentTo = response.data?.sent_to;
      setDevOtp(debugOtp || "");
      toast.success(
        debugOtp
          ? `SMTP indisponible. Code de test : ${debugOtp}`
          : sentTo && sentTo !== normalizedEmail
            ? `Code envoye a ${sentTo}.`
            : "Si un compte existe, un code vient d'etre envoye.",
        { id: toastId },
      );
      setStep("reset");
    } catch (err: any) {
      const message = err.response?.data?.message || "Impossible d'envoyer le code de reinitialisation.";
      toast.error(Array.isArray(message) ? message[0] : message, { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (event: React.FormEvent) => {
    event.preventDefault();

    if (otp.trim().length !== 6) {
      toast.error("Le code OTP doit contenir 6 chiffres.");
      return;
    }
    if (password.length < 6) {
      toast.error("Le mot de passe doit contenir au moins 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas.");
      return;
    }

    const toastId = toast.loading("Reinitialisation du mot de passe...");
    setIsSubmitting(true);
    try {
      await erpApi.post("/auth/reset-password", {
        email: normalizedEmail,
        otp: otp.trim(),
        password,
      });
      toast.success("Mot de passe reinitialise avec succes.", { id: toastId });
      setStep("success");
      setTimeout(() => navigate("/login-register"), 900);
    } catch (err: any) {
      const message = err.response?.data?.message || "Code invalide ou expire.";
      toast.error(Array.isArray(message) ? message[0] : message, { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#f5f7fa] overflow-hidden">
      <div className="w-full md:w-1/2 flex items-center justify-center p-12">
        <Link to="/" className="transition-transform hover:scale-105 duration-500 block">
          <img
            src={uibLogo}
            alt="UIB Logo"
            className="w-full max-w-[280px] md:max-w-[360px] h-auto object-contain drop-shadow-sm"
            onError={(e) => {
              e.currentTarget.style.display = "none";
              e.currentTarget.parentElement!.insertAdjacentHTML("beforeend", '<span class="text-6xl font-black text-[#00599C] tracking-tight">UIB</span>');
            }}
          />
        </Link>
      </div>

      <div className="w-full md:w-1/2 flex items-center justify-center p-6 md:p-16">
        <div className="w-full max-w-md relative z-10">
          <div className="mb-6">
            <Link to="/login-register" className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-[#00599C] transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Retour a la connexion
            </Link>
          </div>

          <div className="bg-white shadow-2xl rounded-[32px] p-8 md:p-10 border border-slate-100 relative overflow-hidden">
            {step === "success" ? (
              <div className="py-10 text-center animate-in zoom-in duration-300">
                <div className="w-16 h-16 bg-[#009B4D]/10 rounded-full flex items-center justify-center text-[#009B4D] mx-auto mb-5">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Mot de passe modifie</h2>
                <p className="text-xs text-slate-500 mt-2">Redirection vers la page de connexion...</p>
              </div>
            ) : step === "email" ? (
              <div className="animate-in fade-in duration-300">
                <div className="mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-[#00599C]/10 text-[#00599C] flex items-center justify-center mb-5">
                    <Mail className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Mot de passe oublie</h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Entrez votre adresse email pour recevoir un code OTP de reinitialisation.
                  </p>
                </div>

                <form onSubmit={handleRequestOtp} className="space-y-5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                      Adresse Email
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 pointer-events-none">
                        <Mail className="w-4 h-4" />
                      </span>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="etudiant@domaine.com"
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] focus:outline-none transition-all font-medium text-slate-800"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full flex items-center justify-center gap-2 bg-[#00599C] hover:bg-[#004880] text-white font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-[#00599C]/20 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? "Envoi..." : "Recevoir le code"} <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            ) : (
              <div className="animate-in fade-in duration-300">
                <div className="mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-[#00599C]/10 text-[#00599C] flex items-center justify-center mb-5">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Nouveau mot de passe</h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Saisissez le code envoye a <span className="font-semibold text-slate-700">{normalizedEmail}</span>.
                    Si vous ne le voyez pas, verifiez le dossier spam ou courrier indesirable.
                  </p>
                </div>

                {devOtp && (
                  <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-left">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Mode developpement</p>
                    <p className="mt-1 text-xs text-amber-800">
                      SMTP indisponible. Code de test : <span className="font-black tracking-widest">{devOtp}</span>
                    </p>
                  </div>
                )}

                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                      Code OTP
                    </label>
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      placeholder="123456"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm tracking-[0.45em] text-center font-black text-slate-800 focus:bg-white focus:border-[#00599C] focus:outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                      Nouveau mot de passe
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 pointer-events-none">
                        <Lock className="w-4 h-4" />
                      </span>
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="........"
                        className="w-full pl-10 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] focus:outline-none transition-all font-medium text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((current) => !current)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-[#00599C] transition-colors"
                        aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                      Confirmer le mot de passe
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 pointer-events-none">
                        <Lock className="w-4 h-4" />
                      </span>
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="........"
                        className="w-full pl-10 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] focus:outline-none transition-all font-medium text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((current) => !current)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-[#00599C] transition-colors"
                        aria-label={showConfirmPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full mt-6 flex items-center justify-center gap-2 bg-[#009B4D] hover:bg-[#008040] text-white font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-[#009B4D]/20 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? "Validation..." : "Modifier le mot de passe"} <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="mt-6 pt-6 border-t border-slate-50 text-center">
                  <button
                    type="button"
                    onClick={() => setStep("email")}
                    className="text-xs font-semibold text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    Utiliser une autre adresse email
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
