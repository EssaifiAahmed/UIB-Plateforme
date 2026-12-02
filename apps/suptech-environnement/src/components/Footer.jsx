import { Link } from 'react-router-dom';
import { Leaf, Mail, Phone, MapPin, ExternalLink } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchSiteConfig } from '../lib/api';

export default function Footer() {
  const { data: config, isLoading } = useQuery({
    queryKey: ['site-config'],
    queryFn: fetchSiteConfig
  });

  const getSocialIcon = (platform) => {
    // lucide-react v1.14 doesn't have social media icons, using ExternalLink as fallback
    return <ExternalLink className="w-5 h-5" />;
  };

  return (
    <footer className="bg-surface-900 text-white pt-20 pb-8">
      <div className="container-custom section-padding">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div>
            <Link to="/" className="inline-block mb-6">
              <img src="/envi-logo.png" alt="SupTech Environnement Logo" className="h-14 lg:h-16" />
            </Link>
            <p className="text-sm text-white/60 leading-relaxed">École Supérieure de Technologie de l'Eau, de l'Énergie et de Développement Durable.</p>
          </div>
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider mb-6 text-primary-400">Formations</h4>
            <div className="space-y-3">
              {['Classes Préparatoires', 'Cycle Licence', 'Cycle Ingénieur', 'Cycle Master'].map((item) => (
                <Link key={item} to="/formations" className="block text-sm text-white/60 hover:text-primary-400 transition-colors">{item}</Link>
              ))}
            </div>
          </div>
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider mb-6 text-primary-400">Liens Rapides</h4>
            <div className="space-y-3">
              {[{ name: 'À Propos', path: '/a-propos' }, { name: 'Pré-inscription', href: 'http://localhost:5173/inscription' }, { name: 'Campus', path: '/campus' }, { name: 'Vie Académique', path: '/vie-academique' }, { name: 'Actualités', path: '/actualites' }, { name: 'Contact', path: '/contact' }].map((item) => (
                item.href ? (
                  <a key={item.name} href={item.href} className="block text-sm text-white/60 hover:text-primary-400 transition-colors">{item.name}</a>
                ) : (
                  <Link key={item.name} to={item.path} className="block text-sm text-white/60 hover:text-primary-400 transition-colors">{item.name}</Link>
                )
              ))}
            </div>
          </div>
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider mb-6 text-primary-400">Contact</h4>
            <div className="space-y-4">
              <div className="flex items-start gap-3"><Mail className="w-4 h-4 text-primary-400 mt-0.5 flex-shrink-0" /><p className="text-sm text-white/60">{config?.footer?.email || 'contact@suptech-environnement.ma'}</p></div>
              <div className="flex items-start gap-3"><Phone className="w-4 h-4 text-primary-400 mt-0.5 flex-shrink-0" /><p className="text-sm text-white/60">{config?.footer?.phone || '+212 5XX-XXXXXX'}</p></div>
              <div className="flex items-start gap-3"><MapPin className="w-4 h-4 text-primary-400 mt-0.5 flex-shrink-0" /><p className="text-sm text-white/60 whitespace-pre-wrap">{config?.footer?.address || 'Maroc'}</p></div>
            </div>
            
            {/* Social Links from Config */}
            {config?.footer?.socialLinks && config.footer.socialLinks.length > 0 && (
              <div className="mt-8 flex gap-4">
                {config.footer.socialLinks.map((social, i) => (
                  <a key={i} href={social.url} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/60 hover:text-primary-400 hover:bg-white/10 transition-colors">
                    {getSocialIcon(social.platform)}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="border-t border-white/10 pt-8 text-center">
          <p className="text-sm text-white/40">SUPTECH ENVIRONNEMENT ©{new Date().getFullYear()} Tous les droits sont réservés.</p>
        </div>
      </div>
    </footer>
  );
}
