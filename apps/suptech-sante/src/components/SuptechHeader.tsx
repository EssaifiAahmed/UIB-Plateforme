import { Link, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { 
  ChevronDown, 
  Menu, 
  X, 
  ArrowRight, 
  Stethoscope, 
  Info, 
  Users, 
  FileText,
  Gamepad2,
  BookOpen,
  ExternalLink
} from 'lucide-react'
import { clsx } from 'clsx'
import { useQuery } from '@tanstack/react-query'
import { fetchSiteConfig } from '../lib/api'

const navLinks = [
  { label: 'Accueil', to: '/' },
  {
    label: 'Formation',
    to: '/formation-initiale',
    dropdown: [
      { label: 'Formation Initiale', to: '/formation-initiale', icon: Stethoscope },
      { label: 'Formation Continue', to: '/formation-continue', icon: BookOpen },
    ],
  },
  { label: 'Pré-inscription', href: 'http://localhost:5173/inscription' },
  {
    label: 'Espace Étudiant',
    to: '/espace-etudiant',
    dropdown: [
      { label: 'Vie Étudiante', to: '/espace-etudiant#vie-etudiante', icon: Info },
      { label: 'Vie Associative', to: '/espace-etudiant#vie-associative', icon: Gamepad2 },
      { label: 'Documents utiles', to: '/espace-etudiant#documents-utiles', icon: FileText },
    ],
  },
  { label: 'À Propos', to: '/a-propos' },
]

export default function SuptechHeader() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  const { data: config } = useQuery({
    queryKey: ['site-config'],
    queryFn: fetchSiteConfig
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close mobile menu on route change
  useEffect(() => { setMobileOpen(false) }, [location.pathname])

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
      <header
        className={clsx(
          'fixed inset-x-0 z-40 transition-all duration-500',
          showAnnouncement ? 'top-[36px]' : 'top-0',
          scrolled ? 'glass-nav-scrolled py-3' : 'glass-nav py-5',
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6">

          {/* ── Logo ── */}
          <Link to="/" className="flex items-center gap-3 flex-shrink-0">
            <img
              src="/Suptech/logo.png"
              alt="Suptech Santé"
              className="h-11 w-auto"
            />
          </Link>

          {/* ── Desktop Nav ── */}
          <nav className="hidden items-center gap-6 lg:flex">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.to
              if (link.dropdown) {
                return (
                  <div key={link.label} className="group relative py-2">
                    <button
                      className={clsx(
                        'flex items-center gap-1 text-sm font-semibold transition-colors',
                        isActive ? 'text-primary-500' : 'text-surface-500 hover:text-primary-500',
                      )}
                    >
                      {link.label}
                      <ChevronDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-180" />
                    </button>

                    {/* Dropdown */}
                    <div className="pointer-events-none absolute left-1/2 top-full w-72 -translate-x-1/2 translate-y-2 scale-95 opacity-0 transition-all duration-200 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100">
                      <div className="overflow-hidden rounded-2xl border border-surface-100 bg-white p-2 shadow-2xl shadow-primary-900/10">
                        {link.dropdown.map((sub, idx) => {
                          if (sub.isHeader) {
                            return (
                              <div key={idx} className="px-4 py-2 mt-2 mb-1">
                                <p className="text-[10px] font-black uppercase tracking-[0.15em] text-surface-400">
                                  {sub.label}
                                </p>
                              </div>
                            )
                          }
                          const SubIcon = sub.icon || Stethoscope
                          return (
                            <a
                              key={sub.label}
                              href={sub.to}
                              className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-surface-600 transition-colors hover:bg-primary-50 hover:text-primary-600"
                            >
                              {sub.label}
                            </a>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )
              }

              if (link.href) {
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    className="text-sm font-semibold text-surface-500 transition-colors hover:text-primary-500"
                  >
                    {link.label}
                  </a>
                )
              }

              return (
                <Link
                  key={link.to}
                  to={link.to!}
                  className={clsx(
                    'text-sm font-semibold transition-colors',
                    isActive
                      ? 'border-b-2 border-primary-500 pb-0.5 text-primary-500'
                      : 'text-surface-500 hover:text-primary-500',
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>

          {/* ── CTA ── */}
          <div className="hidden items-center gap-3 lg:flex">
            <a
              href="#portail"
              className="group flex items-center gap-2 rounded-full border-2 border-primary-500 px-6 py-2.5 text-sm font-bold text-primary-500 transition-all duration-300 hover:bg-primary-500 hover:text-white hover:shadow-lg hover:shadow-primary-500/25"
            >
              Portail Étudiant
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </a>
          </div>

          {/* ── Mobile Hamburger ── */}
          <button
            id="mobile-menu-toggle"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-primary-500 transition-colors hover:bg-primary-50 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* ── Mobile Overlay ── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex flex-col bg-white pt-24 lg:hidden">
          <nav className="flex-1 overflow-y-auto flex flex-col gap-1 px-6 pb-20">
            {navLinks.map((link) => {
              if (link.dropdown) {
                return (
                  <div key={link.label} className="py-2">
                    <p className="px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-surface-400">
                      {link.label}
                    </p>
                    <div className="flex flex-col gap-1">
                      {link.dropdown.map((sub, idx) => {
                        if (sub.isHeader) {
                          return (
                            <p key={idx} className="px-4 py-3 mt-4 text-[10px] font-black uppercase tracking-[0.2em] text-primary-500 border-t border-surface-50">
                              {sub.label}
                            </p>
                          )
                        }
                        const Icon = sub.icon || Stethoscope
                        return (
                          <a
                            key={sub.label}
                            href={sub.to}
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-base font-semibold text-surface-800 transition-colors hover:bg-primary-50 hover:text-primary-500"
                          >
                            {sub.label}
                          </a>
                        )
                      })}
                    </div>
                  </div>
                )
              }
              if (link.href) {
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-4 py-3.5 text-base font-semibold text-surface-800 transition-colors hover:bg-primary-50 hover:text-primary-500"
                  >
                    {link.label}
                  </a>
                )
              }
              return (
                <Link
                  key={link.label}
                  to={link.to!}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-4 py-3.5 text-base font-semibold text-surface-800 transition-colors hover:bg-primary-50 hover:text-primary-500"
                >
                  {link.label}
                </Link>
              )
            })}
            <div className="mt-6 border-t border-surface-100 pt-6">
              <a
                href="#portail"
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary-500 px-6 py-4 text-base font-bold text-white transition-all hover:bg-primary-600"
              >
                Portail Étudiant <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </nav>
        </div>
      )}
    </>
  )
}
