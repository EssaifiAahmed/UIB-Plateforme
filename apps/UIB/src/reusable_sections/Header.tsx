import { Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Menu, ChevronDown, MapPin, ExternalLink, ArrowRight, Search, User, LogOut, Mail } from "lucide-react";
import { useQuery } from '@tanstack/react-query';
import { fetchSiteConfig } from '../lib/api';
import { toast } from "sonner";
import { useAdmissionStore } from "@/features/admission/store/useAdmissionStore";
import uibLogo from "@/assets/uib-logo.png";

const staticNavLinks = [
    { label: 'Accueil', href: '/' },
    {
        label: 'Université',
        href: '#',
        children: [
            { label: 'Présentation', href: '/universite/presentation' },
            { label: 'Mot du Président', href: '/universite/mot-du-president' },
            { label: 'Organigramme', href: '/universite/organigramme' },
            { label: "L'UIB en chiffres", href: '/universite/chiffres' },
            { label: 'Galerie', href: '/universite/galerie' }
        ]
    },
    { label: 'Campus', href: '/campus' },
    { label: 'Vie Étudiante', href: '/vie-estudiantine' },
    { label: 'Formations', href: '/recherche' },
    {
        label: 'News',
        href: '#',
        children: [
            { label: 'Actualités', href: '/actualites' },
            { label: 'Avis Importants', href: '/avis-importants' },
            { label: 'Contactez-nous', href: '/contact' }
        ]
    },
    { label: 'Inscription', href: '/inscription' },
];

const getJwtExpiryTimestamp = (jwt: string) => {
    try {
        const payload = JSON.parse(atob(jwt.split('.')[1] || ""));
        return typeof payload.exp === "number" ? payload.exp * 1000 : null;
    } catch {
        return null;
    }
};

