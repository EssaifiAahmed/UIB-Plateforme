import { Link } from 'react-router-dom'
import { MapPin, Phone, Mail, ArrowRight, Linkedin, Youtube, ExternalLink, Facebook, Instagram, Twitter } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { fetchSiteConfig } from '../lib/api'

const footerNav = [
  {
    title: 'Formations',
    links: [
      { label: 'Sciences Infirmières', href: '#programmes' },
      { label: 'Génie Biomédical', href: '#programmes' },
      { label: 'Management Santé Digitale', href: '#programmes' },
    ],
  },
  {
    title: 'École',
    links: [
      { label: 'Présentation', href: '/a-propos' },
      { label: 'Pré-inscription', href: 'http://localhost:5173/inscription' },
      { label: 'Vie Étudiante', href: '#' },
      { label: 'Recherche', href: '#' },
    ],
  },
]

const getSocialIcon = (platform: string) => {
  switch(platform) {
    case 'facebook': return Facebook;
    case 'instagram': return Instagram;
    case 'linkedin': return Linkedin;
    case 'twitter': return Twitter;
    case 'youtube': return Youtube;
    default: return ExternalLink;
  }
};

export default function SuptechFooter() {
  const { data: config } = useQuery({
    queryKey: ['site-config'],
    queryFn: fetchSiteConfig
  });

  const socialLinks = config?.footer?.socialLinks?.map((social: any) => ({
    label: social.platform,
    icon: getSocialIcon(social.platform),
    href: social.url
  })) || [];

  return (
    <footer className="bg-secondary-950 text-white">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:py-24">

        <div className="grid gap-12 lg:grid-cols-4 lg:gap-8">

          {/* ── Column 1: Brand ── */}
          <div className="lg:col-span-1">
            <Link to="/" className="mb-6 inline-block">
              <img
                src="/Suptech/logo.png"
                alt="Suptech Santé"
                className="h-12 w-auto brightness-0 invert"
              />
            </Link>
            <p className="mb-6 text-sm leading-relaxed text-white/70">
              École Supérieure de Génie Biomédical et des Techniques de Santé.
              Formant les professionnels de santé de demain.
            </p>
            {/* Social */}
            <div className="flex gap-3">
              {socialLinks.map(({ label, icon: Icon, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-white/50 transition-all hover:border-primary-500 hover:bg-primary-950/30 hover:text-primary-500"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
              <a
                href="https://suptech-sante.ma"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Site officiel"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-white/50 transition-all hover:border-primary-500 hover:bg-primary-950/30 hover:text-primary-500"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* ── Columns 2-3: Nav ── */}
          {footerNav.map((col) => (
            <div key={col.title}>
              <h4 className="mb-6 text-sm font-extrabold uppercase tracking-wider text-white">
                {col.title}
              </h4>
              <ul className="space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="group inline-flex items-center gap-2 text-sm font-medium text-white/60 transition-colors hover:text-primary-500"
                    >
                      <ArrowRight className="h-3 w-3 opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100" />
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* ── Column 4: Contact ── */}
          <div>
            <h4 className="mb-6 text-sm font-extrabold uppercase tracking-wider text-white">
              Contact
            </h4>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <a
                  href="https://maps.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="leading-relaxed text-white/60 transition-colors hover:text-primary-500 whitespace-pre-wrap"
                >
                  <MapPin className="w-4 h-4 mt-0.5 inline-block mr-2" />
                  {config?.footer?.address || 'Campus Mohammédia\nAvenue des FAR, Mohammédia, Maroc'}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-white/60" />
                <span className="text-white/60">{config?.footer?.phone || '+212 (0) 5 23 00 00 00'}</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-white/60" />
                <a
                  href={`mailto:${config?.footer?.email || 'contact@suptech-sante.ma'}`}
                  className="text-white/60 transition-colors hover:text-primary-500"
                >
                  {config?.footer?.email || 'contact@suptech-sante.ma'}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* ── Bottom Bar ── */}
        <div className="mt-16 flex flex-col items-center justify-between border-t border-white/5 pt-8 sm:flex-row">
          <p className="text-xs font-medium text-white/40">
            © {new Date().getFullYear()} Suptech Santé. Tous droits réservés.
          </p>
          <div className="mt-4 flex gap-6 sm:mt-0">
            <a href="#" className="text-xs font-medium text-white/40 transition-colors hover:text-primary-500">
              Mentions légales
            </a>
            <a href="#" className="text-xs font-medium text-white/40 transition-colors hover:text-primary-500">
              Politique de confidentialité
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
