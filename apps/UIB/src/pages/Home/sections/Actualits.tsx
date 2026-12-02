import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, BookOpen, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import AnimatedReveal from '@/components/AnimatedReveal';
import { useQuery } from '@tanstack/react-query';
import { fetchNews, getImageUrl } from '@/lib/api';

export default function Actualits() {
    const [currentIndex, setCurrentIndex] = useState(0);

    const { data: news = [], isLoading } = useQuery({
        queryKey: ['news'],
        queryFn: fetchNews
    });

    const nextSlide = () => {
        setCurrentIndex((prev) => (prev >= news.length - 3 ? 0 : prev + 1));
    };

    const prevSlide = () => {
        setCurrentIndex((prev) => (prev === 0 ? news.length - 3 : prev - 1));
    };

    return (
        <section className="bg-slate-50 py-24 overflow-hidden">
            <div className="container mx-auto px-6 max-w-7xl">
                <AnimatedReveal>
                    <div className="mb-12 flex items-center justify-between">
                        <div>
                            <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">À la une</span>
                            <h2 className="text-4xl font-extrabold text-[#00599C] mt-2">Actualités & Événements</h2>
                        </div>
                        <div className="flex items-center gap-6">
                            <Link 
                                to="/actualites" 
                                className="hidden md:block text-slate-500 font-bold text-sm hover:text-[#00599C] transition-colors"
                            >
                                Voir toutes les actualités
                            </Link>
                            <div className="flex gap-2">
                                <button 
                                    onClick={prevSlide}
                                    className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 transition-all hover:bg-slate-50 hover:shadow-lg active:scale-95"
                                >
                                    <ChevronLeft className="h-5 w-5" />
                                </button>
                                <button 
                                    onClick={nextSlide}
                                    className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 transition-all hover:bg-slate-50 hover:shadow-lg active:scale-95"
                                >
                                    <ChevronRight className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="relative overflow-hidden">
                        {isLoading ? (
                            <div className="flex justify-center items-center h-64">
                                <Loader2 className="h-8 w-8 animate-spin text-[#00599C]" />
                            </div>
                        ) : news.length === 0 ? (
                            <div className="flex justify-center items-center h-64 text-slate-500">
                                Aucune actualité disponible pour le moment.
                            </div>
                        ) : (
                            <motion.div 
                                className="flex gap-8"
                                animate={{ x: `-${currentIndex * (100 / 3 + 0.6)}%` }}
                                transition={{ type: "spring", stiffness: 200, damping: 25 }}
                            >
                                {news.map((item: any) => {
                                    const dateObj = new Date(item.date);
                                    const day = dateObj.getDate().toString().padStart(2, '0');
                                    const month = dateObj.toLocaleString('fr-FR', { month: 'short' });
                                    
                                    return (
                                    <div key={item.id} className="w-[calc(33.333%-16px)] flex-shrink-0">
                                        <Link to={`/actualites/${item.slug}`} className="group block h-full bg-white rounded-[2rem] overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 border border-slate-100">
                                            <div className="relative h-56 overflow-hidden bg-slate-100">
                                                {item.image ? (
                                                    <img 
                                                        src={getImageUrl(item.image)} 
                                                        alt={item.title} 
                                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-slate-100">
                                                        <BookOpen className="h-16 w-16 text-slate-200" />
                                                    </div>
                                                )}
                                                <div className="absolute left-6 top-6 bg-white/95 backdrop-blur-sm rounded-2xl px-4 py-2 text-center shadow-lg border border-slate-100">
                                                    <span className="block text-xl font-black text-[#00599C] leading-none">{day}</span>
                                                    <span className="block text-[10px] font-bold uppercase text-slate-400 mt-1">{month}</span>
                                                </div>
                                            </div>
                                            
                                            <div className="p-8">
                                                <div className="flex items-center gap-2 mb-4">
                                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#00599C] bg-[#00599C]/5 px-3 py-1 rounded-full">{item.category}</span>
                                                </div>
                                                <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-[#00599C] transition-colors leading-tight mb-4 line-clamp-2">
                                                    {item.title}
                                                </h3>
                                                <p className="text-slate-500 text-sm leading-relaxed line-clamp-3">
                                                    {item.excerpt}
                                                </p>
                                            </div>
                                        </Link>
                                    </div>
                                )})}
                            </motion.div>
                        )}
                    </div>
                </AnimatedReveal>
            </div>
        </section>
    );
}
