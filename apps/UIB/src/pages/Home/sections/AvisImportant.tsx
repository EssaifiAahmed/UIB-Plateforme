import { ArrowRight, Clock, AlertTriangle, Info, HeartPulse, GraduationCap } from 'lucide-react';
import AnimatedReveal from '@/components/AnimatedReveal';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchNotices } from '@/lib/api';
import { AvisType } from '@/data/avis';

const getTypeConfig = (type: AvisType) => {
    switch (type) {
        case 'Urgent':
            return { icon: <AlertTriangle className="h-4 w-4" />, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' };
        case 'Information':
            return { icon: <Info className="h-4 w-4" />, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' };
        case 'Santé':
            return { icon: <HeartPulse className="h-4 w-4" />, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-100' };
        case 'Académie':
            return { icon: <GraduationCap className="h-4 w-4" />, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' };
        default:
            return { icon: <Info className="h-4 w-4" />, color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-100' };
    }
};

export default function AvisImportant() {
    const { data: avisList = [], isLoading } = useQuery({
        queryKey: ['notices'],
        queryFn: fetchNotices
    });

    // Ne prendre que les 3 premiers avis pour l'accueil
    const recentAvis = avisList.slice(0, 3);

    return (
        <section className="bg-slate-50 py-24">
            <div className="container mx-auto px-6 max-w-7xl">
                <AnimatedReveal>
                    <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 pb-6">
                        <div className="flex items-center gap-4">
                            <div>
                                <h2 className="text-3xl font-extrabold text-slate-900">Avis Importants</h2>
                                <p className="text-slate-500 text-base mt-1 font-medium">À ne pas manquer sur le campus</p>
                            </div>
                        </div>
                        <Link 
                            to="/avis-importants"
                            className="inline-flex items-center gap-2 text-sm font-bold text-[#00599C] bg-white px-5 py-2.5 rounded-full border border-slate-200 hover:border-[#00599C] hover:bg-[#00599C]/5 transition-all group"
                        >
                            Voir tous les avis
                            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </div>
                </AnimatedReveal>

                <div className="grid gap-8 md:grid-cols-3">
                    {isLoading ? (
                        <div className="col-span-3 text-center py-12 text-slate-500 font-medium">Chargement des avis...</div>
                    ) : recentAvis.length === 0 ? (
                        <div className="col-span-3 text-center py-12 text-slate-500 font-medium">Aucun avis récent pour le moment.</div>
                    ) : recentAvis.map((item: any, i: number) => {
                        const config = getTypeConfig(item.type as AvisType);
                        return (
                            <AnimatedReveal key={item.id} delay={i * 0.1}>
                                <Link to={`/avis/${item.id}`} className="block h-full group">
                                    <div className="relative overflow-hidden rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:border-[#00599C]/30 h-full flex flex-col">
                                        
                                        <div className="mb-6 flex items-start justify-between gap-4">
                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-black uppercase tracking-wider ${config.bg} ${config.color} ${config.border} border`}>
                                                {config.icon}
                                                {item.type}
                                            </span>
                                        </div>
                                        
                                        <h3 className="mb-4 text-2xl font-extrabold text-slate-900 group-hover:text-[#00599C] transition-colors line-clamp-3 leading-tight">
                                            {item.title}
                                        </h3>
                                        
                                        <p className="text-slate-500 text-sm leading-relaxed flex-grow line-clamp-3 mb-8">
                                            {item.shortContent}
                                        </p>
                                        
                                        <div className="mt-auto pt-6 border-t border-slate-100 flex items-center justify-between">
                                            <div className="flex items-center gap-2 text-slate-400 text-xs font-bold">
                                                <Clock className="h-4 w-4" />
                                                {new Date(item.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                                            </div>
                                            <div className="flex items-center justify-center h-8 w-8 rounded-full bg-slate-50 text-slate-400 group-hover:bg-[#00599C] group-hover:text-white transition-colors">
                                                <ArrowRight className="h-4 w-4" />
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            </AnimatedReveal>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
