import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Briefcase, Monitor, Database, Shield, LayoutDashboard } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';
import ProgramCard from '../components/ProgramCard';
import { useQuery } from '@tanstack/react-query';
import { fetchFormations } from '../lib/api';

const formationTypes = [
  { id: 'initiale', label: 'Formation Initiale', icon: BookOpen, description: 'Parcours académiques complets pour les étudiants et futurs ingénieurs.' },
  { id: 'continue', label: 'Formation Continue', icon: Briefcase, description: 'Programmes de perfectionnement et de reconversion pour les professionnels.' },
];

const cycles = [
  { id: 'Cycle Préparatoire', label: 'Cycle Préparatoire', color: 'from-blue-500 to-indigo-600' },
  { id: 'Cycle Ingénieur', label: 'Cycle Ingénieur', color: 'from-emerald-500 to-teal-600' },
  { id: 'Cycle Licence', label: 'Cycle Licence', color: 'from-purple-500 to-violet-600' },
  { id: 'Cycle Master', label: 'Cycle Master', color: 'from-rose-500 to-pink-600' },
];

export default function Programs() {
  const [activeType, setActiveType] = useState('initiale');
  const [expandedCycle, setExpandedCycle] = useState(null);

  const { data: programs = [], isLoading } = useQuery({
    queryKey: ['formations'],
    queryFn: fetchFormations
  });

  // Mapper les types Payload vers les cycles attendus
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

  return (
    <main>
      {/* Header */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 gradient-bg" />
        <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        <div className="container-custom section-padding relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-accent-400 mb-4">Nos Formations</span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Nos <span className="text-accent-400">Filières</span>
            </h1>
            <p className="text-lg text-white/70 max-w-2xl leading-relaxed">
              Des cursus adaptés aux besoins du marché mondial de l'informatique.
              Découvrez nos programmes en IA, Cybersécurité et Transformation Digitale.
            </p>
          </motion.div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* Formation Type Switcher */}
      <section className="py-12 bg-white border-b border-surface-100" id="formation-type-switcher">
        <div className="container-custom section-padding">
          <div className="flex flex-col sm:flex-row gap-4 max-w-3xl mx-auto">
            {formationTypes.map((type) => (
              <motion.button
                key={type.id}
                onClick={() => { setActiveType(type.id); setExpandedCycle(null); }}
                className={`flex-1 relative group rounded-2xl p-6 text-left transition-all duration-500 overflow-hidden ${
                  activeType === type.id
                    ? 'bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-premium'
                    : 'bg-surface-50 text-surface-700 hover:bg-surface-100 border border-surface-200'
                }`}
                whileTap={{ scale: 0.98 }}
                id={`tab-${type.id}`}
              >
                {activeType === type.id && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <div className="relative z-10 flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    activeType === type.id ? 'bg-white/20' : 'bg-primary-50'
                  }`}>
                    <type.icon className={`w-6 h-6 ${activeType === type.id ? 'text-white' : 'text-primary-500'}`} />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold mb-1">{type.label}</h3>
                    <p className={`text-sm leading-relaxed ${activeType === type.id ? 'text-white/70' : 'text-surface-500'}`}>
                      {type.description}
                    </p>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* Formation Content */}
      <section className="py-20 bg-white" id="formation-content">
        <div className="container-custom section-padding">
          <AnimatePresence mode="wait">
            {activeType === 'initiale' ? (
              <motion.div
                key="initiale"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
              >
                {/* Cycle accordions */}
                <div className="space-y-6">
                  {isLoading ? (
                    <div className="text-center py-12 text-surface-500 font-medium">Chargement des formations...</div>
                  ) : cycles.map((cycle, cycleIndex) => {
                    const cyclePrograms = mappedPrograms.filter((p) => p.cycle === cycle.id && p.modalite !== 'continue');
                    if (cyclePrograms.length === 0) return null;
                    const isExpanded = expandedCycle === cycle.id;

                    return (
                      <ScrollReveal key={cycle.id} delay={cycleIndex * 0.08}>
                        <div className="rounded-2xl border border-surface-200 overflow-hidden hover:border-primary-200 transition-colors duration-300">
                          {/* Cycle Header */}
                          <button
                            onClick={() => setExpandedCycle(isExpanded ? null : cycle.id)}
                            className="w-full flex items-center justify-between p-6 sm:p-8 group text-left"
                            id={`cycle-${cycle.id.toLowerCase().replace(/\s+/g, '-')}`}
                          >
                            <div className="flex items-center gap-4">
                              <div className={`w-3 h-12 rounded-full bg-gradient-to-b ${cycle.color}`} />
                              <div>
                                <h3 className="font-display text-xl sm:text-2xl font-bold text-surface-900 group-hover:text-primary-600 transition-colors">
                                  {cycle.label}
                                </h3>
                                <p className="text-sm text-surface-500 mt-1">
                                  {cyclePrograms.length} filière{cyclePrograms.length > 1 ? 's' : ''} disponible{cyclePrograms.length > 1 ? 's' : ''}
                                </p>
                              </div>
                            </div>
                            <motion.div
                              animate={{ rotate: isExpanded ? 180 : 0 }}
                              transition={{ duration: 0.3 }}
                              className="w-10 h-10 rounded-xl bg-surface-100 group-hover:bg-primary-50 flex items-center justify-center flex-shrink-0"
                            >
                              <svg className="w-5 h-5 text-surface-500 group-hover:text-primary-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </motion.div>
                          </button>

                          {/* Expanded Content */}
                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
                                className="overflow-hidden"
                              >
                                <div className="px-6 sm:px-8 pb-8 pt-2">
                                  <div className={`grid gap-6 ${
                                    cyclePrograms.length === 1 ? 'max-w-lg' :
                                    cyclePrograms.length === 2 ? 'sm:grid-cols-2 max-w-3xl' :
                                    'sm:grid-cols-2 lg:grid-cols-3'
                                  }`}>
                                    {cyclePrograms.map((program, i) => (
                                      <ProgramCard key={program.id} program={program} index={i} />
                                    ))}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </ScrollReveal>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="continue"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
              >
                {/* Formation Continue */}
                <div className="max-w-3xl mx-auto text-center py-16">
                  <div className="w-20 h-20 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-8">
                    <Briefcase className="w-10 h-10 text-primary-400" />
                  </div>
                  <h2 className="font-display text-3xl font-bold text-surface-900 mb-4">
                    Formation Continue
                  </h2>
                  <p className="text-surface-500 text-lg leading-relaxed mb-6">
                    Nos programmes de formation continue sont conçus pour les professionnels 
                    souhaitant développer leurs compétences en Intelligence Artificielle, 
                    Cybersécurité et Transformation Digitale.
                  </p>
                  <p className="text-surface-500 leading-relaxed mb-8">
                    Contactez-nous pour découvrir nos programmes sur mesure, 
                    formations certifiantes et parcours de reconversion adaptés aux besoins des entreprises.
                  </p>
                  <div className="grid sm:grid-cols-3 gap-4 max-w-2xl mx-auto mb-10">
                    {['Formations certifiantes', 'Parcours sur mesure', 'Reconversion professionnelle'].map((item) => (
                      <div key={item} className="p-4 rounded-xl bg-surface-50 border border-surface-100">
                        <p className="text-sm font-semibold text-surface-700">{item}</p>
                      </div>
                    ))}
                  </div>
                  <a href="/contact" className="btn-primary inline-flex items-center gap-2">
                    Demander un programme
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </main>
  );
}
