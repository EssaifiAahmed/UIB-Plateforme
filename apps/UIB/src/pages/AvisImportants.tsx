import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import AnimatedReveal from "@/components/AnimatedReveal";
import { AlertTriangle, Clock, Info, HeartPulse, GraduationCap, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from '@tanstack/react-query';
import { fetchNotices } from '@/lib/api';
import { AvisType } from "@/data/avis";

const getTypeConfig = (type: AvisType) => {
    switch (type) {
        case 'Urgent':
            return { icon: <AlertTriangle className="h-5 w-5" />, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' };
        case 'Information':
            return { icon: <Info className="h-5 w-5" />, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' };
        case 'Santé':
            return { icon: <HeartPulse className="h-5 w-5" />, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-100' };
        case 'Académie':
            return { icon: <GraduationCap className="h-5 w-5" />, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' };
        default:
            return { icon: <Info className="h-5 w-5" />, color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-100' };
    }
};

export default function AvisImportants() {
    const { data: avisList = [], isLoading } = useQuery({
        queryKey: ['notices'],
        queryFn: fetchNotices
    });

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <Header />
            <main className="pt-32 pb-24 flex-grow">
                <div className="container mx-auto px-6 max-w-7xl">
                    <AnimatedReveal>
                        <div className="text-center mb-16 max-w-2xl mx-auto">
                            <span className="text-[#00599C] font-bold uppercase tracking-widest text-sm flex justify-center items-center gap-2 mb-3">
                                <AlertTriangle size={18} /> Alertes & Communications
                            </span>
                            <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-6">Avis Importants</h1>
                            <p className="text-slate-600 text-lg">
                                Restez informé des dernières annonces de l'université. Ces informations requièrent votre attention.
                            </p>
                        </div>
                    </AnimatedReveal>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {isLoading ? (
                            <div className="col-span-full text-center py-12 text-slate-500 font-medium">Chargement des avis...</div>
                        ) : avisList.length === 0 ? (
                            <div className="col-span-full text-center py-12 text-slate-500 font-medium">Aucun avis trouvé.</div>
                        ) : avisList.map((avis: any, i: number) => {
                            const config = getTypeConfig(avis.type as AvisType);
                            return (
                                <AnimatedReveal key={avis.id} delay={i * 0.1}>
                                    <Link to={`/avis/${avis.id}`} className="block h-full group">
                                        <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-200 h-full flex flex-col transition-all duration-300 hover:shadow-xl hover:-translate-y-1 hover:border-[#00599C]/30">
                                            
                                            {/* Image conditionnelle */}
                                            {avis.image ? (
                                                <div className="h-48 overflow-hidden relative">
                                                    <img 
                                                        src={avis.image} 
                                                        alt={avis.title} 
                                                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                    />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                                                    <div className="absolute bottom-4 left-4 flex gap-2">
                                                        <span className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md bg-white/90 ${config.color} shadow-sm flex items-center gap-1`}>
                                                            {config.icon}
                                                            {avis.type}
                                                        </span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className={`h-3 ${config.bg}`}></div>
                                            )}

                                            <div className="p-8 flex flex-col flex-grow">
                                                {!avis.image && (
                                                    <div className="flex flex-wrap gap-2 items-center mb-4">
                                                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${config.bg} ${config.color} ${config.border} border flex items-center gap-1.5`}>
                                                            {config.icon}
                                                            {avis.type}
                                                        </span>
                                                    </div>
                                                )}

                                                <div className="flex items-center gap-2 text-slate-400 text-sm font-medium mb-3">
                                                    <Clock size={14} /> {new Date(avis.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                                                </div>
                                                
                                                <h3 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-[#00599C] transition-colors line-clamp-2">
                                                    {avis.title}
                                                </h3>
                                                
                                                <p className="text-slate-600 leading-relaxed text-sm mb-6 flex-grow line-clamp-3">
                                                    {avis.shortContent}
                                                </p>
                                                
                                                <div className="mt-auto border-t border-slate-100 pt-5">
                                                    <span className="inline-flex items-center gap-2 text-sm font-bold text-[#00599C] group-hover:gap-3 transition-all">
                                                        Lire la suite <ArrowRight className="h-4 w-4" />
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                </AnimatedReveal>
                            );
                        })}
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
