import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, AlertTriangle, Info, HeartPulse, GraduationCap, Calendar, User } from 'lucide-react';
import Header from '@/reusable_sections/Header';
import Footer from '@/reusable_sections/Footer';
import AnimatedReveal from '@/components/AnimatedReveal';
import { useQuery } from '@tanstack/react-query';
import { fetchNoticeById, getImageUrl, richTextToPlainTextBlocks } from '@/lib/api';
import { AvisType } from '@/data/avis';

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

export default function AvisDetails() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const { data: avis, isLoading, isError } = useQuery({
        queryKey: ['notice', id],
        queryFn: () => fetchNoticeById(id ?? ''),
        enabled: !!id
    });

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col">
                <Header />
                <div className="flex-1 flex items-center justify-center">
                    <p className="text-xl font-medium text-slate-500">Chargement de l'avis...</p>
                </div>
                <Footer />
            </div>
        );
    }

    if (isError || !avis) {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col">
                <Header />
                <div className="flex-1 flex flex-col items-center justify-center gap-4">
                    <p className="text-2xl font-bold text-slate-900">Avis introuvable.</p>
                    <button onClick={() => navigate('/avis-importants')} className="text-sm font-semibold text-[#00599C] underline hover:text-[#004070]">
                        Retour à la liste des avis
                    </button>
                </div>
                <Footer />
            </div>
        );
    }

    const config = getTypeConfig(avis.type as AvisType);
    const contentLines = richTextToPlainTextBlocks(avis.content);

    return (
        <div className="min-h-screen bg-slate-50">
            <Header />

            <main className="pt-32 pb-24">
                <article className="container mx-auto px-6 max-w-4xl">
                    <AnimatedReveal>
                        <button
                            onClick={() => navigate('/avis-importants')}
                            className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition-colors hover:text-[#00599C]"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Retour aux avis
                        </button>

                        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-200">
                            {/* Header Article */}
                            <header className="mb-10 border-b border-slate-100 pb-10">
                                <div className="flex flex-wrap items-center gap-4 mb-6">
                                    <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-bold text-xs uppercase tracking-wider ${config.bg} ${config.color} ${config.border} border`}>
                                        {config.icon}
                                        {avis.type}
                                    </span>
                                    <span className="flex items-center gap-2 text-slate-500 font-medium text-sm">
                                        <Calendar className="h-4 w-4" />
                                        {new Date(avis.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                                    </span>
                                </div>

                                <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 leading-tight mb-6">
                                    {avis.title}
                                </h1>

                                <div className="flex items-center gap-3 text-slate-600 font-medium">
                                    <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center">
                                        <User className="h-5 w-5 text-slate-400" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-400 uppercase tracking-wider">Publié par</p>
                                        <p className="text-sm">{avis.author || "Direction de la Scolarité"}</p>
                                    </div>
                                </div>
                            </header>

                            {/* Image (Optional) */}
                            {avis.image && (
                                <div className="mb-10 rounded-2xl overflow-hidden aspect-video relative">
                                    <img
                                        src={getImageUrl(avis.image)}
                                        alt={avis.title}
                                        className="absolute inset-0 w-full h-full object-cover"
                                    />
                                </div>
                            )}

                            {/* Content */}
                            <div className="prose prose-slate max-w-none prose-p:leading-relaxed prose-p:text-slate-600 prose-p:text-lg prose-headings:text-slate-900 prose-li:text-slate-600">
                                {contentLines ? (
                                    contentLines.map((line, idx) => (
                                        <p key={idx} className="mb-6">{line}</p>
                                    ))
                                ) : (
                                    <p className="whitespace-pre-line mb-6">
                                        {avis.shortContent}
                                    </p>
                                )}
                            </div>
                        </div>
                    </AnimatedReveal>
                </article>
            </main>

            <Footer />
        </div>
    );
}