function NavMenuContent() {
    const [mobileOpen, setMobileOpen] = useState(false);
    const location = useLocation();
    const clearAdmissionSession = useAdmissionStore((state) => state.clearSession);
    const flushAdmissionDraftToBackend = useAdmissionStore((state) => state.flushDraftToBackend);

    // État d'authentification réactif et dynamique
    const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem("is_logged_in") === "true" && !!localStorage.getItem("access_token"));
    const [userEmail, setUserEmail] = useState(() => localStorage.getItem("logged_user_email") || "");
    const [userName, setUserName] = useState(() => localStorage.getItem("logged_user_name") || "");

    useEffect(() => {
        const checkAuth = () => {
            setIsLoggedIn(localStorage.getItem("is_logged_in") === "true" && !!localStorage.getItem("access_token"));
            setUserEmail(localStorage.getItem("logged_user_email") || "");
            setUserName(localStorage.getItem("logged_user_name") || "");
        };

        window.addEventListener("storage", checkAuth);
        window.addEventListener("auth-change", checkAuth);

        return () => {
            window.removeEventListener("storage", checkAuth);
            window.removeEventListener("auth-change", checkAuth);
        };
    }, []);

    const handleLogout = async () => {
        await flushAdmissionDraftToBackend();
        localStorage.removeItem("is_logged_in");
        localStorage.removeItem("access_token");
        localStorage.removeItem("logged_user_email");
        localStorage.removeItem("logged_user_name");
        localStorage.removeItem("logged_user_phone");
        localStorage.removeItem("logged_user_roles");
        localStorage.removeItem("logged_user_compte_id");
        localStorage.removeItem("logged_user_personne_id");
        localStorage.removeItem("logged_user_role_principal");
        clearAdmissionSession();
        window.dispatchEvent(new Event("auth-change"));
        toast.success("Déconnexion réussie !");
        window.location.replace("/login-register");
    };

    useEffect(() => {
        if (!isLoggedIn) return;

        const token = localStorage.getItem("access_token");
        if (!token) return;

        const expiry = getJwtExpiryTimestamp(token);
        if (expiry === null) return;

        const delay = expiry - Date.now();
        if (delay <= 0) {
            void handleLogout();
            return;
        }

        const timeout = window.setTimeout(() => void handleLogout(), delay);
        return () => window.clearTimeout(timeout);
    }, [isLoggedIn, flushAdmissionDraftToBackend]);

    return (
        <nav className="w-full flex flex-row items-center justify-between px-8 py-4 bg-[#fcfcfd]">
            {/* Left Group: Logo + Nav */}
            <div className="flex items-center gap-32">
                <Link to="/" className="flex flex-row items-center flex-shrink-0">
                    <img
                        src={uibLogo}
                        alt="UIB Logo"
                        className="h-11 w-auto object-contain"
                        onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.parentElement!.insertAdjacentHTML('beforeend', '<span class="text-2xl font-bold text-[#00599C]">UIB</span>');
                        }}
                    />
                </Link>

                {/* Desktop Navigation - Shifted towards center */}
                <div className="hidden md:flex flex-row items-center gap-10 ml-20">
                    {staticNavLinks.map((item) => {
                        const isActive = location.pathname === item.href;
                        return (
                            <div key={item.label} className="group relative py-2">
                                <Link
                                    to={item.href}
                                    className={`flex flex-row items-center gap-1 text-base font-semibold transition-all duration-200 ${
                                        isActive ? 'text-[#00599C] relative after:content-[""] after:absolute after:bottom-[-20px] after:left-0 after:w-full after:h-[3px] after:bg-[#00599C]' : 'text-slate-500 hover:text-[#00599C]'
                                    }`}
                                >
                                    {item.label}
                                    {item.children && <ChevronDown size={14} className="group-hover:rotate-180 transition-transform text-slate-400" />}
                                </Link>

                                {item.children && (
                                    <div className="absolute top-full left-0 mt-4 w-56 bg-white border border-slate-100 rounded-2xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50 transform origin-top translate-y-2 group-hover:translate-y-0">
                                        <div className="p-2">
                                            {item.children.map((sub) => (
                                                <Link
                                                    key={sub.label}
                                                    to={sub.href}
                                                    className="block px-4 py-2.5 text-sm font-medium text-slate-600 rounded-xl hover:bg-slate-50 hover:text-[#009B4D] transition-colors"
                                                >
                                                    {sub.label}
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Right: Connection / Profile Dropdown */}
            <div className="flex items-center gap-4">

                {/* Desktop Connection / Profile Dropdown */}
                <div className="hidden md:block">
                    {isLoggedIn ? (
                        <div className="group relative">
                            <button
                                className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-[#00599C] bg-white text-[#00599C] hover:bg-[#00599C] hover:text-white transition-all shadow-md focus:outline-none"
                                aria-label="Mon Profil"
                            >
                                <User size={18} />
                            </button>

                            <div className="absolute right-0 top-full pt-4 w-64 origin-top-right scale-95 opacity-0 transition-all group-hover:scale-100 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto z-50">
                                <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white p-4 shadow-2xl space-y-3 animate-in fade-in zoom-in-95 duration-200">
                                    <div className="border-b border-slate-100 pb-3">
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Connecté en tant que</p>
                                        {userName && (
                                            <p className="text-sm font-bold text-slate-800 truncate mt-1" title={userName}>
                                                {userName}
                                            </p>
                                        )}
                                        <p className="text-xs font-semibold text-slate-800 truncate mt-1 flex items-center gap-1.5" title={userEmail}>
                                            <Mail size={12} className="text-slate-400" />
                                            {userEmail}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <Link
                                            to="/suivi-candidature"
                                            className="flex items-center gap-2 rounded-xl p-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#00599C] transition-colors"
                                        >
                                            Mon dossier
                                        </Link>
                                        <button
                                            onClick={handleLogout}
                                            className="w-full flex items-center gap-2 rounded-xl p-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors text-left"
                                        >
                                            <LogOut size={14} />
                                            Se déconnecter
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <Link
                            to="/login-register"
                            className="flex items-center gap-2 rounded-full border-2 border-[#00599C] px-6 py-2 text-sm font-bold text-[#00599C] transition-all hover:bg-[#00599C] hover:text-white"
                        >
                            Se connecter
                        </Link>
                    )}
                </div>

                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                    <SheetTrigger asChild>
                        <button
                            className="md:hidden p-2 text-slate-900 hover:text-[#00599C] transition-colors"
                            aria-label="Menu"
                        >
                            <Menu size={24} />
                        </button>
                    </SheetTrigger>
                    <SheetContent side="right" className="w-72">
                        <SheetHeader>
                            <SheetTitle>Menu</SheetTitle>
                        </SheetHeader>
                        <div className="flex flex-col gap-4 mt-6">
                            {staticNavLinks.map((item) => (
                                <Link
                                    key={item.label}
                                    to={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    className="text-base font-medium py-2 border-b border-slate-100 hover:text-[#00599C] transition-colors"
                                >
                                    {item.label}
                                </Link>
                            ))}

                            {/* Mobile Connection / Profile */}
                            <div className="mt-4 pt-4 border-t border-slate-100">
                                {isLoggedIn ? (
                                    <div className="space-y-4">
                                        <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Connecté</p>
                                            {userName && (
                                                <p className="text-sm font-bold text-slate-800 truncate mt-1" title={userName}>
                                                    {userName}
                                                </p>
                                            )}
                                            <p className="text-xs font-semibold text-slate-800 truncate mt-1 flex items-center gap-1.5" title={userEmail}>
                                                <Mail size={12} className="text-slate-400 animate-pulse" />
                                                {userEmail}
                                            </p>
                                        </div>
                                        <Link
                                            to="/suivi-candidature"
                                            onClick={() => setMobileOpen(false)}
                                            className="block text-center text-sm font-bold text-[#00599C] hover:underline py-2"
                                        >
                                            Mon dossier
                                        </Link>
                                        <button
                                            onClick={() => {
                                                handleLogout();
                                                setMobileOpen(false);
                                            }}
                                            className="w-full flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 text-red-600 py-3 text-sm font-bold hover:bg-red-100 transition-all"
                                        >
                                            <LogOut size={16} />
                                            Se déconnecter
                                        </button>
                                    </div>
                                ) : (
                                    <Link
                                        to="/login-register"
                                        onClick={() => setMobileOpen(false)}
                                        className="flex items-center justify-center gap-2 rounded-full border-2 border-[#00599C] py-3 text-sm font-bold text-[#00599C] transition-all hover:bg-[#00599C] hover:text-white"
                                    >
                                        Se connecter
                                    </Link>
                                )}
                            </div>
                        </div>
                    </SheetContent>
                </Sheet>
            </div>
        </nav>
    );
}

export default function Header() {
    const { data: config } = useQuery({
        queryKey: ['site-config'],
        queryFn: fetchSiteConfig
    });

    const showAnnouncement = config?.announcementBar?.show && config.announcementBar.text;

    return (
        <>
        {showAnnouncement && (
            <div className="fixed inset-x-0 top-0 bg-[#00599C] text-white text-xs sm:text-sm font-medium py-2 px-4 text-center z-[601] flex items-center justify-center gap-2">
                <span>{config.announcementBar.text}</span>
                {config.announcementBar.linkUrl && (
                    <a href={config.announcementBar.linkUrl} className="underline hover:text-blue-200 flex items-center gap-1 font-bold">
                        {config.announcementBar.linkText || 'En savoir plus'}
                        <ExternalLink size={14} />
                    </a>
                )}
            </div>
        )}
        <header
            id="header"
            className="left-0 w-full"
            style={{
                background: "linear-gradient(to right, #ffffff, #f7fafc, #ffffff)",
                position: "sticky",
                top: showAnnouncement ? 36 : 0,
                zIndex: 600,
                boxShadow: "0 4px 15px rgba(0, 0, 0, 0.04)",
                borderBottom: "2px solid #00599C",
                marginTop: showAnnouncement ? 36 : 0,
            }}
        >
            <NavMenuContent />
        </header>
        </>
    );
}
