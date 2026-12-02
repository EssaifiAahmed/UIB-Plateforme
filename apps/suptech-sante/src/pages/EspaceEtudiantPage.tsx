import { 
  Users, 
  Gamepad2, 
  FileText, 
  Download, 
  Info,
  Calendar,
  Coffee,
  Trophy,
  ArrowRight
} from 'lucide-react'
import SuptechPageShell from '../components/SuptechPageShell'
import AnimatedReveal from '../components/AnimatedReveal'

export default function EspaceEtudiantPage() {
  const documents = [
    { name: "RIB de l'école", desc: "Pour les virements et frais de scolarité", size: "156 KB" },
    { name: "Règlement intérieur (CP/CI)", desc: "Classes Préparatoires & Cycle d'Ingénieur", size: "1.2 MB" },
    { name: "Règlement (Licence & Master)", desc: "Formations Initiales et Continue", size: "1.1 MB" },
    { name: "Règlement Internat", desc: "Conditions de vie et de sécurité", size: "850 KB" },
    { name: "Acte de cautionnement", desc: "Formulaire d'engagement financier", size: "95 KB" },
  ]

  return (
    <SuptechPageShell>
      {/* Hero */}
      <section className="relative pt-40 pb-20 bg-primary-950 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary-500 rounded-full blur-[100px]" />
        </div>
        <div className="relative z-10 mx-auto max-w-7xl px-6">
          <AnimatedReveal>
            <h1 className="text-5xl md:text-7xl font-black text-white mb-6">
              Espace <span className="text-primary-400">Étudiant</span>
            </h1>
            <p className="text-xl text-white/70 max-w-2xl">
              Bienvenue dans votre portail d'information. Retrouvez ici tout ce qui concerne votre vie au campus, vos activités et vos documents administratifs.
            </p>
          </AnimatedReveal>
        </div>
      </section>

      {/* 1. Vie Étudiante */}
      <section id="vie-etudiante" className="py-24 bg-white">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <AnimatedReveal>
              <div>
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 rounded-full text-primary-600 font-bold text-xs uppercase tracking-widest mb-6">
                  <Info size={14} />
                  Cadre de vie
                </div>
                <h2 className="text-4xl font-black text-primary-950 mb-6 leading-tight">
                  Un environnement propice à <span className="text-primary-500">l'épanouissement</span>
                </h2>
                <p className="text-lg text-surface-500 leading-relaxed mb-8">
                  À Suptech Santé, nous croyons que la réussite académique passe par un équilibre de vie sain. Notre campus offre des espaces de travail modernes, des zones de détente et une atmosphère conviviale qui favorise l'échange et la collaboration.
                </p>
                <div className="grid grid-cols-2 gap-6">
                  <div className="p-4 bg-surface-50 rounded-2xl border border-surface-100">
                    <h4 className="font-bold text-primary-900">Événements</h4>
                    <p className="text-xs text-surface-500">Conférences et séminaires réguliers.</p>
                  </div>
                  <div className="p-4 bg-surface-50 rounded-2xl border border-surface-100">
                    <h4 className="font-bold text-primary-900">Espaces Cafétéria</h4>
                    <p className="text-xs text-surface-500">Pour vos moments de pause.</p>
                  </div>
                </div>
              </div>
            </AnimatedReveal>
            <AnimatedReveal delay={0.2}>
              <div className="relative rounded-[3rem] overflow-hidden shadow-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=2070" 
                  alt="Vie Étudiante" 
                  className="w-full h-full object-cover aspect-video hover:scale-105 transition-transform duration-700"
                />
              </div>
            </AnimatedReveal>
          </div>
        </div>
      </section>

      {/* 2. Vie Associative */}
      <section id="vie-associative" className="py-24 bg-surface-50">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
            <AnimatedReveal>
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-secondary-50 rounded-full text-secondary-600 font-bold text-xs uppercase tracking-widest mb-6">
                  <Gamepad2 size={14} />
                  Engagement & Loisirs
                </div>
                <h2 className="text-4xl font-black text-primary-950 mb-4">La vie au-delà des <span className="text-secondary-600">cours</span></h2>
                <p className="text-lg text-surface-500">
                  Découvrez nos clubs dynamiques, nos salles de jeux et nos espaces dédiés à la créativité et au sport.
                </p>
              </div>
            </AnimatedReveal>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { 
                title: "Clubs Étudiants", 
                desc: "Rejoignez le BDE, le club Robotique, ou le club Entrepreneuriat.",
                image: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=2070"
              },
              { 
                title: "Salle de Jeux", 
                desc: "Espace détente avec billard, ping-pong et consoles de jeux.",
                image: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&q=80&w=2071"
              },
              { 
                title: "Équipes Sportives", 
                desc: "Participez aux tournois inter-écoles et aux séances de sport.",
                image: "https://images.unsplash.com/photo-1541252260730-0412e8e2108e?auto=format&fit=crop&q=80&w=2074"
              },
            ].map((club, i) => (
              <AnimatedReveal key={club.title} delay={i * 0.1}>
                <div className="bg-white rounded-[2.5rem] border border-surface-100 shadow-sm hover:shadow-2xl transition-all group overflow-hidden h-full flex flex-col">
                  <div className="h-56 overflow-hidden">
                    <img 
                      src={club.image} 
                      alt={club.title} 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  </div>
                  <div className="p-8 flex flex-col flex-1">
                    <h3 className="text-2xl font-black text-primary-900 mb-4">{club.title}</h3>
                    <p className="text-surface-500 leading-relaxed mb-6 flex-1">{club.desc}</p>
                    <a href="/#about" className="flex items-center gap-2 font-bold text-secondary-600 hover:gap-3 transition-all mt-auto">
                      En savoir plus <ArrowRight size={16} />
                    </a>
                  </div>
                </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Documents Utiles */}
      <section id="documents-utiles" className="py-24 bg-white">
        <div className="mx-auto max-w-4xl px-6">
          <AnimatedReveal>
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full text-emerald-600 font-bold text-xs uppercase tracking-widest mb-6">
                <FileText size={14} />
                Administration
              </div>
              <h2 className="text-4xl font-black text-primary-950">Documents Utiles</h2>
              <p className="text-lg text-surface-500 mt-4">Téléchargez les documents officiels et réglements de l'école.</p>
            </div>
          </AnimatedReveal>

          <div className="space-y-4">
            {documents.map((doc, i) => (
              <AnimatedReveal key={doc.name} delay={i * 0.1} translateY={20}>
                <div className="group flex flex-col sm:flex-row sm:items-center justify-between p-6 bg-white border border-surface-100 rounded-3xl hover:border-primary-500 hover:shadow-lg hover:shadow-primary-500/5 transition-all cursor-pointer">
                  <div className="flex items-center gap-4 mb-4 sm:mb-0">
                    <div>
                      <h4 className="font-bold text-primary-900">{doc.name}</h4>
                      <p className="text-xs text-surface-400">{doc.desc}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-6">
                    <span className="text-xs font-medium text-surface-400 uppercase tracking-widest">{doc.size}</span>
                    <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500 text-white shadow-lg shadow-primary-500/20 group-hover:bg-primary-600 transition-colors">
                      <Download size={18} />
                    </button>
                  </div>
                </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="pb-32 bg-white">
        <div className="mx-auto max-w-7xl px-6">
          <AnimatedReveal>
            <div className="bg-primary-900 rounded-[3rem] p-12 md:p-20 text-center relative overflow-hidden">
              <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 left-0 h-96 w-96 rounded-full bg-primary-500 blur-[100px]" />
                <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-secondary-500 blur-[100px]" />
              </div>
              <div className="relative z-10">
                <h2 className="text-3xl md:text-5xl font-black text-white mb-6">Besoin d'autre chose ?</h2>
                <p className="text-xl text-white/70 mb-10 max-w-2xl mx-auto">
                  Notre service administratif est à votre disposition pour toute demande particulière ou document spécifique non listé ici.
                </p>
                <button className="px-12 py-5 bg-white text-primary-900 font-black text-lg rounded-2xl hover:bg-primary-50 transition-all shadow-xl">
                  Contactez l'administration
                </button>
              </div>
            </div>
          </AnimatedReveal>
        </div>
      </section>
    </SuptechPageShell>
  )
}
