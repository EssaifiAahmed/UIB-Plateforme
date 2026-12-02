import { motion } from 'framer-motion';
import { Target, Globe, Users, Award } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';

const missions = [
  { icon: Target, title: 'Notre Mission', desc: 'Former les leaders en technologies environnementales au Maroc.', image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80' },
  { icon: Globe, title: 'Notre Vision', desc: 'Pôle d\'excellence en technologies environnementales en Afrique.', image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80' },
  { icon: Users, title: 'Nos Valeurs', desc: 'Excellence, innovation et engagement envers le développement durable.', image: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80' },
];

export default function About() {
  return (
    <main>
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 gradient-bg" />
        <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        <div className="container-custom section-padding relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-300 mb-4">À Propos</span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">SupTech <span className="text-primary-300">Environnement</span></h1>
            <p className="text-lg text-white/70 max-w-2xl">École Supérieure de Technologie de l'Eau, de l'Énergie et de Développement Durable.</p>
          </motion.div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </section>

      <section className="py-24 bg-white overflow-hidden">
        <div className="container-custom section-padding">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <ScrollReveal direction="left">
              <h2 className="section-title mb-6">Héritage & <span className="gradient-text">Excellence</span></h2>
              <p className="text-surface-600 leading-relaxed mb-6">SUPTECH-ENVIRONNEMENT est une école de référence dans la formation en technologies environnementales et énergétiques, proposant des programmes d'ingénierie, de master et de technicien.</p>
              <p className="text-surface-600 leading-relaxed mb-6">Issue de la Fondation de Recherche de Développement et d'Innovation en Sciences et Ingénierie, présidée par Monsieur David André Azoulay sous la tutelle de Sa Majesté Mohammed VI.</p>
              <div className="flex gap-8 pt-4">
                <div><p className="text-3xl font-bold text-primary-600">50+</p><p className="text-xs font-bold uppercase text-surface-400">Partenaires</p></div>
                <div><p className="text-3xl font-bold text-primary-500">100+</p><p className="text-xs font-bold uppercase text-surface-400">Experts</p></div>
                <div><p className="text-3xl font-bold text-primary-600">17+</p><p className="text-xs font-bold uppercase text-surface-400">Villes</p></div>
              </div>
            </ScrollReveal>
            <ScrollReveal direction="right" delay={0.2}>
              <div className="relative group">
                <div className="absolute -inset-4 bg-primary-100 rounded-3xl -rotate-2 group-hover:rotate-0 transition-transform duration-500" />
                <div className="relative rounded-2xl overflow-hidden shadow-2xl aspect-[4/3]">
                  <img src="https://images.unsplash.com/photo-1497436072909-60f360e1d4b1?auto=format&fit=crop&w=1000&q=80" alt="Environment" className="w-full h-full object-cover" />
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      <section className="py-24 bg-surface-50">
        <div className="container-custom section-padding">
          <div className="grid md:grid-cols-3 gap-8">
            {missions.map((item, i) => (
              <ScrollReveal key={item.title} delay={i * 0.1}>
                <div className="card-base p-0 overflow-hidden hover-lift h-full group flex flex-col">
                  <div className="h-48 overflow-hidden"><img src={item.image} alt={item.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" /></div>
                  <div className="p-8 flex-1">
                    <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center mb-5"><item.icon className="w-6 h-6 text-primary-500" /></div>
                    <h3 className="font-display text-xl font-bold text-surface-900 mb-3">{item.title}</h3>
                    <p className="text-surface-500 text-sm leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
