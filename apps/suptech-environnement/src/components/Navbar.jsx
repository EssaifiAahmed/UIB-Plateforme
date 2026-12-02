import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ChevronDown, ChevronRight, Leaf, ArrowLeft, ExternalLink } from 'lucide-react';
import { navLinks } from '../data/programs';
import { useQuery } from '@tanstack/react-query';
import { fetchSiteConfig } from '../lib/api';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [activeSubmenu, setActiveSubmenu] = useState(null);
  const dropdownRef = useRef(null);
  const location = useLocation();

  const { data: config } = useQuery({
    queryKey: ['site-config'],
    queryFn: fetchSiteConfig
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); setActiveDropdown(null); setActiveSubmenu(null); }, [location]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) { setActiveDropdown(null); setActiveSubmenu(null); }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDropdownToggle = (name) => {
    if (activeDropdown === name) { setActiveDropdown(null); setActiveSubmenu(null); }
    else { setActiveDropdown(name); setActiveSubmenu(null); }
  };

  const showAnnouncement = config?.announcementBar?.show && config.announcementBar.text;

  return (
    <>
      {showAnnouncement && (
        <div className="fixed inset-x-0 top-0 z-50 bg-primary-600 text-white text-xs sm:text-sm font-medium py-2 px-4 text-center flex items-center justify-center gap-2">
          <span>{config.announcementBar.text}</span>
          {config.announcementBar.linkUrl && (
            <a href={config.announcementBar.linkUrl} className="underline hover:text-primary-100 flex items-center gap-1 font-bold">
              {config.announcementBar.linkText || 'En savoir plus'}
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}
      <header className={`fixed ${showAnnouncement ? 'top-[36px]' : 'top-0'} left-0 right-0 z-40 transition-all duration-500 ${scrolled ? 'bg-white/95 backdrop-blur-xl shadow-nav py-2' : 'bg-transparent py-4'}`}>
        <div className="container-custom section-padding">
        <nav className="flex items-center justify-between" ref={dropdownRef}>
          <Link to="/" className="flex items-center" id="nav-logo">
            <img 
              src="/envi-logo.png" 
              alt="SupTech Environnement Logo" 
              className={`transition-all duration-300 ${scrolled ? 'h-10 lg:h-12' : 'h-12 lg:h-14'}`}
            />
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <div key={link.name} className="relative">
                {link.submenu ? (
                  <button onClick={() => handleDropdownToggle(link.name)} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${scrolled ? 'text-surface-700 hover:text-primary-600 hover:bg-primary-50' : 'text-white/90 hover:text-white hover:bg-white/10'} ${activeDropdown === link.name ? (scrolled ? 'bg-primary-50 text-primary-600' : 'bg-white/10 text-white') : ''}`}>
                    {link.name}
                    <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${activeDropdown === link.name ? 'rotate-180' : ''}`} />
                  </button>
                ) : link.href ? (
                  <a href={link.href} className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${scrolled ? 'text-surface-700 hover:text-primary-600 hover:bg-primary-50' : 'text-white/90 hover:text-white hover:bg-white/10'}`}>
                    {link.name}
                  </a>
                ) : (
                  <Link to={link.path} className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${location.pathname === link.path ? (scrolled ? 'bg-primary-50 text-primary-600' : 'bg-white/15 text-white') : (scrolled ? 'text-surface-700 hover:text-primary-600 hover:bg-primary-50' : 'text-white/90 hover:text-white hover:bg-white/10')}`}>
                    {link.name}
                  </Link>
                )}
                <AnimatePresence>
                  {link.submenu && activeDropdown === link.name && (
                    <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }} transition={{ duration: 0.2 }} className="absolute top-full left-0 mt-2 bg-white rounded-2xl shadow-premium border border-surface-100 overflow-hidden" style={{ width: activeSubmenu ? '340px' : '280px' }}>
                      <AnimatePresence mode="wait">
                        {!activeSubmenu ? (
                          <motion.div key="l1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="p-2">
                            {link.submenu.map((group) => (
                              <button key={group.name} onClick={() => setActiveSubmenu(group.name)} className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-left hover:bg-primary-50 transition-all duration-200 group">
                                <div><p className="text-sm font-semibold text-surface-800 group-hover:text-primary-600">{group.name}</p><p className="text-xs text-surface-400 mt-0.5">{group.items.length} filières</p></div>
                                <ChevronRight className="w-4 h-4 text-surface-400 group-hover:text-primary-500" />
                              </button>
                            ))}
                          </motion.div>
                        ) : (
                          <motion.div key="l2" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="p-2 max-h-80 overflow-y-auto">
                            <button onClick={() => setActiveSubmenu(null)} className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl hover:bg-surface-50 transition-all mb-1">
                              <ArrowLeft className="w-4 h-4 text-surface-400" /><span className="text-xs font-semibold text-surface-500 uppercase tracking-wider">Retour</span>
                            </button>
                            <p className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-primary-500">{activeSubmenu}</p>
                            {link.submenu.find((g) => g.name === activeSubmenu)?.items.map((item) => (
                              <Link key={item.path + item.name} to={item.path} className="block px-4 py-2.5 text-sm text-surface-700 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-all">{item.name}</Link>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>

          <button onClick={() => setMobileOpen(!mobileOpen)} className={`lg:hidden p-2.5 rounded-xl transition-all ${scrolled ? 'text-surface-700 hover:bg-surface-100' : 'text-white hover:bg-white/10'}`} aria-label="Menu">
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </nav>
      </div>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="lg:hidden bg-white border-t border-surface-100 shadow-premium overflow-hidden">
            <div className="container-custom section-padding py-4 space-y-1">
              {navLinks.map((link) => (
                <div key={link.name}>
                  {link.submenu ? (
                    <>
                      <button onClick={() => handleDropdownToggle(link.name)} className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-surface-700 hover:text-primary-600 hover:bg-primary-50 rounded-xl">
                        {link.name}<ChevronDown className={`w-4 h-4 transition-transform ${activeDropdown === link.name ? 'rotate-180' : ''}`} />
                      </button>
                      <AnimatePresence>
                        {activeDropdown === link.name && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="pl-4 space-y-1 overflow-hidden">
                            {!activeSubmenu ? link.submenu.map((group) => (
                              <button key={group.name} onClick={() => setActiveSubmenu(group.name)} className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-surface-600 hover:text-primary-600 hover:bg-primary-50 rounded-xl">
                                {group.name}<ChevronRight className="w-4 h-4 text-surface-400" />
                              </button>
                            )) : (
                              <>
                                <button onClick={() => setActiveSubmenu(null)} className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-surface-500 uppercase hover:bg-surface-50 rounded-xl">
                                  <ArrowLeft className="w-3.5 h-3.5" /> Retour
                                </button>
                                {link.submenu.find((g) => g.name === activeSubmenu)?.items.map((item) => (
                                  <Link key={item.path + item.name} to={item.path} className="block px-4 py-2.5 text-sm text-surface-600 hover:text-primary-600 hover:bg-primary-50 rounded-xl">{item.name}</Link>
                                ))}
                              </>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  ) : link.href ? (
                    <a href={link.href} className="block px-4 py-3 text-sm font-medium text-surface-700 hover:text-primary-600 hover:bg-primary-50 rounded-xl">
                      {link.name}
                    </a>
                  ) : (
                    <Link to={link.path} className={`block px-4 py-3 text-sm font-medium rounded-xl ${location.pathname === link.path ? 'bg-primary-50 text-primary-600' : 'text-surface-700 hover:text-primary-600 hover:bg-primary-50'}`}>{link.name}</Link>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
    </>
  );
}
