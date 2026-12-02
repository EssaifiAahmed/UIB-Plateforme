import { useState } from 'react';
import { motion } from 'framer-motion';
import ScrollReveal from '../components/ScrollReveal';
import { BookOpen, Target, Droplets, Leaf, Sun } from 'lucide-react';
import ProgramCard from '../components/ProgramCard';
import { useQuery } from '@tanstack/react-query';
import { fetchFormations } from '../lib/api';

const cycles = ['Tous', 'Cycle Préparatoire', 'Cycle Licence', 'Cycle Ingénieur', 'Cycle Master'];

export default function Programs() {
  const [activeCycle, setActiveCycle] = useState('Tous');
  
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

  const filtered = activeCycle === 'Tous' ? mappedPrograms : mappedPrograms.filter(p => p.cycle === activeCycle);

  return (
    <main>
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 gradient-bg" />
        <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        <div className="container-custom section-padding relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-300 mb-4">Formations</span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">Nos <span className="text-primary-300">Formations</span></h1>
            <p className="text-lg text-white/70 max-w-2xl">Des formations d'excellence en technologies de l'eau, de l'énergie et du développement durable.</p>
          </motion.div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </section>

      <section className="py-24 bg-white">
        <div className="container-custom section-padding">
          <div className="flex flex-wrap gap-3 mb-12 justify-center">
            {cycles.map(c => (
              <button key={c} onClick={() => setActiveCycle(c)} className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${activeCycle === c ? 'bg-primary-600 text-white shadow-lg' : 'bg-surface-100 text-surface-600 hover:bg-primary-50 hover:text-primary-600'}`}>{c}</button>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {isLoading ? (
                <div className="col-span-full text-center py-12 text-surface-500 font-medium">Chargement des formations...</div>
            ) : filtered.length === 0 ? (
                <div className="col-span-full text-center py-12 text-surface-500 font-medium">Aucune formation trouvée.</div>
            ) : filtered.map((p, i) => <ProgramCard key={p.id} program={p} index={i} />)}
          </div>
        </div>
      </section>
    </main>
  );
}
