import { 
  Users, 
  Target, 
  Heart, 
  ShieldCheck, 
  Award, 
  Building2, 
  Globe, 
  Zap,
  ArrowRight,
  Stethoscope,
  Microscope,
  Cpu
} from 'lucide-react'
import SuptechPageShell from '../components/SuptechPageShell'
import AnimatedReveal from '../components/AnimatedReveal'

export default function AboutPage() {
  const values = [
    {
      title: "Excellence Académique",
      desc: "Nous visons les plus hauts standards dans l'enseignement des sciences de la santé.",
      icon: Award,
      color: "bg-blue-50 text-blue-600"
    },
    {
      title: "Innovation Technologique",
      desc: "L'intégration du digital et de l'IA au cœur de nos pratiques pédagogiques.",
      icon: Zap,
      color: "bg-amber-50 text-amber-600"
    },
    {
      title: "Éthique & Humanisme",
      desc: "Former des soignants dotés d'une conscience morale et d'une empathie profonde.",
      icon: Heart,
      color: "bg-rose-50 text-rose-600"
    },
    {
      title: "Engagement Sociétal",
      desc: "Contribuer activement à l'amélioration du système de santé national.",
      icon: Globe,
      color: "bg-emerald-50 text-emerald-600"
    }
  ];

  return (
    <SuptechPageShell>
      {/* Hero Section */}
      <section className="relative pt-40 pb-24 bg-primary-950 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary-500 rounded-full blur-[100px]" />
        </div>
        <div className="relative z-10 mx-auto max-w-7xl px-6 text-center">
          <AnimatedReveal>
            <h1 className="text-5xl md:text-7xl font-black text-white mb-6">
              À Propos de <span className="text-primary-400">Suptech Santé</span>
            </h1>
            <p className="text-xl text-white/70 max-w-3xl mx-auto leading-relaxed">
              Bâtir l'avenir de la santé au Maroc à travers l'excellence académique et l'innovation technologique.
            </p>
          </AnimatedReveal>
        </div>
      </section>

      {/* Intro Section */}
      <section className="py-24 bg-white">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <AnimatedReveal>
              <div>
                <h2 className="text-4xl font-black text-primary-950 mb-8 leading-tight">
                  Une Vision <span className="text-primary-500">Pionnière</span> dans l'Éducation Médicale
                </h2>
                <div className="space-y-6 text-lg text-surface-500 leading-relaxed">
                  <p>
                    Suptech Santé est né d'une volonté forte : celle de transformer le paysage de la formation en santé au Maroc. Face aux mutations rapides du secteur, nous avons conçu un modèle qui unit les sciences médicales aux technologies de pointe.
                  </p>
                  <p>
                    Notre institution ne se contente pas de transmettre des connaissances ; elle forge des esprits critiques, des mains expertes et des cœurs engagés. Nous croyons que la technologie doit être au service de l'humain, et c'est cette philosophie qui guide chacun de nos programmes.
                  </p>
                </div>
              </div>
            </AnimatedReveal>
            <AnimatedReveal delay={0.2}>
              <div className="relative">
                <div className="absolute -inset-4 bg-primary-100 rounded-[3rem] -rotate-3" />
                <div className="relative rounded-[3rem] overflow-hidden shadow-2xl">
                  <img 
                    src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=2070" 
                    alt="Campus Suptech" 
                    className="w-full aspect-[4/3] object-cover"
                  />
                </div>
              </div>
            </AnimatedReveal>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-24 bg-surface-50">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid md:grid-cols-2 gap-12">
            <AnimatedReveal>
              <div className="bg-white p-12 rounded-[3rem] border border-surface-100 shadow-xl h-full">
                <div className="w-16 h-16 bg-primary-100 text-primary-600 rounded-2xl flex items-center justify-center mb-8">
                  <Target size={32} />
                </div>
                <h3 className="text-3xl font-black text-primary-900 mb-6">Notre Mission</h3>
                <p className="text-lg text-surface-500 leading-relaxed">
                  Offrir une formation d'excellence qui combine expertise clinique, maîtrise technologique et éthique professionnelle. Nous préparons nos étudiants à devenir des acteurs clés de la transformation du système de santé.
                </p>
              </div>
            </AnimatedReveal>
            <AnimatedReveal delay={0.2}>
              <div className="bg-white p-12 rounded-[3rem] border border-surface-100 shadow-xl h-full">
                <div className="w-16 h-16 bg-secondary-100 text-secondary-600 rounded-2xl flex items-center justify-center mb-8">
                  <ShieldCheck size={32} />
                </div>
                <h3 className="text-3xl font-black text-primary-900 mb-6">Notre Vision</h3>
                <p className="text-lg text-surface-500 leading-relaxed">
                  Devenir le pôle académique de référence en Afrique pour les technologies de santé, reconnu pour la qualité de sa recherche, l'agilité de ses programmes et l'impact de ses diplômés.
                </p>
              </div>
            </AnimatedReveal>
          </div>
        </div>
      </section>

      {/* Values Grid */}
      <section className="py-24 bg-white">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <AnimatedReveal>
              <h2 className="text-4xl font-black text-primary-950 mb-4">Nos Valeurs Fondamentales</h2>
              <p className="text-lg text-surface-500">Les principes qui dirigent nos actions et inspirent nos étudiants au quotidien.</p>
            </AnimatedReveal>
          </div>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((val, i) => (
              <AnimatedReveal key={val.title} delay={i * 0.1}>
                <div className="p-8 rounded-3xl border border-surface-100 bg-white hover:border-primary-200 hover:shadow-xl transition-all h-full text-center group">
                  <div className={`w-14 h-14 ${val.color} rounded-2xl flex items-center justify-center mb-6 mx-auto group-hover:scale-110 transition-transform`}>
                    <val.icon size={28} />
                  </div>
                  <h4 className="font-bold text-primary-900 mb-3">{val.title}</h4>
                  <p className="text-sm text-surface-500 leading-relaxed">{val.desc}</p>
                </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Why Us Section */}
      <section className="py-24 bg-primary-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 h-[500px] w-[500px] rounded-full bg-primary-500 blur-[150px]" />
          <div className="absolute bottom-0 left-0 h-[500px] w-[500px] rounded-full bg-secondary-500 blur-[150px]" />
        </div>
        
        <div className="mx-auto max-w-7xl px-6 relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <AnimatedReveal>
              <div>
                <h2 className="text-4xl font-black mb-8 leading-tight">Pourquoi choisir <span className="text-primary-400">Suptech Santé</span> ?</h2>
                <div className="space-y-8">
                  {[
                    { t: "Corps Professoral d'Excellence", d: "Des experts nationaux et internationaux issus du monde académique et professionnel.", i: Users },
                    { t: "Infrastructures de Pointe", d: "Des laboratoires de robotique, d'imagerie et de simulation médicale uniques au Maroc.", i: Microscope },
                    { t: "Partenariats Stratégiques", d: "Accès privilégié aux meilleurs CHU et cliniques pour une immersion clinique totale.", i: Building2 },
                    { t: "Employabilité Garantie", d: "Un taux d'insertion professionnelle de plus de 95% dès la première année.", i: Award }
                  ].map((item, idx) => (
                    <div key={idx} className="flex gap-6">
                      <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-primary-400">
                        <item.i size={24} />
                      </div>
                      <div>
                        <h4 className="text-xl font-bold mb-2">{item.t}</h4>
                        <p className="text-primary-100/70">{item.d}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </AnimatedReveal>
            <AnimatedReveal delay={0.3}>
              <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-12 rounded-[3rem]">
                <h3 className="text-2xl font-black mb-8 text-center text-primary-400 uppercase tracking-widest">Nos Chiffres Clés</h3>
                <div className="grid grid-cols-2 gap-12">
                  <div className="text-center">
                    <div className="text-5xl font-black text-white mb-2">98%</div>
                    <div className="text-xs font-bold text-white/50 uppercase tracking-widest">Employabilité</div>
                  </div>
                  <div className="text-center">
                    <div className="text-5xl font-black text-white mb-2">15+</div>
                    <div className="text-xs font-bold text-white/50 uppercase tracking-widest">Partenaires CHU</div>
                  </div>
                  <div className="text-center">
                    <div className="text-5xl font-black text-white mb-2">2500</div>
                    <div className="text-xs font-bold text-white/50 uppercase tracking-widest">Étudiants</div>
                  </div>
                  <div className="text-center">
                    <div className="text-5xl font-black text-white mb-2">100%</div>
                    <div className="text-xs font-bold text-white/50 uppercase tracking-widest">Accompagnement</div>
                  </div>
                </div>
                <div className="mt-12 pt-12 border-t border-white/10">
                  <p className="text-center italic text-white/40 font-medium">
                    "L'excellence n'est pas un acte, mais une habitude."
                  </p>
                </div>
              </div>
            </AnimatedReveal>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 bg-white text-center">
        <div className="mx-auto max-w-4xl px-6">
          <AnimatedReveal>
            <h2 className="text-4xl font-black text-primary-950 mb-8">Construisez votre futur avec nous</h2>
            <p className="text-xl text-surface-500 mb-12">
              Que vous soyez bachelier ou professionnel, nous avons un parcours adapté à vos ambitions.
            </p>
            <div className="flex flex-wrap justify-center gap-6">
              <a href="http://localhost:5173/inscription" className="px-12 py-4 bg-primary-500 text-white font-black rounded-full hover:bg-primary-600 transition-all shadow-xl">
                Candidater maintenant
              </a>
              <a href="/formation-initiale" className="px-12 py-4 bg-transparent border-2 border-primary-500 text-primary-500 font-black rounded-full hover:bg-primary-50 transition-all">
                Voir nos formations
              </a>
            </div>
          </AnimatedReveal>
        </div>
      </section>
    </SuptechPageShell>
  )
}
