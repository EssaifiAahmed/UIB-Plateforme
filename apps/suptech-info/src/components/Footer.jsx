import { Link } from 'react-router-dom';
import { GraduationCap, Mail, Phone, MapPin, Facebook, Instagram, Linkedin, Youtube, Twitter } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchSiteConfig } from '../lib/api';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  const { data: config, isLoading } = useQuery({
    queryKey: ['site-config'],
    queryFn: fetchSiteConfig
  });

  const getSocialIcon = (platform) => {
    switch(platform) {
      case 'facebook': return Facebook;
      case 'instagram': return Instagram;
      case 'linkedin': return Linkedin;
      case 'twitter': return Twitter;
      default: return null;
    }
  };

  const quickLinks = [
    { name: 'Classes Préparatoires', path: '/formations/classes-preparatoires' },
    { name: 'Cycle Ingénieur', path: '/formations/genie-informatique-si' },
    { name: 'Cycle Licence', path: '/formations/licence-transformation-digitale-ia' },
    { name: 'Cycle Master', path: '/formations/master-ia-data-science' },
  ];

  const aboutLinks = [
    { name: 'À Propos', path: '/a-propos' },
    { name: 'Vie Étudiante', path: '/vie-etudiante' },
    { name: 'Actualités', path: '/actualites' },
    { name: 'Contact', path: '/contact' },
  ];

  const socialLinks = config?.footer?.socialLinks?.map((social) => ({
    icon: getSocialIcon(social.platform) || Facebook,
    href: social.url,
    label: social.platform
  })) || [];

  return (
    <footer className="relative bg-surface-950 text-white overflow-hidden" id="footer">
      <div className="absolute inset-0 bg-hero-pattern opacity-30" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-500/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent-500/5 rounded-full blur-3xl" />

      <div className="relative">
        {/* Main footer */}
        <div className="container-custom section-padding py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-8">
            {/* Brand */}
            <div className="lg:col-span-1">
              <Link to="/" className="inline-block mb-6">
                <img src="/info-logo.png" alt="SupTech Info Logo" className="h-14 lg:h-16" />
              </Link>
              <p className="text-surface-400 text-sm leading-relaxed mb-6">
                École Supérieure des Sciences Informatiques et des Technologies Digitales.
                L'excellence académique pour les leaders de demain.
              </p>
              <div className="flex gap-3">
                {socialLinks.map((social) => (
                  <a key={social.label} href={social.href} aria-label={social.label}
                    className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-primary-500 hover:border-primary-500 transition-all duration-300">
                    <social.icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>

            {/* Formations */}
            <div>
              <h3 className="font-display font-bold text-sm uppercase tracking-wider mb-6 text-accent-500">Formations</h3>
              <ul className="space-y-3">
                {quickLinks.map((link) => (
                  <li key={link.name}>
                    <Link to={link.path} className="text-surface-400 hover:text-white text-sm transition-colors duration-300 flex items-center gap-2 group">
                      <span className="w-1.5 h-1.5 rounded-full bg-surface-600 group-hover:bg-accent-500 transition-colors duration-300" />
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Navigation */}
            <div>
              <h3 className="font-display font-bold text-sm uppercase tracking-wider mb-6 text-accent-500">Navigation</h3>
              <ul className="space-y-3">
                {aboutLinks.map((link) => (
                  <li key={link.name}>
                    <Link to={link.path} className="text-surface-400 hover:text-white text-sm transition-colors duration-300 flex items-center gap-2 group">
                      <span className="w-1.5 h-1.5 rounded-full bg-surface-600 group-hover:bg-accent-500 transition-colors duration-300" />
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h3 className="font-display font-bold text-sm uppercase tracking-wider mb-6 text-accent-500">Contact Rapide</h3>
              <ul className="space-y-4">
                <li>
                  <a href={`mailto:${config?.footer?.email || 'contact@suptechsciencesinformatiques.ma'}`} className="flex items-start gap-3 text-surface-400 hover:text-white transition-colors duration-300 group">
                    <Mail className="w-5 h-5 mt-0.5 text-surface-500 group-hover:text-accent-500 transition-colors" />
                    <span className="text-sm">{config?.footer?.email || 'contact@suptechsciencesinformatiques.ma'}</span>
                  </a>
                </li>
                <li>
                  <a href={`tel:${config?.footer?.phone || '+212666405885'}`} className="flex items-start gap-3 text-surface-400 hover:text-white transition-colors duration-300 group">
                    <Phone className="w-5 h-5 mt-0.5 text-surface-500 group-hover:text-accent-500 transition-colors" />
                    <span className="text-sm">{config?.footer?.phone || '+212 666 40 58 85'}</span>
                  </a>
                </li>
                <li>
                  <div className="flex items-start gap-3 text-surface-400">
                    <MapPin className="w-5 h-5 mt-0.5 text-surface-500 flex-shrink-0" />
                    <span className="text-sm whitespace-pre-wrap">{config?.footer?.address || 'SUPTECH SANTÉ, Casablanca, Maroc'}</span>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10">
          <div className="container-custom section-padding py-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-surface-500 text-sm">
                © {currentYear} SupTech Sciences Informatiques. Tous droits réservés.
              </p>
              <p className="text-surface-600 text-xs">
                Fondation de Recherche de Développement et d'Innovation en Sciences et Ingénierie
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
