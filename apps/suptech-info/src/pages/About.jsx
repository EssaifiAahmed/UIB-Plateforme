import { motion } from 'framer-motion';
import { Target, Users, Award, Shield, Cpu, Globe } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';

export default function About() {
  const missions = [
    { 
      icon: Target, 
      title: 'Notre Mission', 
      desc: 'Former les leaders de demain dans les domaines des sciences informatiques et des technologies digitales au Maroc.',
      image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80'
    },
    { 
      icon: Globe, 
      title: 'Notre Vision', 
      desc: 'Devenir le pôle d\'excellence technologique de référence en Afrique, alliant recherche, innovation et entrepreneuriat.',
      image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80'
    },
    { 
      icon: Users, 
      title: 'Nos Valeurs', 
      desc: 'Excellence, intégrité, innovation et engagement social pour un impact positif sur la société marocaine.',
      image: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80'
    },
  ];

  return (
    <main>
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 gradient-bg" />
        <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        <div className="container-custom section-padding relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-accent-400 mb-4">À Propos</span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              SupTech <span className="text-accent-400">Sciences Informatiques</span>
            </h1>
            <p className="text-lg text-white/70 max-w-2xl leading-relaxed">
              Une institution de la Fondation de Recherche de Développement et d'Innovation en Sciences et Ingénierie (FRDISI) à utilité publique.
            </p>
          </motion.div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* Intro Section with Image */}
      <section className="py-24 bg-white overflow-hidden" id="intro">
        <div className="container-custom section-padding">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <ScrollReveal direction="left">
              <h2 className="section-title mb-6">Héritage & <span className="gradient-text">Excellence</span></h2>
              <div className="space-y-6 text-surface-600 leading-relaxed">
                <p>
                  L'École Supérieure des Sciences Informatiques et des Technologies Digitales est née d'une vision stratégique portée par la FRDISI, sous la présidence de Monsieur David André Azoulay, Conseiller de Sa Majesté le Roi Mohammed VI.
                </p>
                <p>
                  Notre institution se positionne comme un catalyseur de talents technologiques, offrant des cursus d'ingénierie d'État, de Master et de Licence reconnus pour leur rigueur académique et leur adéquation avec le marché mondial.
                </p>
                <div className="flex gap-8 pt-4">
                  <div>
                    <p className="text-3xl font-bold text-primary-600">50+</p>
                    <p className="text-xs font-bold uppercase tracking-wider text-surface-400">Partenaires</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-accent-500">100+</p>
                    <p className="text-xs font-bold uppercase tracking-wider text-surface-400">Experts</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-primary-500">17+</p>
                    <p className="text-xs font-bold uppercase tracking-wider text-surface-400">Villes</p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
            <ScrollReveal direction="right" delay={0.2}>
              <div className="relative group">
                <div className="absolute -inset-4 bg-primary-100 rounded-3xl -rotate-2 group-hover:rotate-0 transition-transform duration-500" />
                <div className="relative rounded-2xl overflow-hidden shadow-2xl aspect-[4/3]">
                  <img 
                    src="https://images.unsplash.com/photo-1523050335102-c32514d80ff5?auto=format&fit=crop&w=1000&q=80" 
                    alt="University Campus Life" 
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-primary-900/10" />
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Mission cards with images */}
      <section className="py-24 bg-surface-50" id="mission">
        <div className="container-custom section-padding">
          <div className="grid md:grid-cols-3 gap-8">
            {missions.map((item, index) => (
              <ScrollReveal key={item.title} delay={index * 0.1}>
                <div className="card-base p-0 overflow-hidden hover-lift h-full group flex flex-col">
                  <div className="h-48 overflow-hidden">
                    <img 
                      src={item.image} 
                      alt={item.title} 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  </div>
                  <div className="p-8 flex-1 flex flex-col">
                    <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-500">
                      <item.icon className="w-6 h-6 text-primary-500" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-surface-900 mb-3">{item.title}</h3>
                    <p className="text-surface-500 text-sm leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Global Impact */}
      <section className="py-24 bg-white overflow-hidden" id="impact">
        <div className="container-custom section-padding">
          <div className="glass-card rounded-[2rem] p-12 lg:p-16 relative overflow-hidden border-none shadow-premium">
            <div className="absolute inset-0 bg-gradient-to-br from-primary-600 to-primary-800 opacity-95" />
            <div className="absolute inset-0 bg-hero-pattern opacity-20" />
            <div className="relative z-10 grid lg:grid-cols-2 gap-12 items-center">
              <div className="text-white">
                <h2 className="text-3xl sm:text-4xl font-bold mb-6">Un engagement envers l'innovation marocaine</h2>
                <p className="text-white/80 leading-relaxed mb-8">
                  La Fondation est l'un des acteurs les plus actifs dans l'accompagnement à l'Entrepreneuriat et l'incubation de Start-Ups et PMEs au Maroc, avec une présence nationale sur plus de 17 préfectures.
                </p>
                <div className="space-y-4">
                  {[
                    'Délivrance de diplômes d\'ingénieur d\'État',
                    'Accompagnement personnalisé à l\'insertion',
                    'Réseau d\'experts nationaux et internationaux',
                  ].map((text) => (
                    <div key={text} className="flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full bg-accent-500 flex items-center justify-center">
                        <Award className="w-3 h-3 text-white" />
                      </div>
                      <span className="text-sm font-medium">{text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div className="h-40 rounded-2xl overflow-hidden shadow-xl">
                    <img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=500&q=80" alt="Data Science Lab" className="w-full h-full object-cover" />
                  </div>
                  <div className="h-56 rounded-2xl overflow-hidden shadow-xl">
                    <img src="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=500&q=80" alt="Cybersecurity Lab" className="w-full h-full object-cover" />
                  </div>
                </div>
                <div className="space-y-4 pt-8">
                  <div className="h-56 rounded-2xl overflow-hidden shadow-xl">
                    <img src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=500&q=80" alt="Robotics Collaboration" className="w-full h-full object-cover" />
                  </div>
                  <div className="h-40 rounded-2xl overflow-hidden shadow-xl">
                    <img src="https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=500&q=80" alt="Industrial Tech" className="w-full h-full object-cover" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
