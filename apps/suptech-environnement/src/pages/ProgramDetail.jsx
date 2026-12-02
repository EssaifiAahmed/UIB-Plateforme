import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Award, CheckCircle2, ArrowLeft, Download, MapPin, Leaf } from 'lucide-react';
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

  useEffect(() => { window.scrollTo(0, 0); }, [id]);

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center pt-20">
      <div className="text-center"><h2 className="text-xl font-medium text-surface-500 mb-4">Chargement...</h2></div>
    </div>
  );

  if (!formation) return (
    <div className="min-h-screen flex items-center justify-center pt-20">
      <div className="text-center"><h2 className="text-3xl font-bold mb-4">Formation non trouvée</h2><Link to="/formations" className="btn-primary">Voir les formations</Link></div>
    </div>
  );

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

  const extractTextFromRichText = (richTextNode) => {
    if (!richTextNode) return null;
    if (typeof richTextNode === 'string') {
      const stripped = richTextNode.replace(/<[^>]+>/g, '').trim();
      return stripped ? [stripped] : null;
    }

    let lines = [];
    const extractTextUniversally = (node) => {
      let text = '';
      if (!node) return '';
      if (typeof node.text === 'string') text += node.text;
      
      if (node.children && Array.isArray(node.children)) {
        node.children.forEach(child => { text += extractTextUniversally(child); });
      }
      return text;
    };

    let nodes = [];
    if (richTextNode.root && Array.isArray(richTextNode.root.children)) {
      nodes = richTextNode.root.children;
    } else if (Array.isArray(richTextNode)) {
      nodes = richTextNode;
    } else {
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
        if (text.trim()) lines.push(text.trim());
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

  const Icon = Leaf; // Utiliser une icône par défaut

  return (
    <main className="bg-surface-50 min-h-screen">
      <section className="relative pt-32 pb-24 overflow-hidden">
        <div className="absolute inset-0 bg-surface-950">
          <img src={program.image} alt={program.title} className="w-full h-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-surface-950/60 to-transparent" />
        </div>
        <div className="container-custom section-padding relative z-10">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Link to="/formations" className="inline-flex items-center gap-2 text-white/60 hover:text-white transition-colors mb-8 text-sm font-medium group">
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Retour
            </Link>
            <div className="flex flex-wrap gap-3 mb-6">
              <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase bg-white/10 text-white border border-white/20">{program.cycle}</span>
              <span className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold uppercase bg-primary-500/20 text-primary-300 border border-primary-500/30"><Clock className="w-3.5 h-3.5" />{program.duration}</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white mb-6 max-w-4xl">{program.title}</h1>
            <p className="text-lg text-white/70 max-w-2xl mb-10">{program.description}</p>
            <div className="flex flex-wrap gap-4">
              <a href="http://localhost:5173/inscription" className="btn-primary">Postuler maintenant</a>
              <button className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-white/10 text-white font-semibold border border-white/20 hover:bg-white/20 transition-all"><Download className="w-4 h-4" />Brochure</button>
            </div>

          </motion.div>
        </div>
      </section>

      <section className="relative z-20 -mt-8">
        <div className="container-custom section-padding">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[{ label: 'Diplôme', value: 'Reconnu', icon: Award }, { label: 'Cycle', value: program.cycle, icon: CheckCircle2 }, { label: 'Durée', value: program.duration, icon: Clock }, { label: 'Format', value: program.format, icon: MapPin }].map(s => (
              <div key={s.label} className="bg-white rounded-2xl p-6 shadow-premium border border-surface-100 flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center"><s.icon className="w-5 h-5 text-primary-500" /></div>
                <div><p className="text-[10px] font-bold uppercase text-surface-400">{s.label}</p><p className="text-sm font-bold text-surface-900">{s.value}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container-custom section-padding">
          <div className="grid lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2 space-y-12">
              {program.objectives && (
                <ScrollReveal>
                  <div className="card-base p-8">
                    <h2 className="font-display text-2xl font-bold text-surface-900 mb-8 flex items-center gap-3"><div className="w-2 h-8 bg-primary-500 rounded-full" />Objectifs</h2>
                    <div className="grid sm:grid-cols-2 gap-4">
                      {program.objectives.map((o, i) => <div key={i} className="flex gap-3"><CheckCircle2 className="w-5 h-5 text-primary-500 flex-shrink-0 mt-0.5" /><p className="text-sm text-surface-600">{o}</p></div>)}
                    </div>
                  </div>
                </ScrollReveal>
              )}
              {program.careers && (
                <ScrollReveal>
                  <div className="card-base p-8">
                    <h2 className="font-display text-2xl font-bold text-surface-900 mb-8 flex items-center gap-3"><div className="w-2 h-8 bg-amber-500 rounded-full" />Débouchés</h2>
                    <div className="grid sm:grid-cols-2 gap-4">
                      {program.careers.map((c, i) => <div key={i} className="p-4 rounded-xl bg-surface-50 border border-surface-100 text-center"><p className="text-sm font-bold text-surface-800">{c}</p></div>)}
                    </div>
                  </div>
                </ScrollReveal>
              )}
              {program.semesters && (
                <ScrollReveal>
                  <div className="card-base p-8">
                    <h2 className="font-display text-2xl font-bold text-surface-900 mb-8 flex items-center gap-3"><div className="w-2 h-8 bg-blue-500 rounded-full" />Programme</h2>
                    <div className="space-y-6">
                      {program.semesters.map(s => (
                        <div key={s.name}><h4 className="font-bold text-primary-600 mb-3">{s.name}</h4>
                          <div className="grid sm:grid-cols-2 gap-2">{s.courses.map((c, i) => <p key={i} className="text-sm text-surface-600 flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-primary-400" />{c}</p>)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </ScrollReveal>
              )}
            </div>
            <div>
              <div className="sticky top-28 space-y-6">
                <div className="card-base p-8 bg-gradient-to-br from-primary-500 to-primary-700 text-white border-none shadow-premium relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10"><Icon className="w-32 h-32" /></div>
                  <h3 className="text-xl font-bold mb-6 flex items-center gap-3"><Award className="w-5 h-5 text-primary-200" />Pré-inscription</h3>
                  <div className="space-y-3 mb-8">{program.admission?.map((a, i) => <div key={i} className="flex gap-3"><span className="w-1.5 h-1.5 rounded-full bg-primary-300 mt-2" /><p className="text-sm text-white/90">{a}</p></div>)}</div>
                  <div className="pt-6 border-t border-white/20">
                    <p className="text-xs text-white/60 uppercase font-bold mb-3">Frais de scolarité</p>
                    <p className="text-2xl font-bold">{program.fees?.scolarite}</p>
                    <p className="text-xs text-white/60">Inscription: {program.fees?.inscription}</p>
                    <p className="text-xs text-primary-200 mt-3">Bourse possible jusqu'à 100%</p>
                  </div>
                </div>
                {program.documents && (
                  <div className="card-base p-6">
                    <h4 className="font-bold text-surface-900 mb-4 text-sm uppercase">Documents requis</h4>
                    <ul className="space-y-2">{program.documents.map((d, i) => <li key={i} className="flex items-center gap-2 text-sm text-surface-600"><span className="w-1 h-1 rounded-full bg-primary-400" />{d}</li>)}</ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
