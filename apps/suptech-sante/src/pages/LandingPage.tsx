import { Link } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import {
  Heart,
  Cpu,
  BarChart3,
  ArrowRight,
  Hospital,
  Building2,
  ShieldCheck,
  FlaskConical,
  ChevronRight,
  Star,
  Users,
  Trophy,
  GraduationCap,
  Loader2,
  MapPin
} from 'lucide-react'
import { motion, AnimatePresence, useInView, useMotionValue, useTransform, animate } from 'framer-motion'
import AnimatedReveal from '../components/AnimatedReveal'
import SuptechPageShell from '../components/SuptechPageShell'
import { useQuery } from '@tanstack/react-query'
import { fetchNews, fetchPartners, fetchTenantDocs, getImageUrl } from '@/lib/api'

/* ─────────────────────────────────────────────────────── */
/*  Helper: Counter Animation                              */
/* ─────────────────────────────────────────────────────── */

function Counter({ value }: { value: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const numericValue = parseInt(value.replace(/[^0-9]/g, '')) || 0;
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => {
    const val = Math.round(latest);
    if (value.includes(' ')) {
      return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    }
    return val.toString();
  });

  useEffect(() => {
    if (isInView) {
      animate(count, numericValue, { duration: 2, ease: "easeOut" });
    }
  }, [isInView, numericValue, count]);

  const numberMatch = value.match(/[0-9\s]+/);
  const prefix = numberMatch ? value.substring(0, numberMatch.index) : '';
  const suffix = numberMatch ? value.substring(numberMatch.index! + numberMatch[0].length) : value;

  return (
    <span ref={ref}>
      {prefix}
      <motion.span>{rounded}</motion.span>
      {suffix}
    </span>
  );
}

