import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  ChevronLeft, 
  BookOpen, 
  GraduationCap, 
  FileText, 
  Briefcase, 
  CreditCard, 
  CheckCircle2,
  Download,
  Send,
  ArrowRight
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { fetchFormationById } from '../lib/api'
import SuptechPageShell from '../components/SuptechPageShell'
import AnimatedReveal from '../components/AnimatedReveal'

export default function FiliereDetailPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  
  const { data: formation, isLoading } = useQuery({
    queryKey: ['formation', code],
    queryFn: () => fetchFormationById(code as string),
    enabled: !!code
  });

  if (isLoading) {
    return (
      <SuptechPageShell>
        <div className="flex h-[60vh] flex-col items-center justify-center gap-6">
          <h1 className="text-xl font-medium text-surface-500">Chargement de la filière...</h1>
        </div>
      </SuptechPageShell>
    );
  }

  if (!formation) {
    return (
      <SuptechPageShell>
        <div className="flex h-[60vh] flex-col items-center justify-center gap-6">
          <h1 className="text-2xl font-bold text-primary-900">Filière non trouvée</h1>
          <button onClick={() => navigate(-1)} className="text-primary-500 font-bold hover:underline">
            Retourner aux formations
          </button>
        </div>
      </SuptechPageShell>
    );
  }

  // Mapper les types Payload vers le format attendu
  const getTypeToCycle = (type: string) => {
    switch(type) {
      case 'LICENCE': return 'Cycle Licence';
      case 'MASTER': return 'Cycle Master';
      case 'CYCLE_INGENIEUR': return 'Cycle Ingénieur';
      case 'CLASSE_PREPA': return 'Cycle Préparatoire';
      default: return type;
    }
  };

  const filiere = {
    code: formation.code,
    nom: formation.nom,
    type: getTypeToCycle(formation.type),
    image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=2070', // Remplacer par l'image de Payload si possible
    description: formation.description,
    prerequis: formation.prerequis?.map((p: any) => p.item) || [],
    debouches: formation.debouches?.map((d: any) => d.item) || [],
    modules: formation.programme?.reduce((acc: any, s: any) => {
      acc[s.nom] = s.modules?.map((m: any) => m.nom) || [];
      return acc;
    }, {}) || {},
    frais: formation.frais?.scolarite || "Non spécifié",
    documents: ["Copie légalisée du Baccalauréat", "Relevés de notes", "Copie de la CIN", "2 photos d'identité"],
    campuses: ['Essaouira']
  };

  return (
    <SuptechPageShell>
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden bg-primary-950">
        <div className="absolute inset-0 opacity-30">
          <img src={filiere.image} alt={filiere.nom} className="w-full h-full object-cover blur-sm brightness-[0.3]" />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-950 to-transparent" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-6">
          <AnimatedReveal>
            <button 
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-white/60 hover:text-white mb-8 transition-colors"
            >
              <ChevronLeft size={20} />
              Retour aux formations
            </button>
            <div className="flex flex-wrap items-center gap-4 mb-6">
              <span className="px-4 py-1.5 rounded-full bg-primary-500/20 text-primary-400 text-xs font-black uppercase tracking-widest border border-primary-500/30">
                {filiere.type}
              </span>
              <span className="px-4 py-1.5 rounded-full bg-white/5 text-white/60 text-xs font-bold uppercase tracking-widest border border-white/10">
                {filiere.code}
              </span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black text-white mb-6 leading-tight max-w-4xl">
              {filiere.nom}
            </h1>
            <p className="text-xl text-white/70 max-w-2xl leading-relaxed">
              {filiere.description}
            </p>
          </AnimatedReveal>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-20 bg-surface-50">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid lg:grid-cols-3 gap-12">
            
            {/* Left Column: Details */}
            <div className="lg:col-span-2 space-y-16">
              
              {/* Prerequis & Debouches */}
              <div className="grid md:grid-cols-2 gap-8">
                <AnimatedReveal>
                  <div className="h-full p-8 bg-white rounded-[2rem] border border-surface-200 shadow-sm">
                    <div className="w-12 h-12 bg-primary-50 text-primary-500 rounded-2xl flex items-center justify-center mb-6">
                      <GraduationCap size={24} />
                    </div>
                    <h3 className="text-xl font-black text-primary-900 mb-4">Pré-requis</h3>
                    <ul className="space-y-3">
                      {filiere.prerequis.map((item, i) => (
                        <li key={i} className="flex items-start gap-3 text-surface-500 text-sm leading-relaxed">
                          <CheckCircle2 size={16} className="text-primary-500 mt-1 flex-shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </AnimatedReveal>

                <AnimatedReveal delay={0.1}>
                  <div className="h-full p-8 bg-white rounded-[2rem] border border-surface-200 shadow-sm">
                    <div className="w-12 h-12 bg-secondary-50 text-secondary-600 rounded-2xl flex items-center justify-center mb-6">
                      <Briefcase size={24} />
                    </div>
                    <h3 className="text-xl font-black text-primary-900 mb-4">Débouchés</h3>
                    <ul className="space-y-3">
                      {filiere.debouches.map((item, i) => (
                        <li key={i} className="flex items-start gap-3 text-surface-500 text-sm leading-relaxed">
                          <CheckCircle2 size={16} className="text-secondary-600 mt-1 flex-shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </AnimatedReveal>
              </div>

              {/* Modules / Programme */}
              <AnimatedReveal>
                <div className="p-8 md:p-12 bg-white rounded-[2.5rem] border border-surface-200 shadow-sm">
                  <div className="flex items-center gap-4 mb-10">
                    <div className="w-12 h-12 bg-primary-900 text-white rounded-2xl flex items-center justify-center">
                      <BookOpen size={24} />
                    </div>
                    <h3 className="text-2xl font-black text-primary-900">Programme d'études</h3>
                  </div>

                  <div className="grid gap-8">
                    {Object.entries(filiere.modules).map(([semester, modules], idx) => (
                      <div key={semester} className="relative pl-8 border-l-2 border-surface-100">
                        <div className="absolute left-[-9px] top-0 w-4 h-4 rounded-full bg-primary-500" />
                        <h4 className="text-lg font-black text-primary-900 mb-4">{semester}</h4>
                        <div className="grid sm:grid-cols-2 gap-3">
                          {modules.map(mod => (
                            <div key={mod} className="p-4 bg-surface-50 rounded-xl text-sm font-medium text-surface-600 border border-surface-100">
                              {mod}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </AnimatedReveal>

            </div>

            {/* Right Column: Info Sidebar */}
            <div className="space-y-8">
              
              {/* Sticky Card */}
              <div className="sticky top-32 space-y-8">
                
                {/* Financial Info */}
                <AnimatedReveal>
                  <div className="p-8 bg-primary-950 text-white rounded-[2.5rem] shadow-xl overflow-hidden relative">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-primary-500/20 via-transparent to-transparent" />
                    <div className="relative z-10">
                      <div className="flex items-center gap-3 mb-6">
                        <CreditCard size={20} className="text-primary-400" />
                        <span className="text-sm font-bold uppercase tracking-widest text-primary-400">Frais de scolarité</span>
                      </div>
                      <div className="text-4xl font-black mb-2">{filiere.frais}</div>
                      <p className="text-white/50 text-xs mb-8 italic">Prix par année académique. Modalités de paiement flexibles disponibles.</p>
                      
                      <div className="space-y-4 pt-8 border-t border-white/10">
                        <a 
                          href="http://localhost:5173/inscription"
                          className="flex items-center justify-center gap-2 w-full py-4 bg-primary-500 text-white rounded-2xl font-black hover:bg-primary-600 transition-all shadow-lg shadow-primary-500/20"
                        >
                          Déposer ma candidature
                          <Send size={18} />
                        </a>
                        <button className="flex items-center justify-center gap-2 w-full py-4 bg-white/5 border border-white/20 text-white rounded-2xl font-black hover:bg-white/10 transition-all">
                          Télécharger la brochure
                          <Download size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                </AnimatedReveal>

                {/* Required Documents */}
                <AnimatedReveal delay={0.2}>
                  <div className="p-8 bg-white rounded-[2.5rem] border border-surface-200 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                      <FileText size={20} className="text-secondary-600" />
                      <h4 className="text-lg font-black text-primary-900">Documents requis</h4>
                    </div>
                    <ul className="space-y-4">
                      {filiere.documents.map((doc, i) => (
                        <li key={i} className="flex items-center gap-3 p-3 bg-surface-50 rounded-xl text-xs font-bold text-surface-600 uppercase tracking-tight">
                          <CheckCircle2 size={14} className="text-emerald-500" />
                          {doc}
                        </li>
                      ))}
                    </ul>
                  </div>
                </AnimatedReveal>

                {/* Campus Info */}
                <AnimatedReveal delay={0.3}>
                  <div className="p-6 bg-surface-100/50 rounded-[2rem] border border-surface-200">
                    <p className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-4">Disponible à</p>
                    <div className="flex flex-wrap gap-2">
                      {filiere.campuses.map(c => (
                        <span key={c} className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter ${c === 'Essaouira' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </AnimatedReveal>

              </div>

            </div>

          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-white border-t border-surface-100">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <AnimatedReveal>
            <h2 className="text-3xl font-black text-primary-900 mb-6">Besoin d'aide pour votre orientation ?</h2>
            <p className="text-lg text-surface-500 mb-10">Nos conseillers pédagogiques sont là pour vous accompagner dans votre choix de carrière.</p>
            <button className="inline-flex items-center gap-3 font-black text-primary-600 hover:gap-4 transition-all group">
              Contacter le service de pré-inscription              <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />
            </button>
          </AnimatedReveal>
        </div>
      </section>
    </SuptechPageShell>
  );
}
