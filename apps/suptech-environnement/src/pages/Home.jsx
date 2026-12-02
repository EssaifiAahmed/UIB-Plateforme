import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Droplets, Sun, Shield, Leaf, Waves, BookOpen, Briefcase, ChevronDown, Target, Globe, Lightbulb, TrendingUp } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';
import ProgramCard from '../components/ProgramCard';
import StatsCounter from '../components/StatsCounter';
import { stats } from '../data/programs';
import { useQuery } from '@tanstack/react-query';
import { fetchFormations, fetchNews, getImageUrl } from '../lib/api';

const formationTypes = [
  { id: 'initiale', title: 'Formation Initiale', subtitle: 'Parcours académiques complets', description: 'Classes Préparatoires, Cycle Ingénieur, Licence et Master pour les futurs ingénieurs en environnement.', icon: BookOpen, image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80' },
  { id: 'continue', title: 'Formation Continue', subtitle: 'Perfectionnement professionnel', description: 'Programmes certifiants Bac+3 et Bac+5 pour les professionnels du secteur environnemental.', icon: Briefcase, image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80' },
];

export default function Home() {
  const [activeFormation, setActiveFormation] = useState(null);

  const { data: programs = [], isLoading } = useQuery({
    queryKey: ['formations'],
    queryFn: fetchFormations
  });

  const { data: newsItems = [], isLoading: newsLoading } = useQuery({
    queryKey: ['news-home'],
    queryFn: async () => (await fetchNews()).slice(0, 3)
  });

  // Mapper les types Payload vers le format attendu
  const getTypeToCycle = (type) => {
    switch(type) {
      case 'LICENCE': return 'Cycle Licence';
      case 'MASTER': return 'Cycle Master';
      case 'CYCLE_INGENIEUR': return 'Cycle Ingénieur';
      case 'CLASSE_PREPA': return 'Cycle Préparatoire';
      default: return type;
    }
  };

  const getIconAndColorForProgram = (type) => {
    switch(type) {
      case 'LICENCE': return { icon: Target, color: 'from-emerald-500 to-teal-600', bgColor: 'bg-emerald-100', textColor: 'text-emerald-600' };
      case 'MASTER': return { icon: Droplets, color: 'from-cyan-500 to-blue-600', bgColor: 'bg-cyan-100', textColor: 'text-cyan-600' };
      case 'CYCLE_INGENIEUR': return { icon: Leaf, color: 'from-green-500 to-emerald-600', bgColor: 'bg-green-100', textColor: 'text-green-600' };
      case 'CLASSE_PREPA': return { icon: Sun, color: 'from-amber-500 to-yellow-600', bgColor: 'bg-amber-100', textColor: 'text-amber-600' };
      default: return { icon: BookOpen, color: 'from-gray-500 to-gray-600', bgColor: 'bg-gray-100', textColor: 'text-gray-600' };
    }
  };

  const mappedPrograms = programs.map(p => {
    const style = getIconAndColorForProgram(p.type);
    return {
      ...p,
      id: p.code,
      title: p.nom,
      cycle: getTypeToCycle(p.type),
      duration: `${p.duree} ans`,
      description: p.description,
      image: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800",
      ...style
    };
  });

  const initialPrograms = mappedPrograms.filter(p => p.modalite !== 'continue');
  const continuePrograms = mappedPrograms.filter(p => p.modalite === 'continue');

  return (
    <main>
      {/* Hero */}
      <section className="relative min-h-screen flex items-center overflow-hidden" id="hero">
        <div className="absolute inset-0">
          <img src="https://images.unsplash.com/photo-1497436072909-60f360e1d4b1?auto=format&fit=crop&w=1920&q=80" alt="Nature landscape" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-primary-950/90 via-primary-900/75 to-primary-800/50" />
          <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        </div>
        <div className="container-custom section-padding relative z-10 py-32">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-sm font-medium text-white/90 mb-8">
                <Leaf className="w-4 h-4 text-primary-300" /> Inscriptions 2025-2026 ouvertes
              </span>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-white leading-[1.1] mb-6">
                SupTech<br /><span className="text-primary-300">Environnement</span>
              </h1>
              <p className="text-lg sm:text-xl text-white/70 leading-relaxed mb-4 max-w-xl">
                École Supérieure de Technologie de l'Eau, de l'Énergie et de Développement Durable
              </p>
              <p className="text-base text-white/50 leading-relaxed mb-10 max-w-xl">
                Formez-vous aux métiers de demain dans les domaines cruciaux des technologies environnementales et énergétiques.
              </p>
              <div className="flex flex-wrap gap-4">
                <a href="http://localhost:5173/inscription" className="btn-primary">Candidater maintenant <ArrowRight className="w-4 h-4 ml-2" /></a>
                <Link to="/formations" className="inline-flex items-center px-8 py-3.5 rounded-xl bg-white/10 text-white font-semibold border border-white/20 hover:bg-white/20 transition-all">Nos formations</Link>
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.3 }} className="hidden lg:block">
              <div className="relative">
                <div className="relative rounded-3xl overflow-hidden shadow-2xl aspect-[4/5]">
                  <img src="https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=800&q=80" alt="Water treatment facility" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary-900/40 to-transparent" />
                </div>
                <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl p-5 shadow-premium">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center"><Droplets className="w-6 h-6 text-primary-500" /></div>
                    <div><p className="text-2xl font-bold text-surface-900">11</p><p className="text-xs text-surface-500">Filières</p></div>
                  </div>
                </div>
                <div className="absolute -top-4 -right-4 bg-white rounded-2xl p-4 shadow-premium">
                  <div className="flex items-center gap-3">
                    <Sun className="w-6 h-6 text-amber-500" />
                    <p className="text-sm font-bold text-surface-900">Dév. Durable</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="py-24 lg:py-32 bg-white relative overflow-hidden" id="about-section">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="container-custom section-padding relative">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <ScrollReveal direction="left">
              <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-500 mb-4">À propos</span>
              <h2 className="section-title mb-6">À propos de <span className="gradient-text">SupTech Environnement</span></h2>
              <p className="text-surface-600 leading-relaxed mb-6">SUPTECH-ENVIRONNEMENT est une école de référence dans la formation en technologies environnementales et énergétiques, proposant des programmes d'ingénierie, de master et de technicien.</p>
              <p className="text-surface-600 leading-relaxed mb-8">Issue de la Fondation de Recherche de Développement et d'Innovation en Sciences et Ingénierie, présidée par Monsieur David André Azoulay sous la tutelle de Sa Majesté Mohammed VI, l'école incarne l'innovation et l'engagement envers le développement durable.</p>
              <Link to="/a-propos" className="btn-primary inline-flex items-center gap-2">En savoir plus <ArrowRight className="w-4 h-4" /></Link>
            </ScrollReveal>
            <ScrollReveal direction="right" delay={0.2}>
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-br from-primary-100 to-emerald-100 rounded-3xl rotate-3" />
                <div className="relative bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl p-10 text-white">
                  <div className="grid grid-cols-2 gap-8">
                    {[
                      { icon: Target, title: 'Excellence', description: 'Formations de pointe par +100 experts' },
                      { icon: Globe, title: 'Réseau National', description: '17+ préfectures au Maroc' },
                      { icon: Lightbulb, title: 'Innovation', description: 'Accompagnement entrepreneuriat' },
                      { icon: TrendingUp, title: 'Emploi', description: 'Cursus adaptés au marché' },
                    ].map((f) => (
                      <div key={f.title} className="text-center">
                        <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center mx-auto mb-3"><f.icon className="w-6 h-6" /></div>
                        <h4 className="font-semibold text-sm mb-1">{f.title}</h4>
                        <p className="text-xs text-white/70">{f.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-20 bg-surface-50 relative" id="stats">
        <div className="absolute inset-0 bg-hero-pattern opacity-50" />
        <div className="container-custom section-padding relative"><ScrollReveal><StatsCounter stats={stats} /></ScrollReveal></div>
      </section>

      {/* Formations */}
      <section className="py-24 lg:py-32 bg-white relative overflow-hidden" id="programs-section">
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-primary-50 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
        <div className="container-custom section-padding relative">
          <ScrollReveal className="text-center mb-16">
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-500 mb-4">Nos Formations</span>
            <h2 className="section-title mb-4">Nos <span className="gradient-text">Filières</span></h2>
            <p className="section-subtitle mx-auto">Découvrez nos parcours en technologies de l'eau, de l'énergie et du développement durable.</p>
          </ScrollReveal>

          <div className="grid sm:grid-cols-2 gap-8 max-w-5xl mx-auto mb-8">
            {formationTypes.map((f, i) => {
              const isActive = activeFormation === f.id;
              return (
                <ScrollReveal key={f.id} delay={i * 0.15}>
                  <motion.button onClick={() => setActiveFormation(isActive ? null : f.id)} className={`w-full text-left group rounded-2xl border-2 overflow-hidden transition-all duration-500 ${isActive ? 'border-primary-400 shadow-premium' : 'border-surface-200 hover:border-primary-200 hover:shadow-card'}`} whileTap={{ scale: 0.98 }}>
                    <div className="relative h-52 overflow-hidden">
                      <img src={f.image} alt={f.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                      <div className="absolute bottom-4 left-5 right-5 flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center"><f.icon className="w-5 h-5 text-white" /></div>
                        <div><h3 className="font-display text-xl font-bold text-white">{f.title}</h3><p className="text-xs text-white/70">{f.subtitle}</p></div>
                      </div>
                      {isActive && <motion.div layoutId="formActive" className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-400 to-primary-600" />}
                    </div>
                    <div className="p-6 bg-white">
                      <p className="text-sm text-surface-500 leading-relaxed mb-4">{f.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-primary-500">{f.id === 'initiale' ? `${initialPrograms.length} filières` : `${continuePrograms.length} filières`}</span>
                        <motion.div animate={{ rotate: isActive ? 180 : 0 }}><ChevronDown className="w-5 h-5 text-surface-400" /></motion.div>
                      </div>
                    </div>
                  </motion.button>
                </ScrollReveal>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {activeFormation === 'initiale' && (
              <motion.div key="initiale" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.5 }} className="overflow-hidden">
                <div className="max-w-6xl mx-auto pt-8">
                  {isLoading ? (
                      <div className="text-center py-8 text-surface-500">Chargement des formations...</div>
                  ) : (
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {initialPrograms.map((p, i) => <ProgramCard key={p.id} program={p} index={i} />)}
                      </div>
                  )}
                </div>
              </motion.div>
            )}
            {activeFormation === 'continue' && (
              <motion.div key="continue" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.5 }} className="overflow-hidden">
                <div className="max-w-4xl mx-auto pt-8">
                  {isLoading ? (
                      <div className="text-center py-8 text-surface-500">Chargement des formations...</div>
                  ) : (
                      <div className="grid sm:grid-cols-2 gap-6">
                        {continuePrograms.map((p, i) => <ProgramCard key={p.id} program={p} index={i} />)}
                      </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <ScrollReveal className="text-center mt-12">
            <Link to="/formations" className="btn-secondary inline-flex items-center gap-2">Voir toutes les formations <ArrowRight className="w-4 h-4" /></Link>
          </ScrollReveal>
        </div>
      </section>

      {/* Actualités */}
      <section className="py-24 bg-surface-50 relative overflow-hidden" id="news">
        <div className="container-custom section-padding relative">
          <ScrollReveal className="flex flex-col md:flex-row justify-between items-end mb-16 gap-6">
            <div>
              <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-500 mb-4">À la une</span>
              <h2 className="section-title mb-0">Dernières <span className="gradient-text">Actualités</span></h2>
            </div>
            <Link to="/actualites" className="btn-secondary inline-flex items-center gap-2">
              Toutes les actualités <ArrowRight className="w-4 h-4" />
            </Link>
          </ScrollReveal>

          <div className="grid md:grid-cols-3 gap-8">
            {newsLoading ? (
               [1,2,3].map(i => <div key={i} className="h-80 bg-surface-200 animate-pulse rounded-3xl" />)
            ) : newsItems.map((item, idx) => (
              <ScrollReveal key={item.id || idx} delay={idx * 0.15}>
                <Link to={`/actualites/${item.slug}`} className="group block h-full">
                  <div className="card-base p-0 overflow-hidden h-full flex flex-col hover:-translate-y-2 transition-all duration-300">
                    <div className="relative h-48 overflow-hidden bg-surface-100">
                      {getImageUrl(item.image) ? (
                        <img
                          src={getImageUrl(item.image)}
                          alt={item.title}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-primary-100 to-primary-200" />
                      )}
                      <div className="absolute top-4 left-4">
                        <span className="px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full text-xs font-bold text-primary-600 shadow-sm">
                          {item.category || 'Actualité'}
                        </span>
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <p className="text-xs text-surface-400 font-medium mb-3">
                        {item.date ? new Date(item.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}
                      </p>
                      <h3 className="font-display text-xl font-bold text-surface-900 mb-3 group-hover:text-primary-600 transition-colors line-clamp-2">
                        {item.title}
                      </h3>
                      <p className="text-surface-500 text-sm line-clamp-3 mb-6 flex-1">
                        {item.excerpt}
                      </p>
                      <div className="mt-auto flex items-center gap-2 text-primary-600 font-semibold text-sm group-hover:gap-3 transition-all">
                        Lire la suite <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="py-24 lg:py-32 gradient-bg relative overflow-hidden" id="why">
        <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        <div className="container-custom section-padding relative">
          <ScrollReveal className="text-center mb-16">
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-300 mb-4">Pourquoi SupTech ?</span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight mb-4">L'excellence pour un <span className="text-primary-300">avenir durable</span></h2>
            <p className="text-lg text-white/70 max-w-3xl mx-auto">La Fondation est l'un des acteurs les plus actifs dans l'accompagnement à l'Entrepreneuriat et l'incubation de Start-Ups au Maroc.</p>
          </ScrollReveal>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Droplets, title: 'Technologies de l\'Eau', desc: 'Formation en génie de l\'eau, assainissement, traitement des eaux et préservation des ressources hydriques.' },
              { icon: Sun, title: 'Énergies Renouvelables', desc: 'Maîtrise des technologies solaires, éoliennes et systèmes énergétiques intelligents et durables.' },
              { icon: Shield, title: 'Développement Durable', desc: 'Qualité, hygiène, sécurité et environnement pour un impact positif sur la planète.' },
            ].map((item, idx) => (
              <ScrollReveal key={item.title} delay={idx * 0.15}>
                <div className="glass-dark rounded-2xl p-8 hover:bg-white/10 transition-all duration-500 group h-full">
                  <div className="w-14 h-14 rounded-2xl bg-primary-500/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><item.icon className="w-7 h-7 text-primary-300" /></div>
                  <h3 className="font-display text-xl font-bold text-white mb-3">{item.title}</h3>
                  <p className="text-white/60 leading-relaxed">{item.desc}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
