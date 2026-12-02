import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import styles from './SignIn.module.css';

type Step = 'email' | 'reset' | 'success';

const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [devOtp, setDevOtp] = useState('');

  const normalizedEmail = email.trim().toLowerCase();

  const requestOtp = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!normalizedEmail) {
      setError('Veuillez saisir votre adresse email.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setMessage('');
      const response = await api.requestPasswordReset(normalizedEmail);
      setDevOtp(response.dev_otp || '');
      setMessage(
        response.sent_to && response.sent_to !== normalizedEmail
          ? `Le code a été envoyé à ${response.sent_to}.`
          : 'Si ce compte existe, un code OTP vient de lui être envoyé.',
      );
      setStep('reset');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Impossible d'envoyer le code.");
    } finally {
      setLoading(false);
    }
  };

  const submitNewPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(otp)) {
      setError('Le code OTP doit contenir exactement 6 chiffres.');
      return;
    }
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    try {
      setLoading(true);
      await api.resetPassword(normalizedEmail, otp, password);
      setStep('success');
      setTimeout(() => navigate('/login'), 1200);
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'Code invalide ou expiré.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.pageContainer}>
      <div className={styles.logoContainer}>
        <img src="/uib.png" alt="UIB Logo" className={styles.logo} />
      </div>

      <div className={styles.card}>
        {step === 'success' ? (
          <div className={styles.resetState}>
            <span className={`${styles.resetIcon} ${styles.resetIconSuccess}`}><CheckCircle2 size={32} /></span>
            <h1 className={styles.title}>Mot de passe modifié</h1>
            <p className={styles.subtitle}>Votre nouveau mot de passe est actif. Redirection vers la connexion...</p>
          </div>
        ) : step === 'email' ? (
          <>
            <div className={styles.header}>
              <span className={styles.resetIcon}><Mail size={25} /></span>
              <h1 className={styles.title}>Mot de passe oublié</h1>
              <p className={styles.subtitle}>Saisissez l'adresse email de votre compte pour recevoir un code OTP.</p>
            </div>

            <form onSubmit={requestOtp}>
              {error && <div className={styles.errorMessage}>{error}</div>}
              <div className={styles.formGroup}>
                <label htmlFor="reset-email" className={styles.label}>Adresse email</label>
                <div className={styles.inputWrapper}>
                  <Mail size={20} className={styles.icon} />
                  <input
                    id="reset-email"
                    type="email"
                    className={styles.input}
                    placeholder="votre.email@domaine.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>
              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? <><Loader2 size={18} className={styles.spin} /> Envoi...</> : <>Recevoir le code <ArrowRight size={18} /></>}
              </button>
            </form>
          </>
        ) : (
          <>
            <div className={styles.header}>
              <span className={styles.resetIcon}><ShieldCheck size={25} /></span>
              <h1 className={styles.title}>Nouveau mot de passe</h1>
              <p className={styles.subtitle}>Saisissez le code envoyé à <strong>{normalizedEmail}</strong>.</p>
            </div>

            {message && <div className={styles.successMessage}>{message}</div>}
            {devOtp && <div className={styles.devOtp}>Code de développement : <strong>{devOtp}</strong></div>}
            {error && <div className={styles.errorMessage}>{error}</div>}

            <form onSubmit={submitNewPassword}>
              <div className={styles.formGroup}>
                <label htmlFor="reset-otp" className={styles.label}>Code OTP</label>
                <div className={styles.inputWrapper}>
                  <ShieldCheck size={20} className={styles.icon} />
                  <input
                    id="reset-otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    className={`${styles.input} ${styles.otpInput}`}
                    placeholder="123456"
                    value={otp}
                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
                    required
                  />
                </div>
              </div>

              <PasswordField id="new-password" label="Nouveau mot de passe" value={password} onChange={setPassword} visible={showPassword} onToggle={() => setShowPassword((current) => !current)} />
              <PasswordField id="confirm-password" label="Confirmer le mot de passe" value={confirmPassword} onChange={setConfirmPassword} visible={showConfirmPassword} onToggle={() => setShowConfirmPassword((current) => !current)} />

              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? <><Loader2 size={18} className={styles.spin} /> Validation...</> : <>Modifier le mot de passe <ArrowRight size={18} /></>}
              </button>

              <div className={styles.resetActions}>
                <button type="button" className={styles.textButton} onClick={() => requestOtp()} disabled={loading}>Renvoyer le code</button>
                <button type="button" className={styles.textButton} onClick={() => { setStep('email'); setError(''); setMessage(''); }}>Changer d'adresse</button>
              </div>
            </form>
          </>
        )}

        {step !== 'success' && (
          <div className={styles.backLinkRow}>
            <Link to="/login" className={styles.forgotPassword}><ArrowLeft size={16} /> Retour à la connexion</Link>
          </div>
        )}
      </div>
    </div>
  );
};

const PasswordField = ({ id, label, value, onChange, visible, onToggle }: { id: string; label: string; value: string; onChange: (value: string) => void; visible: boolean; onToggle: () => void }) => (
  <div className={styles.formGroup}>
    <label htmlFor={id} className={styles.label}>{label}</label>
    <div className={styles.inputWrapper}>
      <Lock size={20} className={styles.icon} />
      <input id={id} type={visible ? 'text' : 'password'} className={styles.input} value={value} onChange={(event) => onChange(event.target.value)} autoComplete="new-password" required />
      <button type="button" className={styles.eyeBtn} onClick={onToggle} aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
        {visible ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </div>
  </div>
);

export default ForgotPassword;
