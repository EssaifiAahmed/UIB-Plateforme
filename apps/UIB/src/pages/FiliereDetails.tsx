
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, ArrowRight, Clock, Users, GraduationCap, 
  MapPin, Building, ChevronRight, CheckCircle2, 
  Download, FileText, Info, Award, Briefcase, FileSignature, BookOpen
} from 'lucide-react';
import Header from '@/reusable_sections/Header';
import Footer from '@/reusable_sections/Footer';
import AnimatedReveal from '@/components/AnimatedReveal';
import { useQuery } from '@tanstack/react-query';
import { fetchFormationByCode } from '@/lib/api';
import { typeLabels } from '@/data/formations';

// --- FALLBACK DATA (used when no real data exists for a formation) ---
const defaultDetails: any = {
  objectifs: "Cette formation vise à former des professionnels capables d'appréhender les enjeux complexes du domaine, d'apporter des solutions innovantes et de piloter des projets de transformation à fort impact.",
  prerequis: [
    "Baccalauréat scientifique ou technique.",
    "Sélection sur étude de dossier et entretien de motivation."
  ],
  debouches: [
    "Chef de projet",
    "Consultant expert",
    "Cadre technique",
    "Chercheur R&D"
  ],
  programme: {
    semestres: [
      { nom: "Semestre 1", modules: ["Fondamentaux & Méthodologie"] },
      { nom: "Semestre 2", modules: ["Spécialisation et approfondissement"] }
    ]
  },
  frais: {
    inscription: "3 550 DHS / an",
    scolarite: "28 000 DHS / an"
  }
};

const tuitionByFormationType: Record<string, string> = {
  CLASSE_PREPA: "38 000 DHS / an",
  PREPA: "38 000 DHS / an",
  CYCLE_INGENIEUR: "42 000 DHS / an",
  LICENCE: "28 000 DHS / an",
  MASTER: "32 000 DHS / an",
};

const scholarshipMessage = "N'hésitez pas à solliciter une bourse, vous pourriez obtenir une aide financière allant jusqu'à 100 %.";

const getTuitionFee = (formation: any) => {
  const type = String(formation?.type || '').toUpperCase();
  return tuitionByFormationType[type] || formation?.frais?.scolarite || defaultDetails.frais.scolarite;
};


