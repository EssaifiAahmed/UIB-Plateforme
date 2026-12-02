import { Link } from 'react-router-dom'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  GraduationCap,
  BookOpen,
  Microscope,
  Briefcase,
  ChevronDown,
  ArrowRight
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { fetchFormations } from '../lib/api'
import SuptechPageShell from '../components/SuptechPageShell'
import AnimatedReveal from '../components/AnimatedReveal'

const cycles = [
  {
    id: 'CLASSE_PREPA',
    title: 'Cycle Classe Préparatoire',
    description: 'Une préparation intensive pour intégrer les grandes écoles d\'ingénieurs.',
    icon: BookOpen,
    color: 'from-blue-500 to-indigo-600',
    image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&q=80&w=2070'
  },
  {
    id: 'CYCLE_INGENIEUR',
    title: 'Cycle Ingénieur',
    description: 'Formation d\'ingénieur d\'état en 3 ans après Bac+2.',
    icon: Microscope,
    color: 'from-emerald-500 to-teal-600',
    image: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=2070'
  },
  {
    id: 'LICENCE',
    title: 'Licence',
    description: 'Diplômes de Licence Professionnelle en 3 ans.',
    icon: GraduationCap,
    color: 'from-amber-500 to-orange-600',
    image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=2070'
  },
  {
    id: 'MASTER',
    title: 'Master',
    description: 'Masters spécialisés et de recherche en 2 ans.',
    icon: Briefcase,
    color: 'from-rose-500 to-red-600',
    image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=2053'
  },
];

