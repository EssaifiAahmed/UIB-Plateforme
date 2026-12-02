import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, User, ArrowRight, ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { useAdmissionStore } from "@/features/admission/store/useAdmissionStore";
import { erpApi } from "../lib/erpApi";
import { toast } from "sonner";
import uibLogo from "@/assets/uib-logo.png";

export default function LoginRegister() {
  const navigate = useNavigate();
  const { hydrateForCurrentUserFromBackend, setToken } = useAdmissionStore();

  // Vue active et état d'animation de flip 3D
  const [view, setView] = useState<'login' | 'register' | 'otp'>('login');
  const [isFlipping, setIsFlipping] = useState(false);

  // États des champs
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // État OTP
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [devOtp, setDevOtp] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const navigateAfterCandidateLogin = async () => {
    try {
      const dossierResponse = await erpApi.get("/admissions/my-dossier");
      if (dossierResponse.data) {
        navigate("/suivi-candidature", { replace: true });
        return;
      }
    } catch {
      // Le candidat peut ne pas encore avoir de dossier; dans ce cas il continue l'inscription.
    }

    navigate("/inscription", { replace: true });
  };

  const persistCompteUtilisateurSession = (accessToken: string, user: any, fallbackEmail: string) => {
    const displayName = `${user?.prenom || ''} ${user?.nom || ''}`.trim();
    const roles = Array.isArray(user?.roles) ? user.roles : [];

    localStorage.setItem("is_logged_in", "true");
    localStorage.setItem("access_token", accessToken);
    localStorage.setItem("logged_user_email", user?.email || fallbackEmail);
    localStorage.setItem("logged_user_name", displayName);
    localStorage.setItem("logged_user_phone", user?.telephone || telephone.trim());
    localStorage.setItem("logged_user_roles", JSON.stringify(roles));
    localStorage.setItem("logged_user_compte_id", user?.compte_id ? String(user.compte_id) : "");
    localStorage.setItem("logged_user_personne_id", user?.personne_id || user?.sub ? String(user.personne_id || user.sub) : "");
    localStorage.setItem("logged_user_role_principal", user?.role_principal || "");
    setToken(accessToken);
    window.dispatchEvent(new Event("auth-change"));
  };

  // Changement de vue avec animation de Flip 3D
  const handleViewChange = (targetView: 'login' | 'register' | 'otp') => {
    setIsFlipping(true);
    // À mi-parcours de l'animation de rotation (200ms), on change le contenu
    setTimeout(() => {
      if (targetView !== 'otp') {
        setOtp(["", "", "", "", "", ""]);
        setDevOtp("");
        setIsVerifying(false);
        setIsSuccess(false);
      }
      setView(targetView);
      setIsFlipping(false);
    }, 200);
  };

  // Soumission Inscription
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom || !prenom || !email || !telephone || !password || !confirmPassword) {
      toast.error("Veuillez remplir tous les champs obligatoires.");
      return;
    }
    if (telephone.trim().length < 8) {
      toast.error("Veuillez saisir un numéro de téléphone valide.");
      return;
    }
    if (password.length < 6) {
      toast.error("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas.");
      return;
    }

    const toastId = toast.loading("Envoi du code de vérification...");
    setIsSubmitting(true);
    try {
      const response = await erpApi.post('/auth/request-otp', {
        nom: nom.trim(),
        prenom: prenom.trim(),
        email: email.trim().toLowerCase(),
        telephone: telephone.trim(),
        password,
      });
      const sentTo = response.data?.sent_to;
      const debugOtp = response.data?.dev_otp;
      setDevOtp(debugOtp || "");
      toast.success(
        debugOtp
          ? `SMTP indisponible. Code de test : ${debugOtp}`
          : sentTo && sentTo !== email.trim().toLowerCase()
          ? `Code envoyé à ${sentTo}.`
          : "Code de vérification envoyé à votre adresse email !",
        { id: toastId },
      );
      handleViewChange('otp');
    } catch (err: any) {
      const message = err.response?.data?.message || "Impossible d'envoyer le code de vérification.";
      toast.error(Array.isArray(message) ? message[0] : message, { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Soumission Connexion
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Veuillez saisir votre email et mot de passe.");
      return;
    }
    const toastId = toast.loading("Connexion en cours...");
    setIsSubmitting(true);
    try {
      const response = await erpApi.post('/auth/login', { email: email.trim().toLowerCase(), password });
      const { access_token, user } = response.data;
      const roles = Array.isArray(user?.roles) ? user.roles : [];

      // Le portail UIB consomme les comptes issus de CompteUtilisateur
      // mais reste limité aux candidats/étudiants.
      if (!roles.includes("CANDIDAT") && !roles.includes("ETUDIANT") && !roles.includes("SUPER_ADMIN")) {
        toast.error("Cet espace est réservé aux candidats et étudiants UIB.", { id: toastId });
        return;
      }

      toast.success("Connexion réussie !", { id: toastId });
      persistCompteUtilisateurSession(access_token, user, email.trim().toLowerCase());
      await hydrateForCurrentUserFromBackend({ email: user.email || email.trim().toLowerCase(), nom: user.nom, prenom: user.prenom, phone: user.telephone }, 3);
      await navigateAfterCandidateLogin();
    } catch (err: any) {
      const message = err.response?.data?.message || "Identifiants incorrects ou erreur de connexion.";
      toast.error(Array.isArray(message) ? message[0] : message, { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Gestion de la saisie OTP avec redirection automatique au 6ème chiffre
  const handleOtpChange = (element: HTMLInputElement, index: number) => {
    if (isNaN(Number(element.value))) return;

    const newOtp = [...otp];
    newOtp[index] = element.value;
    setOtp(newOtp);

    // Focus sur le champ suivant
    if (element.value && index < 5) {
      const nextInput = element.parentElement?.children[index + 1] as HTMLInputElement;
      if (nextInput) nextInput.focus();
    }

    // Vérification automatique si les 6 chiffres sont saisis
    const enteredOtp = newOtp.join("");
    if (enteredOtp.length === 6) {
      setIsVerifying(true);

      // Vérification réelle du code OTP stocké dans CompteUtilisateur
      erpApi.post('/auth/verify-otp', { email: email.trim().toLowerCase(), otp: enteredOtp })
        .then(async (response) => {
          const { access_token, user } = response.data;
          setIsVerifying(false);
          setIsSuccess(true);
          toast.success("Votre compte candidat a été créé avec succès !");

          persistCompteUtilisateurSession(access_token, user, email.trim().toLowerCase());
          await hydrateForCurrentUserFromBackend({ nom, prenom, email: email.trim().toLowerCase(), phone: telephone.trim() }, 3);

          setTimeout(() => {
            navigateAfterCandidateLogin();
          }, 600);
        })
        .catch((err) => {
          setIsVerifying(false);
          const message = err.response?.data?.message || "Une erreur est survenue lors de l'enregistrement.";
          toast.error(Array.isArray(message) ? message[0] : message);
        });
    }
  };

  return (
    // Fond unifié sur toute la page reprenant la couleur de la partie droite (#f5f7fa)
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#f5f7fa] overflow-hidden">
      {/* Colonne Gauche : Logo UIB pur et centré, s'intégrant parfaitement au fond unifié */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-12">
        <Link to="/" className="transition-transform hover:scale-105 duration-500 block">
          <img
            src={uibLogo}
            alt="UIB Logo"
            className="w-full max-w-[280px] md:max-w-[360px] h-auto object-contain drop-shadow-sm"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.parentElement!.insertAdjacentHTML('beforeend', '<span class="text-6xl font-black text-[#00599C] tracking-tight">UIB</span>');
            }}
          />
        </Link>
      </div>

      {/* Colonne Droite : Conteneur de la box avec animation de Flip dynamique */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-6 md:p-16" style={{ perspective: 1200 }}>
        <div className="w-full max-w-md relative z-10">
          {/* Lien retour */}
          <div className="mb-6">
            <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-[#00599C] transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Retour au portail
            </Link>
          </div>

          {/* Box Flottante avec effet de Flip 3D */}
          <div
            className="bg-white shadow-2xl rounded-[32px] p-8 md:p-10 border border-slate-100 relative overflow-hidden"
            style={{
              transform: isFlipping ? 'rotateY(90deg) scale(0.96)' : 'rotateY(0deg) scale(1)',
              transition: 'transform 0.2s ease-in-out',
              transformStyle: 'preserve-3d'
            }}
          >
            {view === 'otp' ? (
              <div className="text-center animate-in fade-in duration-300">
                <div className="w-12 h-12 rounded-2xl bg-[#00599C]/10 text-[#00599C] flex items-center justify-center mx-auto mb-6">
                  <Mail className="w-6 h-6" />
                </div>

                <h2 className="text-2xl font-black text-slate-800 mb-2">Vérification OTP</h2>
                <p className="text-xs text-slate-500 mb-8 leading-relaxed max-w-xs mx-auto">
                  Saisissez le code de sécurité envoyé à <span className="font-semibold text-slate-700">{email}</span>.
                  Si vous ne le trouvez pas, vérifiez aussi le dossier spam ou courrier indésirable.
                </p>
                {devOtp && (
                  <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-left">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Mode développement</p>
                    <p className="mt-1 text-xs text-amber-800">
                      SMTP indisponible. Code de test : <span className="font-black tracking-widest">{devOtp}</span>
                    </p>
                  </div>
                )}

                {isSuccess ? (
                  <div className="py-8 flex flex-col items-center justify-center animate-in zoom-in duration-300">
                    <div className="w-14 h-14 bg-[#009B4D]/10 rounded-full flex items-center justify-center text-[#009B4D] mb-4">
                      <CheckCircle2 className="w-8 h-8 animate-bounce" />
                    </div>
                    <h3 className="text-base font-bold text-slate-800">Redirection automatique...</h3>
                  </div>
                ) : (
                  <div>
                    <div className="flex justify-center gap-2 mb-8">
                      {otp.map((data, index) => (
                        <input
                          key={index}
                          type="text"
                          maxLength={1}
                          value={data}
                          onChange={(e) => handleOtpChange(e.target, index)}
                          onFocus={(e) => e.target.select()}
                          className="w-11 h-13 text-center text-lg font-bold bg-slate-50 border-2 border-slate-200 rounded-xl focus:border-[#00599C] focus:bg-white focus:outline-none transition-all"
                        />
                      ))}
                    </div>

                    {isVerifying && (
                      <div className="flex items-center justify-center gap-3 text-xs font-semibold text-[#00599C] py-2 animate-pulse">
                        <div className="w-4 h-4 border-2 border-[#00599C] border-t-transparent rounded-full animate-spin" />
                        Vérification du code en cours...
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-6 pt-6 border-t border-slate-50 text-center">
                  <button
                    type="button"
                    onClick={() => handleViewChange('register')}
                    className="text-xs font-semibold text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    Retour à l'inscription
                  </button>
                </div>
              </div>
            ) : view === 'login' ? (
              /* Formulaire de Connexion */
              <div className="animate-in fade-in duration-300">
                <div className="mb-8">
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Se connecter</h2>
                  <p className="text-xs text-slate-500 mt-1">Accédez directement à votre dossier de candidature.</p>
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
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

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                        Mot de passe
                      </label>
                      <Link to="/mot-de-passe-oublie" className="text-[11px] text-[#00599C] hover:underline font-semibold">
                        Oublié ?
                      </Link>
                    </div>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 pointer-events-none">
                        <Lock className="w-4 h-4" />
                      </span>
                      <input
                        type={showLoginPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-[#00599C] focus:outline-none transition-all font-medium text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((current) => !current)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-[#00599C] transition-colors"
                        aria-label={showLoginPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                      >
                        {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full mt-6 flex items-center justify-center gap-2 bg-[#00599C] hover:bg-[#004880] text-white font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-[#00599C]/20 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? "Connexion..." : "Connexion"} <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {/* Section S'inscrire au-dessous */}
                <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                  <p className="text-xs text-slate-500">
                    Vous n'avez pas de compte ?{" "}
                    <button
                      type="button"
                      onClick={() => handleViewChange('register')}
                      className="text-[#009B4D] font-bold hover:underline ml-1"
                    >
                      S'inscrire
                    </button>
                  </p>
                </div>
              </div>
            ) : (
              /* Formulaire d'Inscription */
              <div className="animate-in fade-in duration-300">
                <div className="mb-8">
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">S'inscrire</h2>
                  <p className="text-xs text-slate-500 mt-1">Créez votre profil pour démarrer votre pré-inscription.</p>
                </div>

                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                        Nom
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                          <User className="w-3.5 h-3.5" />
                        </span>
                        <input
                          type="text"
                          required
                          value={nom}
                          onChange={(e) => setNom(e.target.value)}
                          placeholder="Nom"
                          className="w-full pl-8 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-[#00599C] focus:outline-none transition-all font-medium text-slate-800"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                        Prénom
                      </label>
                      <input
                        type="text"
                        required
                        value={prenom}
                        onChange={(e) => setPrenom(e.target.value)}
                        placeholder="Prénom"
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-[#00599C] focus:outline-none transition-all font-medium text-slate-800"
                      />
                    </div>
                  </div>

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
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-[#00599C] focus:outline-none transition-all font-medium text-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                      Numéro de téléphone
                    </label>
                    <input
                      type="tel"
                      required
                      value={telephone}
                      onChange={(e) => setTelephone(e.target.value)}
                      placeholder="+212 6 12 34 56 78"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-[#00599C] focus:outline-none transition-all font-medium text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                      Mot de passe
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 pointer-events-none">
                        <Lock className="w-4 h-4" />
                      </span>
                      <input
                        type={showRegisterPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-[#00599C] focus:outline-none transition-all font-medium text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegisterPassword((current) => !current)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-[#00599C] transition-colors"
                        aria-label={showRegisterPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                      >
                        {showRegisterPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                        placeholder="••••••••"
                        className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-[#00599C] focus:outline-none transition-all font-medium text-slate-800"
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
                    className="w-full mt-5 flex items-center justify-center gap-2 bg-[#009B4D] hover:bg-[#008040] text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-[#009B4D]/20 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? "Envoi du code..." : "Suivant"} <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {/* Section Se connecter au-dessous */}
                <div className="mt-6 pt-5 border-t border-slate-100 text-center">
                  <p className="text-xs text-slate-500">
                    Vous avez déjà un compte ?{" "}
                    <button
                      type="button"
                      onClick={() => handleViewChange('login')}
                      className="text-[#00599C] font-bold hover:underline ml-1"
                    >
                      Se connecter
                    </button>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
