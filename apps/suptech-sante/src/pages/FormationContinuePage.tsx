import { Link } from 'react-router-dom'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Briefcase, ChevronDown, FileText, User, ExternalLink, Clock, Users, Award, ArrowRight } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { fetchFormations } from '../lib/api'
import SuptechPageShell from '../components/SuptechPageShell'
import AnimatedReveal from '../components/AnimatedReveal'

export default function FormationContinuePage() {
  const [isExpanded, setIsExpanded] = useState(true);
  
  const { data: formations = [], isLoading } = useQuery({
    queryKey: ['formations'],
    queryFn: fetchFormations
  });

  const filieresData = formations.map((f: any) => ({
    code: f.code,
    nom: f.nom,
    type: f.type,
    chef: f.chefDeFiliere || 'Non défini',
    campuses: ['Essaouira'] // On peut rendre ça dynamique plus tard
  }));

  const mastersData = filieresData.filter((f: any) => f.type === 'MASTER');

  return (
    <SuptechPageShell>
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden bg-secondary-950">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-96 h-96 bg-secondary-500 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-primary-500 rounded-full blur-[100px]" />
        </div>
        
        <div className="relative z-10 mx-auto max-w-7xl px-6 text-center">
          <AnimatedReveal>
            <h1 className="text-5xl md:text-7xl font-black text-white mb-6">
              Formation <span className="text-secondary-400">Continue</span>
            </h1>
            <p className="text-xl text-white/70 max-w-2xl mx-auto mb-12">
              Programmes d'excellence pour professionnels. Accélérez votre carrière avec nos Masters spécialisés.
            </p>
          </AnimatedReveal>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-16 bg-white border-b border-surface-100">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-8 md:grid-cols-3">
            {[
              { title: 'Flexibilité', desc: 'Horaires adaptés aux contraintes professionnelles.' },
              { title: 'Réseautage', desc: 'Rencontrez des experts et élargissez votre réseau.' },
              { title: 'Expertise', desc: 'Intervenants issus du monde de l\'entreprise.' },
            ].map((item, i) => (
              <AnimatedReveal key={item.title} delay={i * 0.1}>
                  <div>
                    <h3 className="font-bold text-primary-900 mb-1">{item.title}</h3>
                    <p className="text-sm text-surface-500">{item.desc}</p>
                  </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-24 bg-surface-50">
        <div className="mx-auto max-w-6xl px-6">
          
          <AnimatedReveal>
            <div className={`overflow-hidden rounded-[2.5rem] bg-white border transition-all duration-500 ${isExpanded ? 'border-secondary-300 shadow-2xl' : 'border-surface-200 shadow-lg'}`}>
              
              {/* Header Card */}
              <div className="flex flex-col lg:flex-row items-stretch">
                <div className="lg:w-1/3 relative overflow-hidden h-48 lg:h-auto">
                  <img 
                    src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=2070" 
                    className="h-full w-full object-cover" 
                    alt="Masters Professionnels"
                  />
                  <div className="absolute inset-0 bg-secondary-900/40" />
                </div>

                <div className="lg:w-2/3 p-8 lg:p-12 flex flex-col justify-center">
                  <div className="flex items-center gap-4 mb-6">
                    <h2 className="text-2xl lg:text-3xl font-black text-primary-900">
                      Masters Professionnels
                    </h2>
                  </div>
                  
                  <p className="text-lg text-surface-500 mb-8 leading-relaxed">
                    Découvrez nos parcours de Master (M1 & M2) spécialement conçus pour les cadres et techniciens en activité souhaitant valider leurs acquis ou se spécialiser.
                  </p>

                  <div className="flex items-center justify-between">
                    <button 
                      onClick={() => setIsExpanded(!isExpanded)}
                      className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-bold transition-all ${isExpanded ? 'bg-secondary-900 text-white' : 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100'}`}
                    >
                      {isExpanded ? 'Masquer les filières' : 'Découvrir nos filières'}
                      <motion.div animate={{ rotate: isExpanded ? 180 : 0 }}>
                        <ChevronDown size={20} />
                      </motion.div>
                    </button>
                    <span className="hidden sm:block text-sm font-bold text-surface-400 uppercase tracking-widest">
                      {mastersData.length} Filières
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
                    className="border-t border-surface-100 bg-surface-50/50"
                  >
                    <div className="p-8 lg:p-12 space-y-6">
                      {isLoading ? (
                        <div className="text-center py-12 text-surface-500 font-medium">Chargement des masters...</div>
                      ) : mastersData.length === 0 ? (
                        <div className="text-center py-12 text-surface-500 font-medium">Aucun master trouvé.</div>
                      ) : mastersData.map((f: any, fi: number) => (
                        <motion.div
                          key={f.code}
                          initial={{ x: -20, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{ delay: fi * 0.05 }}
                        >
                          <Link
                            to={`/formation/${f.code}`}
                            className="flex flex-col sm:flex-row items-center justify-between bg-white p-6 rounded-2xl border border-surface-200 shadow-sm hover:border-secondary-300 hover:shadow-md transition-all group/item"
                          >
                            <div className="flex flex-col gap-1 mb-4 sm:mb-0 text-center sm:text-left">
                              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                                <h3 className="text-lg font-black text-primary-900 group-hover/item:text-secondary-600 transition-colors">{f.nom}</h3>
                                <div className="flex gap-1">
                                  {f.campuses.map(c => (
                                    <span key={c} className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter ${c === 'Essaouira' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                                      {c}
                                    </span>
                                  ))}
                                </div>
                              </div>
                              <div className="flex items-center justify-center sm:justify-start gap-4 text-sm text-surface-500">
                                <span className="font-medium">Chef: {f.chef}</span>
                                <span className="text-surface-300">•</span>
                                <span className="font-bold text-secondary-500">{f.code}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 text-secondary-500 font-bold text-sm">
                              Voir les détails
                              <ArrowRight size={16} className="transition-transform group-hover/item:translate-x-1" />
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </AnimatedReveal>

        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-primary-900 text-white text-center">
        <div className="mx-auto max-w-4xl px-6">
          <AnimatedReveal>
            <h2 className="text-4xl font-black mb-8">Prêt à booster votre carrière ?</h2>
            <p className="text-xl text-primary-100/70 mb-12">
              Inscrivez-vous dès aujourd'hui ou contactez nos experts pour une étude personnalisée de votre projet.
            </p>
            <a 
              href="http://localhost:5173/inscription"
              className="px-12 py-4 bg-secondary-500 text-white font-black text-lg rounded-full hover:bg-secondary-600 transition-all shadow-xl inline-block"
            >
              Inscrivez-vous
            </a>
          </AnimatedReveal>
        </div>
      </section>
    </SuptechPageShell>
  )
}
