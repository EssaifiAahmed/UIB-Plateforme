import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import AnimatedReveal from "@/components/AnimatedReveal";
import { Calendar, ArrowRight, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchTenantDocs, getImageUrl } from "@/lib/api";
import { Link } from "react-router-dom";

export default function Actualites() {
    const { data: newsItems, isLoading, error } = useQuery({
        queryKey: ['news-page'],
        queryFn: () => fetchTenantDocs('news', 'depth=1&sort=-date')
    });

    return (
        <div className="min-h-screen bg-white">
            <Header />
            <main className="pt-32 pb-24">
                <div className="container mx-auto px-6 max-w-7xl">
                    <AnimatedReveal>
                        <div className="text-center mb-16">
                            <span className="text-[#00599C] font-bold uppercase tracking-widest text-sm flex justify-center items-center gap-2 mb-3">
                                <Calendar size={18} /> News
                            </span>
                            <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-6">Actualités</h1>
                            <p className="text-slate-600 text-lg max-w-2xl mx-auto">
                                Restez informé des derniers événements, réalisations et annonces de l'Université Internationale Bleu.
                            </p>
                        </div>
                    </AnimatedReveal>

                    {isLoading ? (
                        <div className="flex justify-center items-center py-20">
                            <Loader2 className="h-12 w-12 animate-spin text-[#00599C]" />
                        </div>
                    ) : error ? (
                        <div className="text-center text-red-500 py-10">
                            Erreur lors du chargement des actualités. Vérifiez que votre serveur Payload est lancé.
                        </div>
                    ) : !newsItems || newsItems.length === 0 ? (
                        <div className="text-center text-slate-500 py-20 text-lg font-medium">
                            Aucune actualité trouvée pour le moment.
                        </div>
                    ) : (
                        <div className="grid md:grid-cols-3 gap-8">
                            {newsItems.map((news: any, i: number) => (
                                <AnimatedReveal key={news.id} delay={i * 0.1}>
                                    <div className="bg-white rounded-3xl overflow-hidden shadow-lg border border-slate-100 group flex flex-col h-full hover:-translate-y-2 transition-transform duration-300">
                                        <div className="h-56 overflow-hidden relative">
                                            <img
                                                src={getImageUrl(news.image)}
                                                alt={news.title}
                                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                            />
                                            <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-[#00599C] uppercase tracking-wider shadow-sm">
                                                {news.category}
                                            </div>
                                        </div>
                                        <div className="p-8 flex flex-col flex-grow">
                                            <div className="text-slate-400 text-sm font-medium mb-3">
                                                {new Date(news.date).toLocaleDateString('fr-FR', {
                                                    day: 'numeric',
                                                    month: 'long',
                                                    year: 'numeric'
                                                })}
                                            </div>
                                            <h3 className="text-xl font-bold text-slate-900 mb-4 group-hover:text-[#00599C] transition-colors line-clamp-2">
                                                {news.title}
                                            </h3>
                                            <p className="text-slate-600 leading-relaxed mb-6 flex-grow line-clamp-3">
                                                {news.excerpt || news.shortContent || news.description}
                                            </p>
                                            <Link
                                                to={`/actualites/${news.slug}`}
                                                className="flex items-center gap-2 text-[#009B4D] font-bold hover:gap-3 transition-all mt-auto w-fit"
                                            >
                                                Lire la suite <ArrowRight size={16} />
                                            </Link>
                                        </div>
                                    </div>
                                </AnimatedReveal>
                            ))}
                        </div>
                    )}
                </div>
            </main>
            <Footer />
        </div>
    );
}
