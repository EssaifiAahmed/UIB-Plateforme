import React, { useEffect, useState } from 'react';
import { Lock, ArrowRight, Mail, Eye, EyeOff } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth, Role } from '../context/AuthContext';
import styles from './SignIn.module.css';

const SignIn: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const rememberedEmail = localStorage.getItem('remembered_login_email');
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const mail = email.toLowerCase();

    try {
      // 1. Try to login via real backend API
      const response = await api.login(email, password);
      login(response.access_token, response.user, rememberMe);
      if (rememberMe) {
        localStorage.setItem('remembered_login_email', mail);
      } else {
        localStorage.removeItem('remembered_login_email');
      }

      const roles = response.user.roles;
      if (roles.includes(Role.SUPER_ADMIN)) {
        navigate('/super-admin/dashboard');
      } else if (roles.includes(Role.PRESIDENT)) {
        navigate('/president/dashboard');
      } else if (roles.includes(Role.DIRECTEUR_PEDAGOGIQUE)) {
        navigate('/dp/dashboard');
      } else if (roles.includes(Role.ETUDIANT)) {
        navigate('/student/profile');
      } else if (roles.includes(Role.PROFESSEUR)) {
        navigate('/teacher/dashboard');
      } else if (roles.includes(Role.AGENT_FINANCE)) {
        navigate('/finance/dashboard');
      } else if (roles.includes(Role.AGENT_SCOLARITE)) {
        navigate('/scolarite/dashboard');
      } else {
        navigate('/');
      }
    } catch (err: any) {
      console.error('Login failed:', err);
      setError(err.message || 'Identifiants invalides ou serveur hors ligne');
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
        <div className={styles.header}>
          <h1 className={styles.title}>Sign In</h1>
          <p className={styles.subtitle}>Access your university portal</p>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <div className={styles.errorMessage}>{error}</div>}
          
          <div className={styles.formGroup}>
            <label htmlFor="email" className={styles.label}>
              Email address
            </label>
            <div className={styles.inputWrapper}>
              <Mail size={20} className={styles.icon} />
              <input
                id="email"
                type="email"
                className={styles.input}
                placeholder="votre.email@domaine.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password" className={styles.label}>
              Password
            </label>
            <div className={styles.inputWrapper}>
              <Lock size={20} className={styles.icon} />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className={styles.input}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button 
                type="button" 
                className={styles.eyeBtn}
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <div className={styles.optionsRow}>
            <label className={styles.rememberMe}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember me
            </label>
            
            <Link 
              to="/forgot-password" 
              className={styles.forgotPassword}
            >
              Mot de passe oublié ?
            </Link>
          </div>

          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? 'Connexion...' : 'Connexion'} <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default SignIn;
