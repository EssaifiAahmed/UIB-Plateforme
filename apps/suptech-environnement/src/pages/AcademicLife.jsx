import { motion } from 'framer-motion';
import { Calendar, FileText, CheckCircle2, Download, BookOpen, Clock, FileCheck } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';

export default function AcademicLife() {
  const documents = [
    { title: 'Acte de cautionnement', type: 'PDF', size: '124 KB' },
    { title: 'Règlement intérieur', type: 'PDF', size: '2.1 MB' },
    { title: 'RIB SupTech Environnement', type: 'PDF', size: '85 KB' },
    { title: 'Règlements Licence & Master', type: 'PDF', size: '1.5 MB' },
    { title: 'Règlements Classes Préparatoires & Ingénieur', type: 'PDF', size: '1.8 MB' },
  ];

  return (
    <main>
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 gradient-bg" />
        <div className="absolute inset-0 bg-hero-pattern opacity-30" />
        <div className="container-custom section-padding relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-primary-300 mb-4">Espace Étudiant</span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">Vie <span className="text-primary-300">Académique</span></h1>
            <p className="text-lg text-white/70 max-w-2xl">Tout ce dont vous avez besoin pour votre parcours universitaire.</p>
          </motion.div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </section>

      <section className="py-24 bg-white">
        <div className="container-custom section-padding">
          <div className="grid lg:grid-cols-12 gap-12">
            
            {/* Left Column: Calendar & Planning */}
            <div className="lg:col-span-8 space-y-12">
              <ScrollReveal>
                <div className="card-base p-8">
                  <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center"><Calendar className="w-6 h-6 text-primary-500" /></div>
                    <h2 className="font-display text-2xl font-bold text-surface-900">Calendrier Pédagogique & Rentrée</h2>
                  </div>
                  <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-surface-200 before:to-transparent">
                    {[
                      { date: '15 Septembre 2025', title: 'Planning de Rentrée', desc: 'Rentrée officielle pour les étudiants de première année (CP1, Licence S1).' },
                      { date: '22 Septembre 2025', title: 'Début des cours', desc: 'Démarrage des cours pour l\'ensemble des cycles et filières.' },
                      { date: 'Janvier 2026', title: 'Examens Semestre d\'Automne', desc: 'Période d\'évaluation pour le premier semestre.' },
                      { date: 'Février 2026', title: 'Résultats', desc: 'Affichage des résultats du premier semestre sur l\'intranet.' },
                    ].map((item, i) => (
                      <div key={i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                        <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-primary-100 group-hover:bg-primary-500 text-primary-500 group-hover:text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 transition-colors duration-300">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-2xl border border-surface-100 bg-surface-50 shadow-sm group-hover:shadow-md transition-shadow">
                          <div className="flex items-center justify-between mb-1">
                            <h3 className="font-bold text-surface-900">{item.title}</h3>
                            <span className="text-xs font-semibold text-primary-600 bg-primary-50 px-2 py-1 rounded-lg">{item.date}</span>
                          </div>
                          <p className="text-sm text-surface-600">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </ScrollReveal>

              <ScrollReveal>
                <div className="card-base p-8">
                  <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center"><CheckCircle2 className="w-6 h-6 text-amber-500" /></div>
                    <h2 className="font-display text-2xl font-bold text-surface-900">Concours d'Admission & Résultats</h2>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-6">
                    <div className="p-6 rounded-2xl bg-surface-50 border border-surface-100">
                      <h4 className="font-bold text-surface-900 mb-3 flex items-center gap-2"><BookOpen className="w-5 h-5 text-amber-500" /> Prochains Concours</h4>
                      <p className="text-sm text-surface-600 mb-4">Dates des épreuves écrites et entretiens oraux pour la session de Juillet 2025.</p>
                      <button className="text-sm font-semibold text-primary-600 hover:text-primary-700">Consulter le planning &rarr;</button>
                    </div>
                    <div className="p-6 rounded-2xl bg-surface-50 border border-surface-100">
                      <h4 className="font-bold text-surface-900 mb-3 flex items-center gap-2"><FileCheck className="w-5 h-5 text-amber-500" /> Résultats de Pré-inscription</h4>
                      <p className="text-sm text-surface-600 mb-4">Liste des candidats admis aux cycles Préparatoires, Ingénieur et Licence.</p>
                      <button className="text-sm font-semibold text-primary-600 hover:text-primary-700">Voir les résultats &rarr;</button>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Right Column: Documents */}
            <div className="lg:col-span-4">
              <div className="sticky top-28">
                <ScrollReveal delay={0.2}>
                  <div className="card-base p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center"><FileText className="w-5 h-5 text-blue-500" /></div>
                      <h3 className="font-display text-xl font-bold text-surface-900">Documents Disponibles</h3>
                    </div>
                    <p className="text-sm text-surface-500 mb-6">Téléchargez les documents administratifs et pédagogiques nécessaires.</p>
                    
                    <div className="space-y-3">
                      {documents.map((doc, idx) => (
                        <div key={idx} className="group flex items-center justify-between p-4 rounded-xl border border-surface-100 hover:border-primary-200 hover:bg-primary-50 transition-colors cursor-pointer">
                          <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-surface-400 group-hover:text-primary-500" />
                            <div>
                              <p className="text-sm font-semibold text-surface-700 group-hover:text-primary-700 leading-tight">{doc.title}</p>
                              <p className="text-xs text-surface-400 mt-0.5">{doc.type} • {doc.size}</p>
                            </div>
                          </div>
                          <Download className="w-4 h-4 text-surface-300 group-hover:text-primary-500" />
                        </div>
                      ))}
                    </div>
                  </div>
                </ScrollReveal>
              </div>
            </div>

          </div>
        </div>
      </section>
    </main>
  );
}
