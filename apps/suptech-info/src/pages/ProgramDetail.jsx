import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar, Clock, Award, CheckCircle2, ChevronRight,
  ArrowLeft, Download, Mail, Phone, MapPin, Laptop, BookOpen
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchFormationById } from '../lib/api';
import ScrollReveal from '../components/ScrollReveal';

export default function ProgramDetail() {
  const { id } = useParams();
  
  const { data: formation, isLoading } = useQuery({
    queryKey: ['formation', id],
    queryFn: () => fetchFormationById(id),
    enabled: !!id
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-50 pt-20">
        <div className="text-center">
          <h2 className="text-xl font-medium text-surface-500 mb-4">Chargement...</h2>
        </div>
      </div>
    );
  }

  if (!formation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-50 pt-20">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-surface-900 mb-4">Formation non trouvée</h2>
          <Link to="/formations" className="btn-primary">Voir toutes les formations</Link>
        </div>
      </div>
    );
  }

  // Mapper le type Payload vers le format attendu
  const getTypeToCycle = (type) => {
    switch(type) {
      case 'LICENCE': return 'Cycle Licence';
      case 'MASTER': return 'Cycle Master';
      case 'CYCLE_INGENIEUR': return 'Cycle Ingénieur';
      case 'CLASSE_PREPA': return 'Cycle Préparatoire';
      default: return type;
    }
  };

  // Extraction du texte d'un RichText (Slate ou Lexical ou HTML)
  const extractTextFromRichText = (richTextNode) => {
    if (!richTextNode) return null;
    if (typeof richTextNode === 'string') {
      // Si c'est du HTML ou texte simple
      const stripped = richTextNode.replace(/<[^>]+>/g, '').trim();
      return stripped ? [stripped] : null;
    }

    let lines = [];

    // Extraction récursive universelle (parcourt n'importe quel objet pour trouver des champs 'text')
    const extractTextUniversally = (node) => {
      let text = '';
      if (!node) return '';
      if (typeof node.text === 'string') text += node.text;
      
      if (node.children && Array.isArray(node.children)) {
        node.children.forEach(child => {
          text += extractTextUniversally(child);
        });
      }
      return text;
    };

    let nodes = [];
    if (richTextNode.root && Array.isArray(richTextNode.root.children)) {
      nodes = richTextNode.root.children;
    } else if (Array.isArray(richTextNode)) {
      nodes = richTextNode;
    } else {
      // Fallback si la structure n'est ni Lexical ni Slate
      const rawText = extractTextUniversally(richTextNode);
      if (rawText.trim()) return [rawText.trim()];
      return null;
    }

    nodes.forEach(node => {
      if ((node.type === 'list' || node.type === 'ul' || node.type === 'ol') && Array.isArray(node.children)) {
         node.children.forEach(li => {
            const text = extractTextUniversally(li);
            if (text.trim()) lines.push(text.trim());
         });
      } else {
        const text = extractTextUniversally(node);
        if (text.trim()) {
          lines.push(text.trim());
        }
      }
    });

    return lines.length > 0 ? lines : null;
  };

  const program = {
    ...formation,
    id: formation.code,
    title: formation.nom,
    cycle: getTypeToCycle(formation.type),
    duration: `${formation.duree} ans`,
    description: formation.description,
    image: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800",
    format: formation.modalite === 'continue' ? 'Continue' : 'Présentiel',
    objectives: extractTextFromRichText(formation.objectifs),
    careers: formation.debouches?.map(d => d.item) || null,
    semesters: formation.programme?.map(s => ({ name: s.nom, courses: s.modules?.map(m => m.nom) || [] })) || null,
    admission: formation.prerequis?.map(p => p.item) || null,
    fees: {
      scolarite: formation.frais?.scolarite || "Non spécifié",
      inscription: formation.frais?.inscription || "Non spécifié"
    },
    documents: ["Copie légalisée du Baccalauréat", "Relevés de notes", "Copie de la CIN", "2 photos d'identité"]
  };

  const Icon = Laptop; // Icône par défaut pour l'informatique

  return (
    <main className="bg-surface-50 min-h-screen">
      {/* Hero Header with Background Image */}
      <section className="relative pt-32 pb-24 overflow-hidden">
        <div className="absolute inset-0 bg-surface-950">
          <img 
            src={program.image} 
            alt={program.title} 
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-surface-950/60 to-transparent" />
        </div>
        <div className="container-custom section-padding relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Link to="/formations" className="inline-flex items-center gap-2 text-white/60 hover:text-white transition-colors mb-8 text-sm font-medium group">
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Retour aux formations
            </Link>
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/10 text-white border border-white/20 backdrop-blur-md`}>
                {program.cycle}
              </span>
              <span className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-accent-500/20 text-accent-400 border border-accent-500/30 backdrop-blur-md">
                <Clock className="w-3.5 h-3.5" />
                {program.duration}
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight max-w-4xl">
              {program.title}
            </h1>
            <p className="text-lg text-white/70 max-w-2xl leading-relaxed mb-10">
              {program.description}
            </p>
            <div className="flex flex-wrap gap-4">
              <a href="#admission" className="btn-accent px-8">Postuler maintenant</a>
              <button className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-white/10 text-white font-semibold border border-white/20 hover:bg-white/20 transition-all">
                <Download className="w-4 h-4" />
                Brochure PDF
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Quick Stats bar */}
      <section className="relative z-20 -mt-8">
        <div className="container-custom section-padding">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Diplôme', value: 'Reconnu par l\'État', icon: Award },
              { label: 'Niveau', value: program.cycle, icon: CheckCircle2 },
              { label: 'Durée', value: program.duration, icon: Clock },
              { label: 'Lieu', value: 'Casablanca', icon: MapPin },
            ].map((stat) => (
              <div key={stat.label} className="bg-white rounded-2xl p-6 shadow-premium border border-surface-100 flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
                  <stat.icon className="w-5 h-5 text-primary-500" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-surface-400">{stat.label}</p>
                  <p className="text-sm font-bold text-surface-900">{stat.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-20" id="admission">
        <div className="container-custom section-padding">
          <div className="grid lg:grid-cols-3 gap-12">
            {/* Left side: Objectives and Careers */}
            <div className="lg:col-span-2 space-y-12">
              <ScrollReveal>
                <div className="card-base p-8 lg:p-10">
                  <h2 className="font-display text-2xl lg:text-3xl font-bold text-surface-900 mb-8 flex items-center gap-3">
                    <div className="w-2 h-8 bg-primary-500 rounded-full" />
                    Objectifs de la formation
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
                    {program.objectives?.map((obj, i) => (
                      <div key={i} className="flex gap-3">
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-surface-600 leading-relaxed">{obj}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </ScrollReveal>

              <ScrollReveal>
                <div className="card-base p-8 lg:p-10">
                  <h2 className="font-display text-2xl lg:text-3xl font-bold text-surface-900 mb-8 flex items-center gap-3">
                    <div className="w-2 h-8 bg-accent-500 rounded-full" />
                    Débouchés professionnels
                  </h2>
                  <div className="grid sm:grid-cols-3 gap-4">
                    {program.careers?.map((career, i) => (
                      <div key={i} className="p-4 rounded-xl bg-surface-50 border border-surface-100 group hover:border-accent-200 transition-colors text-center">
                        <p className="text-sm font-bold text-surface-800">{career}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </ScrollReveal>

              {program.semesters && program.semesters.length > 0 && (
                <ScrollReveal>
                  <div className="card-base p-8 lg:p-10">
                    <h2 className="font-display text-2xl lg:text-3xl font-bold text-surface-900 mb-8 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
                        <BookOpen className="w-5 h-5 text-primary-500" />
                      </div>
                      Programme d'études
                    </h2>
                    <div className="grid gap-8">
                      {program.semesters.map((semester, idx) => (
                        <div key={idx} className="relative pl-6 border-l-2 border-surface-200">
                          <div className="absolute left-[-9px] top-1 w-4 h-4 rounded-full bg-primary-500 ring-4 ring-white" />
                          <h4 className="font-display text-xl font-bold text-surface-900 mb-4">{semester.name}</h4>
                          <div className="grid sm:grid-cols-2 gap-3">
                            {semester.courses?.map((course, cIdx) => (
                              <div key={cIdx} className="p-4 rounded-xl bg-surface-50 border border-surface-100 text-sm font-medium text-surface-700">
                                {course}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </ScrollReveal>
              )}
            </div>

            {/* Right side: Sticky Admission Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-28 space-y-6">
                {/* Admission Info */}
                <div className="card-base p-8 bg-gradient-to-br from-primary-500 to-primary-700 text-white border-none shadow-premium relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Icon className="w-32 h-32" />
                  </div>
                  <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
                    <Award className="w-5 h-5 text-accent-400" />
                    Pré-inscription
                  </h3>
                  <div className="space-y-4 mb-8">
                    {program.admission?.map((adm, i) => (
                      <div key={i} className="flex gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-accent-400 mt-2 flex-shrink-0" />
                        <p className="text-sm text-white/90 font-medium">{adm}</p>
                      </div>
                    ))}
                  </div>
                  <div className="pt-6 border-t border-white/20">
                    <p className="text-xs text-white/60 uppercase font-bold tracking-widest mb-3">Frais de scolarité</p>
                    <div className="flex justify-between items-end">
                      <div>
                        <p className="text-2xl font-bold">{program.fees?.scolarite}</p>
                        <p className="text-[10px] text-white/60">Par année académique</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold">{program.fees?.inscription}</p>
                        <p className="text-[10px] text-white/60">Inscription unique</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Documents needed */}
                <div className="card-base p-6">
                  <h4 className="font-bold text-surface-900 mb-4 text-sm uppercase tracking-wider">Documents requis</h4>
                  <ul className="space-y-2">
                    {program.documents?.map((doc, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-surface-600">
                        <div className="w-1 h-1 rounded-full bg-primary-400" />
                        {doc}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
