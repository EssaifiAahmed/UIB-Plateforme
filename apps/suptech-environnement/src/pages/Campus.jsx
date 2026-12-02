import { motion } from 'framer-motion';
import { MapPin, Users, Lightbulb, Gamepad2, Trophy, MonitorPlay } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';

export default function Campus() {
  const strengths = [
    { title: '+100 Experts', desc: 'Professeurs et professionnels de haut niveau.', icon: Users },
    { title: '+50 Partenaires', desc: 'Réseau d\'entreprises et institutions académiques.', icon: MapPin },
    { title: 'Innovation & Recherche', desc: 'Laboratoires de pointe pour la R&D.', icon: Lightbulb },
    { title: 'Incubation Startups', desc: 'Accompagnement et soutien aux PME.', icon: Trophy },
  ];

  const activities = [
    { title: 'Échecs', icon: Trophy, desc: 'Club d\'échecs stratégique avec tournois réguliers.', color: 'bg-amber-50 text-amber-600' },
    { title: 'Gaming', icon: MonitorPlay, desc: 'Espace E-sport et gaming pour se détendre.', color: 'bg-purple-50 text-purple-600' },
    { title: 'Ping-Pong', icon: Gamepad2, desc: 'Tables de tennis de table accessibles à tous.', color: 'bg-blue-50 text-blue-600' },
  ];

  return (
    <main>
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-surface-950">
          <img src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1920&q=80" alt="Campus Mohammedia" className="w-full h-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-surface-900/60 to-transparent" />
        </div>
        <div className="container-custom section-padding relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-sm font-medium text-white mb-6">
              <MapPin className="w-4 h-4 text-primary-400" /> Campus Principal : Mohammedia
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">La Vie de <span className="text-primary-400">Campus</span></h1>
            <p className="text-lg text-white/70 max-w-2xl">Un environnement dynamique au cœur de Mohammedia, propice à l'apprentissage et à l'épanouissement.</p>
          </motion.div>
        </div>
      </section>

      <section className="py-24 bg-white">
        <div className="container-custom section-padding">
          <ScrollReveal className="text-center mb-16">
            <h2 className="section-title mb-4">Points forts de <span className="gradient-text">l'école</span></h2>
            <p className="section-subtitle mx-auto">Un écosystème conçu pour la réussite académique et professionnelle.</p>
          </ScrollReveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
            {strengths.map((item, i) => (
              <ScrollReveal key={item.title} delay={i * 0.1}>
                <div className="card-base p-8 text-center h-full hover:border-primary-300 group">
                  <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                    <item.icon className="w-8 h-8 text-primary-600" />
                  </div>
                  <h3 className="font-bold text-lg text-surface-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-surface-500 leading-relaxed">{item.desc}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 bg-surface-50 relative overflow-hidden">
        <div className="absolute inset-0 bg-hero-pattern opacity-50" />
        <div className="container-custom section-padding relative">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <ScrollReveal direction="left">
              <h2 className="section-title mb-6">Vie Étudiante & <span className="gradient-text">Activités Parascolaires</span></h2>
              <p className="text-surface-600 leading-relaxed mb-6">
                Le campus de Mohammedia offre un environnement dynamique et une vie étudiante active. Au-delà des cours, nous encourageons nos étudiants à participer à diverses activités pour favoriser la créativité et le bien-être.
              </p>
              <p className="text-surface-600 leading-relaxed mb-8">
                Des espaces sociaux étudiants, incluant des salles de jeux, sont à votre disposition pour décompresser et créer des liens avec vos camarades.
              </p>
              
              <div className="grid sm:grid-cols-3 gap-4">
                {activities.map((act) => (
                  <div key={act.title} className="bg-white p-5 rounded-2xl border border-surface-100 shadow-sm text-center">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3 ${act.color}`}>
                      <act.icon className="w-6 h-6" />
                    </div>
                    <h4 className="font-bold text-surface-900 text-sm mb-1">{act.title}</h4>
                  </div>
                ))}
              </div>
            </ScrollReveal>

            <ScrollReveal direction="right" delay={0.2}>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div className="rounded-2xl overflow-hidden shadow-lg h-64">
                    <img src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=600&q=80" alt="Students collaborating" className="w-full h-full object-cover" />
                  </div>
                  <div className="rounded-2xl overflow-hidden shadow-lg h-40">
                    <img src="https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=600&q=80" alt="Gaming room" className="w-full h-full object-cover" />
                  </div>
                </div>
                <div className="space-y-4 pt-8">
                  <div className="rounded-2xl overflow-hidden shadow-lg h-40">
                    <img src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=600&q=80" alt="Sports" className="w-full h-full object-cover" />
                  </div>
                  <div className="rounded-2xl overflow-hidden shadow-lg h-64">
                    <img src="https://images.unsplash.com/photo-1525926477800-7a3b10316ac6?auto=format&fit=crop&w=600&q=80" alt="Campus space" className="w-full h-full object-cover" />
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </main>
  );
}
