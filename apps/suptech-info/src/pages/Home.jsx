import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight, Globe, Lightbulb, Target, TrendingUp,
  Shield, Brain, Cpu, BookOpen, Briefcase, ChevronDown,
  Monitor, Database, LayoutDashboard
} from 'lucide-react';
import Hero from '../components/Hero';
import ScrollReveal from '../components/ScrollReveal';
import ProgramCard from '../components/ProgramCard';
import StatsCounter from '../components/StatsCounter';
import { stats } from '../data/programs';
import { useQuery } from '@tanstack/react-query';
import { fetchFormations, fetchNews, getImageUrl } from '../lib/api';

const formationTypes = [
  {
    id: 'initiale',
    title: 'Formation Initiale',
    subtitle: 'Parcours académiques complets',
    description: 'Classes Préparatoires, Cycle Ingénieur, Licence et Master pour les étudiants et futurs ingénieurs.',
    icon: BookOpen,
    image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'continue',
    title: 'Formation Continue',
    subtitle: 'Perfectionnement professionnel',
    description: 'Programmes sur mesure, formations certifiantes et parcours de reconversion pour les professionnels.',
    icon: Briefcase,
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80',
  },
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
      case 'LICENCE': return { icon: Monitor, color: 'from-purple-500 to-violet-600', bgColor: 'bg-purple-100', textColor: 'text-purple-600' };
      case 'MASTER': return { icon: Database, color: 'from-rose-500 to-pink-600', bgColor: 'bg-rose-100', textColor: 'text-rose-600' };
      case 'CYCLE_INGENIEUR': return { icon: Shield, color: 'from-emerald-500 to-teal-600', bgColor: 'bg-emerald-100', textColor: 'text-emerald-600' };
      case 'CLASSE_PREPA': return { icon: LayoutDashboard, color: 'from-blue-500 to-indigo-600', bgColor: 'bg-blue-100', textColor: 'text-blue-600' };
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

  const features = [
    { icon: Target, title: 'Excellence Académique', description: 'Des formations de pointe reconnues, dispensées par plus de 100 experts du domaine.' },
    { icon: Globe, title: 'Réseau National', description: 'Présente sur plus de 17 préfectures au Maroc avec plus de 50 partenaires.' },
    { icon: Lightbulb, title: 'Innovation & Recherche', description: 'Accompagnement à l\'entrepreneuriat et incubation de startups et PMEs.' },
    { icon: TrendingUp, title: 'Insertion Professionnelle', description: 'Des cursus adaptés aux besoins du marché mondial de l\'informatique.' },
  ];

  return (
    <main>
      <Hero />

      {/* About */}
      <section className="py-24 lg:py-32 bg-white relative overflow-hidden" id="about-section">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="container-custom section-padding relative">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <ScrollReveal direction="left">
              <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-500 mb-4">À propos de nous</span>
              <h2 className="section-title mb-6">
                À propos de <span className="gradient-text">SupTech Sciences Informatiques</span>
              </h2>
              <p className="text-surface-600 leading-relaxed mb-6">
                Fondée par la Fondation de Recherche de Développement et d'Innovation en Sciences
                et Ingénierie à utilité publique, dont le président est le Conseiller de Sa Majesté
                Mohammed VI, Monsieur David André Azoulay.
              </p>
              <p className="text-surface-600 leading-relaxed mb-8">
                SUPTECH SCIENCES INFORMATIQUES est une école d'Ingénieurs de la Fondation qui
                délivre les diplômes d'ingénieur d'État, de Master et de Technicien. Avec une
                cinquantaine de partenaires et une centaine d'experts.
              </p>
              <Link to="/a-propos" className="btn-primary inline-flex items-center gap-2" id="home-about-cta">
                En savoir plus <ArrowRight className="w-4 h-4" />
              </Link>
            </ScrollReveal>
            <ScrollReveal direction="right" delay={0.2}>
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-br from-primary-100 to-accent-100 rounded-3xl rotate-3" />
                <div className="relative bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl p-10 text-white">
                  <div className="grid grid-cols-2 gap-8">
                    {features.map((f) => (
                      <div key={f.title} className="text-center">
                        <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center mx-auto mb-3"><f.icon className="w-6 h-6" /></div>
                        <h4 className="font-semibold text-sm mb-1">{f.title}</h4>
                        <p className="text-xs text-white/70 leading-relaxed">{f.description}</p>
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
      <section className="py-20 bg-surface-50 relative" id="stats-section">
        <div className="absolute inset-0 bg-hero-pattern opacity-50" />
        <div className="container-custom section-padding relative">
          <ScrollReveal><StatsCounter stats={stats} /></ScrollReveal>
        </div>
      </section>

      {/* Formations */}
      <section className="py-24 lg:py-32 bg-white relative overflow-hidden" id="programs-section">
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent-50 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
        <div className="container-custom section-padding relative">
          <ScrollReveal className="text-center mb-16">
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-500 mb-4">Nos Formations</span>
            <h2 className="section-title mb-4">Nos <span className="gradient-text">Filières</span></h2>
            <p className="section-subtitle mx-auto">Découvrez nos deux parcours de formation adaptés à votre profil.</p>
          </ScrollReveal>

          {/* Two main formation cards with images */}
          <div className="grid sm:grid-cols-2 gap-8 max-w-5xl mx-auto mb-8">
            {formationTypes.map((formation, index) => {
              const isActive = activeFormation === formation.id;
              return (
                <ScrollReveal key={formation.id} delay={index * 0.15}>
                  <motion.button
                    onClick={() => setActiveFormation(isActive ? null : formation.id)}
                    className={`w-full text-left group rounded-2xl border-2 overflow-hidden transition-all duration-500 ${
                      isActive
                        ? 'border-primary-400 shadow-premium'
                        : 'border-surface-200 hover:border-primary-200 hover:shadow-card'
                    }`}
                    whileTap={{ scale: 0.98 }}
                    id={`formation-${formation.id}`}
                  >
                    {/* Image */}
                    <div className="relative h-52 overflow-hidden">
                      <img
                        src={formation.image}
                        alt={formation.title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                      {/* Title overlay on image */}
                      <div className="absolute bottom-4 left-5 right-5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                            <formation.icon className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-display text-xl font-bold text-white leading-tight">
                              {formation.title}
                            </h3>
                            <p className="text-xs text-white/70 font-medium">{formation.subtitle}</p>
                          </div>
                        </div>
                      </div>
                      {/* Active indicator */}
                      {isActive && (
                        <motion.div
                          layoutId="formationActive"
                          className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-accent-400 to-accent-600"
                        />
                      )}
                    </div>

                    {/* Info below image */}
                    <div className="p-6 bg-white">
                      <p className="text-sm text-surface-500 leading-relaxed mb-4">{formation.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-primary-500">
                          {formation.id === 'initiale' ? `${initialPrograms.length} filières` : `${continuePrograms.length} filières`}
                        </span>
                        <motion.div
                          animate={{ rotate: isActive ? 180 : 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <ChevronDown className="w-5 h-5 text-surface-400" />
                        </motion.div>
                      </div>
                    </div>
                  </motion.button>
                </ScrollReveal>
              );
            })}
          </div>

          {/* Expanded content */}
          <AnimatePresence mode="wait">
            {activeFormation === 'initiale' && (
              <motion.div
                key="initiale"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="overflow-hidden"
              >
                <div className="max-w-6xl mx-auto pt-8">
                  {isLoading ? (
                    <div className="text-center py-8 text-surface-500">Chargement des formations...</div>
                  ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {initialPrograms.map((program, i) => (
                        <ProgramCard key={program.id} program={program} index={i} />
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
            {activeFormation === 'continue' && (
              <motion.div
                key="continue"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="overflow-hidden"
              >
                <div className="max-w-2xl mx-auto pt-8">
                  <div className="card-base p-10 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-accent-50 flex items-center justify-center mx-auto mb-6">
                      <Briefcase className="w-8 h-8 text-accent-500" />
                    </div>
                    <h3 className="font-display text-2xl font-bold text-surface-900 mb-4">Formation Continue</h3>
                    <p className="text-surface-500 leading-relaxed mb-6">
                      Nos programmes de formation continue sont conçus pour les professionnels souhaitant développer leurs compétences en IA, Cybersécurité et Transformation Digitale.
                    </p>
                    <div className="grid sm:grid-cols-3 gap-3 mb-8">
                      {['Formations certifiantes', 'Parcours sur mesure', 'Reconversion pro'].map((item) => (
                        <div key={item} className="p-3 rounded-xl bg-surface-50 border border-surface-100">
                          <p className="text-xs font-semibold text-surface-700">{item}</p>
                        </div>
                      ))}
                    </div>
                    <Link to="/contact" className="btn-primary inline-flex items-center gap-2">
                      Demander un programme <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <ScrollReveal className="text-center mt-12">
            <Link to="/formations" className="btn-secondary inline-flex items-center gap-2" id="home-programs-cta">
              Voir toutes les formations <ArrowRight className="w-4 h-4" />
            </Link>
          </ScrollReveal>
        </div>
      </section>

      {/* Actualités */}
      <section className="py-24 bg-surface-50 relative overflow-hidden" id="news-section">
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
              <ScrollReveal key={item.id} delay={idx * 0.15}>
                <Link to={`/actualites/${item.slug}`} className="group block h-full">
                  <div className="card-base p-0 overflow-hidden h-full flex flex-col hover:-translate-y-2 transition-all duration-300">
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={getImageUrl(item.image)}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      <div className="absolute top-4 left-4">
                        <span className="px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full text-xs font-bold text-primary-600 shadow-sm">
                          {item.category}
                        </span>
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <p className="text-xs text-surface-400 font-medium mb-3">
                        {new Date(item.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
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
      <section className="py-24 lg:py-32 gradient-bg relative overflow-hidden" id="why-section">
        <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        <div className="container-custom section-padding relative">
          <ScrollReveal className="text-center mb-16">
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-accent-400 mb-4">Pourquoi SupTech ?</span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight mb-4">
              L'excellence académique pour les <span className="text-accent-400">leaders de demain</span>
            </h2>
            <p className="text-lg text-white/70 max-w-3xl mx-auto leading-relaxed">
              Présente sur plus de 17 préfectures au Maroc, la Fondation est l'un des acteurs les plus actifs dans l'accompagnement à l'Entrepreneuriat.
            </p>
          </ScrollReveal>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Brain, title: 'Formation de Pointe', description: 'Des formations pluridisciplinaires qui visent des compétences permettant aux ingénieurs d\'intervenir dans toutes les étapes du cycle de vie des projets.' },
              { icon: Shield, title: 'Partenariats Solides', description: 'Avec une cinquantaine de partenaires et une centaine d\'experts dans la formation, la recherche, le développement et l\'innovation.' },
              { icon: Cpu, title: 'Bourses Disponibles', description: 'N\'hésitez pas à solliciter une bourse ; vous pourriez obtenir une aide financière allant jusqu\'à 100%.' },
            ].map((item, idx) => (
              <ScrollReveal key={item.title} delay={idx * 0.15}>
                <div className="glass-dark rounded-2xl p-8 hover:bg-white/10 transition-all duration-500 group h-full">
                  <div className="w-14 h-14 rounded-2xl bg-accent-500/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500">
                    <item.icon className="w-7 h-7 text-accent-400" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-white mb-3">{item.title}</h3>
                  <p className="text-white/60 leading-relaxed">{item.description}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