export default function FiliereDetails() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  
  const { data: formation, isLoading } = useQuery({
    queryKey: ['formation', code],
    queryFn: () => fetchFormationByCode(code ?? ''),
    enabled: !!code
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <p className="text-xl font-medium text-slate-500">Chargement de la filière...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!formation) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <p className="text-2xl font-bold text-[#00599C]">Filière introuvable.</p>
          <button onClick={() => navigate(-1)} className="text-sm font-semibold text-slate-500 hover:text-[#00599C] underline">
            Retour
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const ecole = formation.school && formation.school.length > 0 ? formation.school[0] : { nom: 'UIB', campus: 'Inconnu' };
  
  // Use real data from payload
  const details = {
    objectifs: formation.objectifs ? (typeof formation.objectifs === 'string' ? formation.objectifs : JSON.stringify(formation.objectifs)) : defaultDetails.objectifs,
    prerequis: formation.prerequis?.map((p: any) => p.item) || defaultDetails.prerequis,
    debouches: formation.debouches?.map((d: any) => d.item) || defaultDetails.debouches,
    programme: formation.programme ? { semestres: formation.programme.map((s: any) => ({ nom: s.nom, modules: s.modules?.map((m: any) => m.nom) || [] })) } : defaultDetails.programme,
    frais: {
      inscription: formation.frais?.inscription || defaultDetails.frais.inscription,
      scolarite: getTuitionFee(formation)
    }
  };
  return (
    <div className="min-h-screen bg-slate-50">
        <Header />
        
        {/* HERO BANNER */}
        <section className="relative bg-slate-900 pt-32 pb-24 text-white overflow-hidden" style={{ fontFamily: "'Montserrat', sans-serif" }}>
          {/* Background Image with Overlay */}
          <div className="absolute inset-0 z-0">
            <img 
              src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=2000" 
              alt="Background" 
              className="w-full h-full object-cover opacity-30 mix-blend-overlay"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#00599C]/90 to-slate-900/90" />
          </div>
          
          <div className="relative z-10 mx-auto max-w-7xl px-6">
            <AnimatedReveal>
              <button
                onClick={() => navigate(-1)}
                className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-white/70 transition-colors hover:text-white bg-white/10 px-4 py-2 rounded-full backdrop-blur-sm"
              >
                <ArrowLeft className="h-4 w-4" />
                Retour aux formations
              </button>
            </AnimatedReveal>

            <AnimatedReveal delay={0.05}>
              <div className="mb-6 flex flex-wrap items-center gap-3">
                <span className="rounded-md bg-[#009B4D] px-3 py-1 text-xs font-bold uppercase tracking-widest text-white shadow-sm">
                  {typeLabels[formation.type]}
                </span>
                <span className="rounded-md bg-white/20 backdrop-blur-md px-3 py-1 text-xs font-bold uppercase tracking-widest text-white border border-white/20">
                  Campus {ecole.campus}
                </span>
              </div>
              
              <h1 className="max-w-4xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl text-white">
                {formation.nom}
              </h1>
              
              <p className="mt-6 max-w-3xl text-xl text-blue-50 leading-relaxed font-light">
                {formation.description}
              </p>
            </AnimatedReveal>

            <AnimatedReveal delay={0.1}>
              <div className="mt-12 flex flex-wrap gap-8 border-t border-white/20 pt-8">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm border border-white/10">
                     <Clock className="h-6 w-6 text-[#009B4D]" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-white/60">Durée</p>
                    <p className="text-lg font-bold text-white">{formation.duree} ans</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm border border-white/10">
                     <Building className="h-6 w-6 text-blue-300" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-white/60">Établissement</p>
                    <span className="text-lg font-bold text-white">
                      {ecole.nom}
                    </span>
                  </div>
                </div>
              </div>
            </AnimatedReveal>
          </div>
        </section>

        {/* MAIN CONTENT AREA */}
        <section className="py-20" style={{ fontFamily: "'Montserrat', sans-serif" }}>
          <div className="mx-auto max-w-7xl px-6">
             <div className="grid gap-12 lg:grid-cols-3">
                
                {/* LEFT COLUMN (Content) */}
                <div className="lg:col-span-2 space-y-16">
                   
                   {/* Objectifs */}
                   <AnimatedReveal>
                     <div>
                        <h2 className="mb-6 flex items-center gap-3 text-3xl font-extrabold text-slate-900">
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#00599C]/10 text-[#00599C]">
                            <GraduationCap className="h-6 w-6" />
                          </span>
                          Objectifs de la formation
                        </h2>
                        <div className="text-slate-600 leading-relaxed text-lg text-justify prose prose-slate">
                           {typeof details.objectifs === 'string' && details.objectifs.startsWith('{') ? 
                             <div dangerouslySetInnerHTML={{ __html: "Contenu enrichi (RichText) : Veuillez configurer un renderer Lexical/RichText." }} />
                             : <p>{details.objectifs}</p>
                           }
                        </div>
                     </div>
                   </AnimatedReveal>

                   {/* Programme */}
                   <AnimatedReveal delay={0.1}>
                     <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200">
                        <h2 className="mb-8 flex items-center gap-3 text-2xl font-extrabold text-slate-900">
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#009B4D]/10 text-[#009B4D]">
                            <BookOpen className="h-6 w-6" />
                          </span>
                          Programme & Cursus
                        </h2>

                        <div className="space-y-6">
                          {details.programme.semestres.map((semestre, sIdx) => (
                            <div key={sIdx} className="rounded-2xl border border-slate-200 overflow-hidden">
                              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
                                <h3 className="text-lg font-bold text-[#00599C]">{semestre.nom}</h3>
                              </div>
                              <ul className="divide-y divide-slate-100 bg-white">
                                {semestre.modules.map((mod, mIdx) => (
                                  <li key={mIdx} className="px-6 py-3 text-slate-600 flex items-start gap-3 hover:bg-slate-50 transition-colors">
                                    <ChevronRight className="h-5 w-5 text-slate-300 shrink-0 mt-0.5" />
                                    <span>{mod}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                     </div>
                   </AnimatedReveal>

                   {/* Débouchés */}
                   <AnimatedReveal delay={0.15}>
                     <div>
                        <h2 className="mb-6 flex items-center gap-3 text-3xl font-extrabold text-slate-900">
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                            <Briefcase className="h-6 w-6" />
                          </span>
                          Débouchés Professionnels
                        </h2>
                        <div className="grid sm:grid-cols-2 gap-4">
                          {details.debouches.map((deb, idx) => (
                            <div key={idx} className="flex items-center gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                              <CheckCircle2 className="h-5 w-5 text-[#009B4D] shrink-0" />
                              <span className="font-semibold text-slate-700">{deb}</span>
                            </div>
                          ))}
                        </div>
                     </div>
                   </AnimatedReveal>

                   {/* Conditions d'accès */}
                   <AnimatedReveal delay={0.2}>
                      <div className="bg-[#00599C]/5 border border-[#00599C]/20 rounded-3xl p-8">
                        <h2 className="mb-6 flex items-center gap-3 text-2xl font-extrabold text-[#00599C]">
                          <FileSignature className="h-6 w-6" />
                          Pré-requis & Conditions d'accès
                        </h2>
                        <ul className="space-y-4">
                          {details.prerequis.map((cond, idx) => (
                            <li key={idx} className="flex items-start gap-3 text-slate-700">
                              <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#00599C]" />
                              <span className="leading-relaxed">{cond}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                   </AnimatedReveal>

                </div>

                {/* RIGHT COLUMN (Sidebar CTA) */}
                <div className="space-y-8">
                   
                   {/* Inscription Box */}
                   <AnimatedReveal delay={0.2}>
                      <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-8 shadow-2xl shadow-slate-200/50">
                         <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-6">
                            <Award className="h-10 w-10 text-[#009B4D]" />
                            <div>
                              <h3 className="text-xl font-extrabold text-slate-900">Admissions Ouvertes</h3>
                              <p className="text-sm font-medium text-slate-500">Année 2025/2026</p>
                            </div>
                         </div>
                         
                         <p className="mb-8 text-slate-600 text-sm leading-relaxed">
                           Les places sont limitées. Assurez votre avenir et déposez votre candidature dès aujourd'hui pour intégrer l'UIB.
                         </p>
                         
                         <div className="space-y-4">
                            <Link 
                              to="/inscription"
                              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#e60000] px-4 py-4 text-sm font-black uppercase tracking-wider text-white transition-all hover:bg-[#cc0000] hover:-translate-y-1 shadow-lg shadow-[#e60000]/30"
                            >
                              POSTULEZ MAINTENANT !
                            </Link>
                            
                            <button 
                              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-4 py-4 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:border-slate-300"
                            >
                              <Download className="h-5 w-5" />
                              Télécharger la brochure
                            </button>
                         </div>
                      </div>
                   </AnimatedReveal>

                   {/* Frais Box */}
                   <AnimatedReveal delay={0.3}>
                      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                         <h3 className="text-lg font-extrabold text-slate-900 mb-6 flex items-center gap-2">
                           <Info className="h-5 w-5 text-slate-400" />
                           Frais d'Études
                         </h3>
                         
                         <div className="space-y-4">
                           <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                             <p className="text-xs font-bold uppercase text-slate-400 mb-1">Frais d'inscription</p>
                             <p className="font-bold text-slate-800 text-lg">{details.frais.inscription}</p>
                           </div>
                           <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                             <p className="text-xs font-bold uppercase text-slate-400 mb-1">Frais de scolarité</p>
                             <p className="font-bold text-slate-800 text-lg">{details.frais.scolarite}</p>
                             <p className="mt-3 text-xs font-medium leading-relaxed text-slate-500">
                               {scholarshipMessage}
                             </p>
                           </div>
                           </div>
                        </div>
                     </AnimatedReveal>

                </div>
             </div>
          </div>
        </section>

        <Footer />
    </div>
  );
}
