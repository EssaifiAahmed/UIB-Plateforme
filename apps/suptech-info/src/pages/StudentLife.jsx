import { motion } from 'framer-motion';
import { Users, Coffee, Music, Palette, Dumbbell, Code } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';

export default function StudentLife() {
  const activities = [
    { 
      icon: Code, 
      title: 'Clubs Technologiques', 
      description: 'Développement, robotique, et IA. Nos étudiants participent à des projets innovants et des compétitions internationales.',
      image: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=800&q=80'
    },
    { 
      icon: Users, 
      title: 'Hackathons & Concours', 
      description: 'Mettez vos compétences à l\'épreuve lors de marathons de programmation nationaux et internationaux.',
      image: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=800&q=80'
    },
    { 
      icon: Coffee, 
      title: 'Espaces de Co-working', 
      description: 'Des espaces modernes et connectés pour favoriser la collaboration, l\'échange et la créativité entre étudiants.',
      image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80'
    },
    { 
      icon: Dumbbell, 
      title: 'Sport & Bien-être', 
      description: 'Un esprit sain dans un corps sain. Profitez de nos infrastructures sportives et de nos programmes bien-être.',
      image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80'
    },
    { 
      icon: Music, 
      title: 'Événements & Culture', 
      description: 'Conférences, séminaires, et sorties culturelles pour enrichir votre parcours universitaire.',
      image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80'
    },
    { 
      icon: Palette, 
      title: 'Soft Skills & Leadership', 
      description: 'Développez vos compétences en communication et leadership à travers notre vie associative active.',
      image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=800&q=80'
    },
  ];

  return (
    <main>
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 gradient-bg" />
        <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        <div className="container-custom section-padding relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-accent-400 mb-4">Campus</span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Vie <span className="text-accent-400">Étudiante</span>
            </h1>
            <p className="text-lg text-white/70 max-w-2xl leading-relaxed">
              L'excellence ne se limite pas aux salles de cours. Découvrez une vie de campus riche, dynamique et tournée vers l'innovation.
            </p>
          </motion.div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* Activities with Images */}
      <section className="py-24 bg-white" id="activities">
        <div className="container-custom section-padding">
          <ScrollReveal className="text-center mb-16">
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-500 mb-4">Expérience Campus</span>
            <h2 className="section-title mb-4">Plus qu'un <span className="gradient-text">diplôme</span>, un parcours</h2>
            <p className="section-subtitle mx-auto">S'épanouir, innover et construire son futur au sein d'une communauté dynamique.</p>
          </ScrollReveal>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {activities.map((activity, index) => (
              <ScrollReveal key={activity.title} delay={index * 0.1}>
                <div className="card-base p-0 overflow-hidden group hover-lift h-full flex flex-col">
                  {/* Image above */}
                  <div className="h-52 overflow-hidden relative">
                    <img 
                      src={activity.image} 
                      alt={activity.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                    <div className="absolute bottom-4 left-4 w-10 h-10 rounded-xl bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-lg">
                      <activity.icon className="w-5 h-5 text-primary-500" />
                    </div>
                  </div>
                  
                  {/* Info below */}
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="font-display text-xl font-bold text-surface-900 mb-3 group-hover:text-primary-600 transition-colors">{activity.title}</h3>
                    <p className="text-surface-500 text-sm leading-relaxed">{activity.description}</p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Campus Facilities */}
      <section className="py-24 bg-surface-50" id="campus-life">
        <div className="container-custom section-padding">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <ScrollReveal direction="left">
              <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-500 mb-4">Infrastructures</span>
              <h2 className="section-title mb-6">Un environnement propice à <span className="gradient-text">l'innovation</span></h2>
              <div className="space-y-6">
                {[
                  { title: 'Laboratoires de Pointe', desc: 'Salles serveurs, labs de cybersécurité et clusters de calcul pour l\'intelligence artificielle.' },
                  { title: 'Bibliothèque Digitale', desc: 'Accès à des milliers de ressources numériques, journaux scientifiques et bases de données.' },
                  { title: 'Accompagnement Startup', desc: 'Incubateur intégré pour transformer vos projets de fin d\'études en entreprises viables.' },
                ].map((item) => (
                  <div key={item.title} className="flex gap-4">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-2 flex-shrink-0" />
                    <div>
                      <h4 className="font-bold text-surface-900">{item.title}</h4>
                      <p className="text-sm text-surface-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollReveal>
            
            <ScrollReveal direction="right" delay={0.2}>
              <div className="relative rounded-3xl overflow-hidden shadow-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1000&q=80" 
                  alt="Modern Campus Library" 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-primary-900/10" />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </main>
  );
}