export default function FormationPage() {
  const [expandedCycle, setExpandedCycle] = useState<string | null>(null);

  const { data: formations = [], isLoading } = useQuery({
    queryKey: ['formations'],
    queryFn: fetchFormations
  });

  const toggleCycle = (id: string) => {
    setExpandedCycle(expandedCycle === id ? null : id);
  };

  const filieresData = formations.map((f: any) => ({
    code: f.code,
    nom: f.nom,
    type: f.type,
    chef: f.chefDeFiliere || 'Non défini',
    campuses: ['Essaouira'] // On peut rendre ça dynamique plus tard
  }));

  return (
    <SuptechPageShell>
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden bg-primary-950">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary-500 rounded-full blur-[100px]" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-6">
          <AnimatedReveal>
            <h1 className="text-5xl md:text-7xl font-black text-white mb-6 text-center">
              Nos <span className="text-primary-400">Formations</span>
            </h1>
            <p className="text-xl text-white/70 max-w-2xl mx-auto text-center">
              Explorez nos cycles de formation et découvrez les filières d'excellence de Suptech Santé.
            </p>
          </AnimatedReveal>
        </div>
      </section>

      {/* Cycles Section */}
      <section className="py-24 bg-surface-50">
        <div className="mx-auto max-w-6xl px-6">
          <div className="space-y-8">
            {isLoading ? (
               <div className="text-center py-12 text-surface-500 font-medium">Chargement des formations...</div>
            ) : cycles.map((cycle, i) => {
              const cycleFilieres = filieresData.filter((f: any) => f.type === cycle.id);
              const isExpanded = expandedCycle === cycle.id;

              return (
                <AnimatedReveal key={cycle.id} delay={i * 0.1}>
                  <div className={`group overflow-hidden rounded-[2.5rem] bg-white border transition-all duration-500 ${isExpanded ? 'border-primary-300 shadow-2xl scale-[1.02]' : 'border-surface-200 shadow-lg hover:border-primary-200'}`}>

                    {/* Cycle Header/Card */}
                    <div className="flex flex-col lg:flex-row items-stretch">
                      {/* Image side */}
                      <div className="lg:w-1/3 relative overflow-hidden h-48 lg:h-auto">
                        <img
                          src={cycle.image}
                          alt={cycle.title}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                        <div className={`absolute inset-0 bg-gradient-to-br ${cycle.color} opacity-30`} />
                      </div>

                      {/* Content side */}
                      <div className="lg:w-2/3 p-8 lg:p-12 flex flex-col justify-center">
                        <div className="flex items-center gap-4 mb-6">
                          <h2 className="text-2xl lg:text-3xl font-black text-primary-900">
                            {cycle.title}
                          </h2>
                        </div>

                        <p className="text-lg text-surface-500 mb-8 leading-relaxed">
                          {cycle.description}
                        </p>

                        <div className="flex items-center justify-between">
                          {cycle.id === 'CLASSE_PREPA' ? (
                            <button
                              className="flex items-center gap-3 px-8 py-4 rounded-2xl font-bold bg-primary-500 text-white hover:bg-primary-600 transition-all shadow-lg shadow-primary-500/20"
                            >
                              Télécharger la brochure
                            </button>
                          ) : (
                            <button
                              onClick={() => toggleCycle(cycle.id)}
                              className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-bold transition-all ${isExpanded ? 'bg-primary-900 text-white' : 'bg-primary-50 text-primary-600 hover:bg-primary-100'}`}
                            >
                              {isExpanded ? 'Masquer les filières' : 'Découvrir nos filières'}
                              <motion.div
                                animate={{ rotate: isExpanded ? 180 : 0 }}
                                transition={{ duration: 0.3 }}
                              >
                                <ChevronDown size={20} />
                              </motion.div>
                            </button>
                          )}

                          <span className="hidden sm:block text-sm font-bold text-surface-400 uppercase tracking-widest">
                            {cycle.id === 'CLASSE_PREPA' ? 'Tronc Commun' : `${cycleFilieres.length} Filières`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Dropdown Content */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                          className="border-t border-surface-100 bg-surface-50/50"
                        >
                          <div className="p-8 lg:p-12">
                            <div className="grid gap-6">
                              {cycleFilieres.length > 0 ? (
                                cycleFilieres.map((f, fi) => (
                                  <motion.div
                                    key={f.code}
                                    initial={{ x: -20, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    transition={{ delay: fi * 0.05 }}
                                  >
                                    <Link
                                      to={`/formation/${f.code}`}
                                      className="flex flex-col sm:flex-row items-center justify-between bg-white p-6 rounded-2xl border border-surface-200 shadow-sm hover:border-primary-300 hover:shadow-md transition-all group/item"
                                    >
                                      <div className="flex flex-col gap-1 mb-4 sm:mb-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                          <h3 className="text-lg font-black text-primary-900 group-hover/item:text-primary-600 transition-colors">{f.nom}</h3>
                                          <div className="flex gap-1">
                                            {f.campuses.map(c => (
                                              <span key={c} className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter ${c === 'Essaouira' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                                                {c}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm text-surface-500">
                                          <span className="font-medium">Chef: {f.chef}</span>
                                          <span className="text-surface-300">•</span>
                                          <span className="font-bold text-primary-500">{f.code}</span>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-2 text-primary-500 font-bold text-sm">
                                        Voir les détails
                                        <ArrowRight size={16} className="transition-transform group-hover/item:translate-x-1" />
                                      </div>
                                    </Link>
                                  </motion.div>
                                ))
                              ) : (
                                <div className="text-center py-12 text-surface-400 italic bg-white rounded-2xl border-2 border-dashed border-surface-200">
                                  Aucun programme répertorié pour ce cycle.
                                </div>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                  </div>
                </AnimatedReveal>
              )
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 bg-primary-950 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_-20%,_var(--tw-gradient-stops))] from-primary-500/20 via-transparent to-transparent" />
        <div className="mx-auto max-w-4xl px-6 text-center relative z-10">
          <AnimatedReveal>
            <h2 className="text-4xl font-black mb-8">Prêt à nous rejoindre ?</h2>
            <p className="text-xl text-white/60 mb-12">
              Inscrivez-vous dès maintenant pour la rentrée 2024-2025 ou contactez notre service scolarité pour plus d'informations.
            </p>
            <div className="flex flex-wrap justify-center gap-6">
              <a
                href="http://localhost:5173/inscription"
                className="px-12 py-4 bg-primary-500 text-white font-black rounded-full hover:bg-primary-600 transition-all shadow-xl"
              >
                Inscrivez-vous
              </a>
              <button className="px-12 py-4 bg-transparent border-2 border-white/20 text-white font-black rounded-full hover:bg-white/10 transition-all">
                Contactez-nous
              </button>
            </div>
          </AnimatedReveal>
        </div>
      </section>
    </SuptechPageShell>
  )
}