export default function LandingPage() {
  // Fetch News from CMS
  const { data: newsItems, isLoading: newsLoading } = useQuery({
    queryKey: ['news-home'],
    queryFn: async () => (await fetchNews()).slice(0, 3)
  });

  // Fetch Hero Slides and Featured News from CMS
  const { data: slides, isLoading: slidesLoading } = useQuery({
    queryKey: ['hero-slides-mixed'],
    queryFn: async () => {
      const [standardSlides, featuredNews] = await Promise.all([
        fetchTenantDocs('hero-slides', 'sort=order&depth=1'),
        fetchTenantDocs('news', 'where[featuredInHero][equals]=true&depth=1')
      ]);

      const newsSlides = featuredNews.map((news: any) => ({
        id: `news-${news.id}`,
        title: news.title,
        subtitle: news.excerpt,
        backgroundImage: news.image,
        ctaText: 'LIRE L\'ARTICLE',
        ctaLink: `/actualites/${news.slug}`,
        order: 999
      }));

      return [...standardSlides, ...newsSlides];
    }
  });

  // Fetch Partners from CMS
  const { data: partners } = useQuery({
    queryKey: ['partners'],
    queryFn: fetchPartners
  });

  const [currentSlide, setCurrentSlide] = useState(0)

  useEffect(() => {
    if (!slides || slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length)
    }, 6000)
    return () => clearInterval(timer)
  }, [slides])

  const staticStats = [
    { value: '98%', label: 'Taux d\'insertion', icon: Trophy },
    { value: '2 400+', label: 'Diplômés actifs', icon: GraduationCap },
    { value: '14', label: 'Partenaires CHU', icon: Hospital },
    { value: '450+', label: 'Étudiants par promo', icon: Users },
  ];

  return (
    <SuptechPageShell>
      {/* HERO SECTION */}
      <section className="relative h-screen min-h-[700px] overflow-hidden bg-slate-900 pt-20">
        <AnimatePresence mode="wait">
          {slidesLoading ? (
            <div key="loader" className="absolute inset-0 flex items-center justify-center bg-slate-900 z-10">
              <Loader2 className="h-10 w-10 animate-spin text-primary-500" />
            </div>
          ) : slides && slides.length > 0 ? (
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1 }}
              className="absolute inset-0"
            >
              <img
                src={getImageUrl(slides[currentSlide].backgroundImage)}
                alt={slides[currentSlide].title}
                className="h-full w-full object-cover opacity-60 transition-transform duration-[10s] ease-linear scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/20 to-transparent" />
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="relative z-10 flex h-full items-center justify-center px-6">
          <div className="container mx-auto max-w-7xl">
            <AnimatePresence mode="wait">
              {slides && slides.length > 0 && (
                <motion.div
                  key={currentSlide}
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -20, opacity: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="max-w-4xl text-center md:text-left"
                >
                  <h1 className="mb-6 text-5xl font-black leading-tight text-white md:text-7xl lg:text-8xl">
                    {slides[currentSlide].title}
                  </h1>
                  <p className="mb-10 max-w-2xl text-lg font-medium text-slate-300 md:text-xl leading-relaxed">
                    {slides[currentSlide].subtitle}
                  </p>
                  <div className="flex flex-col items-center gap-4 sm:flex-row md:justify-start">
                    {slides[currentSlide].ctaLink && (
                      <Link
                        to={slides[currentSlide].ctaLink}
                        className="group flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-8 py-5 text-sm font-black uppercase tracking-wider text-white shadow-xl shadow-primary-600/20 transition-all hover:bg-primary-500 hover:-translate-y-1 sm:w-auto"
                      >
                        {slides[currentSlide].ctaText || "DÉCOUVRIR NOS CURSUS"}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {slides && slides.length > 1 && (
          <div className="absolute bottom-10 left-1/2 z-20 flex -translate-x-1/2 gap-3">
            {slides.map((_: any, i: number) => (
              <button
                key={i}
                onClick={() => setCurrentSlide(i)}
                className={`h-1.5 rounded-full transition-all duration-500 ${i === currentSlide ? 'w-12 bg-primary-500' : 'w-4 bg-white/30 hover:bg-white/50'
                  }`}
              />
            ))}
          </div>
        )}
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className="bg-slate-0 py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid items-center gap-16 lg:grid-cols-2">
            <AnimatedReveal>
              <div className="relative aspect-video overflow-hidden rounded-[2.5rem] border border-primary-100 shadow-2xl">
                <img
                  src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=2080"
                  alt="Laboratoire Suptech Santé"
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-primary-900/40 to-transparent" />
              </div>
            </AnimatedReveal>

            <AnimatedReveal delay={0.2}>
              <div>
                <span className="mb-4 inline-block rounded-full bg-primary-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-primary-500">
                  Qui sommes-nous ?
                </span>
                <h2 className="mt-3 text-4xl font-black leading-tight text-primary-900 sm:text-5xl">
                  L'école de référence pour les <span className="text-primary-500">leaders de la santé</span>.
                </h2>
                <p className="mt-6 text-lg leading-relaxed text-slate-500">
                  Suptech Santé est une institution d'enseignement supérieur pionnière, dédiée à l'excellence
                  dans les sciences de la santé et l'ingénierie biomédicale.
                </p>
                <div className="mt-10">
                  <Link to="/a-propos" className="group inline-flex items-center gap-2 font-bold text-primary-600 transition-all hover:gap-3">
                    En savoir plus sur notre vision
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            </AnimatedReveal>
          </div>
        </div>
      </section>

      {/* STATS SECTION */}
      <section className="bg-slate-900 py-24 relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-6 relative z-10">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {staticStats.map((stat, i) => (
              <AnimatedReveal key={stat.label} delay={i * 0.1}>
                <div className="text-center">
                  <div className="text-4xl font-black tracking-tight text-white">
                    <Counter value={stat.value} />
                  </div>
                  <div className="mt-2 text-sm font-bold uppercase tracking-widest text-primary-200/60">{stat.label}</div>
                </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* PROGRAMS SECTION */}
      <section id="programmes" className="bg-slate-50 py-24 lg:py-32">
        <div className="container mx-auto max-w-7xl px-6">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <AnimatedReveal>
              <h2 className="mb-4 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                Nos Formations
              </h2>
              <p className="text-base leading-relaxed text-slate-500">
                Découvrez nos parcours d'excellence adaptés à vos ambitions professionnelles.
              </p>
            </AnimatedReveal>
          </div>

          <div className="grid gap-8 md:grid-cols-2 max-w-5xl mx-auto">
            <AnimatedReveal delay={0.2}>
              <Link to="/formation-initiale" className="group relative block overflow-hidden rounded-[2.5rem] bg-white p-1 shadow-xl transition-all hover:-translate-y-2 hover:shadow-2xl">
                <div className="relative h-64 overflow-hidden rounded-[2rem]">
                  <img src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=2070" className="h-full w-full object-cover" alt="Formation Initiale" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
                  <div className="absolute bottom-8 left-8">
                    <h3 className="text-3xl font-black text-white">Formation Initiale</h3>
                  </div>
                </div>
                <div className="p-8">
                  <p className="text-slate-500 mb-6">Préparez votre avenir avec nos cycles accrédités.</p>
                  <div className="flex items-center gap-2 text-primary-500 font-bold">Explorer les programmes <ArrowRight size={18} /></div>
                </div>
              </Link>
            </AnimatedReveal>
            <AnimatedReveal delay={0.3}>
              <Link to="/formation-continue" className="group relative block overflow-hidden rounded-[2.5rem] bg-white p-1 shadow-xl transition-all hover:-translate-y-2 hover:shadow-2xl">
                <div className="relative h-64 overflow-hidden rounded-[2rem]">
                  <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=2070" className="h-full w-full object-cover" alt="Formation Continue" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
                  <div className="absolute bottom-8 left-8">
                    <h3 className="text-3xl font-black text-white">Formation Continue</h3>
                  </div>
                </div>
                <div className="p-8">
                  <p className="text-slate-500 mb-6">Boostez votre carrière avec nos formations pour professionnels.</p>
                  <div className="flex items-center gap-2 text-primary-500 font-bold">Explorer les programmes <ArrowRight size={18} /></div>
                </div>
              </Link>
            </AnimatedReveal>
          </div>
        </div>
      </section>

      {/* NEWS SECTION */}
      <section className="bg-white py-24 md:py-32">
        <div className="container mx-auto max-w-7xl px-6">
          <AnimatedReveal>
            <div className="mb-16 flex flex-col items-end justify-between gap-6 md:flex-row">
              <div className="max-w-2xl text-center md:text-left">
                <h2 className="text-4xl font-black text-slate-900 md:text-5xl">Actualités</h2>
              </div>
              <Link to="/actualites" className="group flex items-center gap-2 font-bold text-primary-600">
                Toutes les actualités <ArrowRight size={18} />
              </Link>
            </div>
          </AnimatedReveal>

          <div className="grid gap-8 md:grid-cols-3">
            {newsLoading ? (
              [1, 2, 3].map(i => <div key={i} className="h-64 bg-slate-100 animate-pulse rounded-3xl" />)
            ) : newsItems?.map((item: any, i: number) => (
              <AnimatedReveal key={item.id} delay={i * 0.1}>
                <Link to={`/actualites/${item.slug}`} className="group block">
                  <div className="overflow-hidden rounded-[2rem] bg-white border border-slate-100 shadow-sm transition-all hover:shadow-xl">
                    <img src={getImageUrl(item.image)} alt={item.title} className="h-48 w-full object-cover" />
                    <div className="p-6">
                      <h3 className="text-lg font-black text-slate-900 group-hover:text-primary-600 transition-colors line-clamp-2">{item.title}</h3>
                      <p className="mt-2 text-sm text-slate-500 line-clamp-2">{item.excerpt || item.shortContent || item.description}</p>
                    </div>
                  </div>
                </Link>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* PARTNERS SECTION */}
      {partners && partners.length > 0 && (
        <section className="bg-slate-50 py-12 border-y border-slate-100 overflow-hidden">
          <div className="mx-auto max-w-7xl px-6 mb-8 text-center">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Nos Partenaires Hospitaliers</span>
          </div>
          <div className="flex overflow-hidden">
            <motion.div animate={{ x: [0, -1000] }} transition={{ x: { repeat: Infinity, duration: 20, ease: "linear" } }} className="flex whitespace-nowrap gap-12">
              {[...partners, ...partners].map((partner: any, i: number) => (
                <div key={i} className="flex items-center gap-4 grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all">
                  <img src={getImageUrl(partner.logo)} alt={partner.name} className="h-8 w-auto object-contain" />
                  <span className="text-sm font-bold text-slate-600">{partner.name}</span>
                </div>
              ))}
            </motion.div>
          </div>
        </section>
      )}
    </SuptechPageShell>
  )
}
