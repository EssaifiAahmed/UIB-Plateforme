import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Facebook, Instagram, Linkedin, Twitter, Youtube, ExternalLink } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchSiteConfig } from '../lib/api';
import uibLogo from "@/assets/uib-logo.png";

const getSocialIcon = (platform: string) => {
    switch(platform) {
        case 'facebook': return <Facebook size={18} />;
        case 'instagram': return <Instagram size={18} />;
        case 'linkedin': return <Linkedin size={18} />;
        case 'twitter': return <Twitter size={18} />;
        case 'youtube': return <Youtube size={18} />;
        default: return <ExternalLink size={18} />;
    }
};

export default function Footer() {
    const { data: config } = useQuery({
        queryKey: ['site-config'],
        queryFn: fetchSiteConfig
    });
    const emails = ['contact@uib.ma', 'contact.uib@gmail.com'];

    return (
        <footer className="bg-white text-gray-900 pt-16 pb-8 font-sans">
            <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-16">
                    {/* Brand Section */}
                    <div className="flex flex-col gap-6">
                        <img 
                            src={uibLogo}
                            alt="UIB Logo" 
                            className="h-10 w-auto object-contain self-start"
                            onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                e.currentTarget.parentElement!.insertAdjacentHTML('beforeend', '<span class="text-2xl font-bold text-[#00599C]">UIB</span>');
                            }}
                        />
                        <p className="text-gray-600 text-sm leading-relaxed max-w-xs">
                            Une institution engagée dans l'excellence académique, l'innovation technologique et la recherche scientifique. Formant les leaders de demain pour relever les défis de notre époque.
                        </p>
                        <div className="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-full w-fit text-xs text-gray-500 hover:bg-gray-50 transition-colors cursor-pointer">
                            <span dangerouslySetInnerHTML={{ __html: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>` }} />
                            Membre du réseau FRDISI
                        </div>
                        
                        {/* Social Links */}
                        <div className="flex items-center gap-4 mt-2">
                            {config?.footer?.socialLinks?.map((social: any, i: number) => (
                                <a 
                                    key={i} 
                                    href={social.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-[#00599C] hover:text-white transition-all"
                                    aria-label={social.platform}
                                >
                                    {getSocialIcon(social.platform)}
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Quick Links Section */}
                    <div className="flex flex-col gap-6">
                        <h4 className="text-sm font-bold tracking-widest uppercase text-[#00599C]">Liens Rapides</h4>
                        <ul className="flex flex-col gap-4">
                            <li><Link to="/" className="text-gray-600 hover:text-[#00599C] text-sm transition-colors">Accueil</Link></li>
                            <li className="group">
                                <Link to="#" className="text-[#009B4D] flex items-center gap-2 text-sm hover:underline transition-colors font-medium">
                                    <span>→</span> Université
                                    <span className="text-[10px] group-hover:rotate-180 transition-transform duration-300">▼</span>
                                </Link>
                                <ul className="max-h-0 overflow-hidden opacity-0 group-hover:max-h-60 group-hover:opacity-100 transition-all duration-500 pl-6 space-y-3 mt-2 border-l border-gray-100 ml-1">
                                    <li><Link to="/universite/presentation" className="text-gray-500 hover:text-[#00599C] text-xs transition-colors flex items-center gap-2"><div className="w-1 h-1 rounded-full bg-gray-300" /> Présentation</Link></li>
                                    <li><Link to="/universite/mot-du-president" className="text-gray-500 hover:text-[#00599C] text-xs transition-colors flex items-center gap-2"><div className="w-1 h-1 rounded-full bg-gray-300" /> Mot du Président</Link></li>
                                    <li><Link to="/universite/organigramme" className="text-gray-500 hover:text-[#00599C] text-xs transition-colors flex items-center gap-2"><div className="w-1 h-1 rounded-full bg-gray-300" /> Organigramme</Link></li>
                                    <li><Link to="/universite/chiffres" className="text-gray-500 hover:text-[#00599C] text-xs transition-colors flex items-center gap-2"><div className="w-1 h-1 rounded-full bg-gray-300" /> L'UIB en chiffres</Link></li>
                                    <li><Link to="/universite/galerie" className="text-gray-500 hover:text-[#00599C] text-xs transition-colors flex items-center gap-2"><div className="w-1 h-1 rounded-full bg-gray-300" /> Galerie</Link></li>
                                </ul>
                            </li>
                            <li><Link to="/campus" className="text-gray-600 hover:text-[#00599C] text-sm transition-colors">Nos Campus</Link></li>
                            <li><Link to="/actualites" className="text-gray-600 hover:text-[#00599C] text-sm transition-colors">Actualités</Link></li>
                            <li><Link to="/vie-estudiantine" className="text-gray-600 hover:text-[#00599C] text-sm transition-colors">Vie Étudiante</Link></li>
                        </ul>
                    </div>

                    {/* Contact Section */}
                    <div className="flex flex-col gap-6">
                        <h4 className="text-sm font-bold tracking-widest uppercase text-[#00599C]">Contact</h4>
                        <ul className="flex flex-col gap-6">
                            <li className="flex items-start gap-3">
                                <MapPin className="text-[#009B4D] shrink-0 mt-1" size={18} />
                                <a 
                                    href="https://maps.google.com/?q=Suptech+Santé,+MH6V+RGJ,+Mohammedia" 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="text-sm text-gray-600 hover:text-[#00599C] transition-colors whitespace-pre-wrap"
                                >
                                    {config?.footer?.address || 'MH6V+RGJ, Mohammédia, Maroc'}
                                </a>
                            </li>
                            <li className="flex items-center gap-3">
                                <Phone className="text-[#009B4D] shrink-0" size={18} />
                                <span className="text-sm text-gray-600">{config?.footer?.phone || '+212 (0) 5 00 00 00 00'}</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <Mail className="text-[#009B4D] shrink-0" size={18} />
                                <div className="flex flex-col gap-1">
                                    {emails.map((email) => (
                                        <a key={email} href={`mailto:${email}`} className="text-sm text-gray-600 hover:text-[#00599C] transition-colors">
                                            {email}
                                        </a>
                                    ))}
                                </div>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Copyright & Legal Section */}
                <div className="flex flex-col md:flex-row justify-between items-center pt-8 mt-8 gap-4">
                    <p className="text-gray-400 text-xs">
                        © 2026 Université Internationale Bleu. Tous droits réservés.
                    </p>
                    <div className="flex items-center gap-6">
                        <Link to="#" className="text-gray-400 hover:text-[#00599C] transition-colors text-xs">Mentions légales</Link>
                        <Link to="#" className="text-gray-400 hover:text-[#00599C] transition-colors text-xs">Politique de confidentialité</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
