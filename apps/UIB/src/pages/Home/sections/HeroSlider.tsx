import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchTenantDocs, getImageUrl } from "@/lib/api";

export default function HeroSlider() {
    const [current, setCurrent] = useState(0);

    const { data: slides, isLoading, error } = useQuery({
        queryKey: ['hero-slides-mixed'],
        queryFn: async () => {
            const [standardSlides, featuredNews] = await Promise.all([
                fetchTenantDocs('hero-slides', 'sort=order&depth=1'),
                fetchTenantDocs('news', 'where[featuredInHero][equals]=true&depth=1')
            ]);

            const newsSlides = featuredNews.map((news: any) => ({
                id: `news-${news.id}`,
                title: news.title,
                subtitle: news.excerpt,
                backgroundImage: news.image,
                ctaText: 'Lire l\'article',
                ctaLink: `/actualites/${news.slug}`,
                order: 999 // Put news slides at the end, or you can randomize
            }));

            return [...standardSlides, ...newsSlides];
        }
    });

    const next = useCallback(() => {
        if (!slides || slides.length === 0) return;
        setCurrent((prev) => (prev + 1) % slides.length);
    }, [slides]);

    const prev = useCallback(() => {
        if (!slides || slides.length === 0) return;
        setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
    }, [slides]);

    useEffect(() => {
        if (!slides || slides.length <= 1) return;
        const timer = setInterval(next, 6000);
        return () => clearInterval(timer);
    }, [next, slides]);

    if (isLoading) {
        return (
            <div className="relative h-[650px] w-full flex items-center justify-center bg-slate-900">
                <Loader2 className="h-12 w-12 animate-spin text-white opacity-20" />
            </div>
        );
    }

    if (!slides || slides.length === 0) {
        return (
            <section className="relative h-[650px] w-full flex items-center justify-center bg-slate-900 text-white text-center p-10">
                <div>
                    <h1 className="text-4xl font-black mb-4">Bienvenue à l'UIB</h1>
                    <p className="text-xl text-white/70">Configurez vos bannières dans le CMS.</p>
                </div>
            </section>
        );
    }

    return (
        <section className="relative h-[650px] w-full overflow-hidden bg-slate-900">
            {slides.map((slide: any, i: number) => (
                <div
                    key={slide.id}
                    className={`absolute inset-0 transition-opacity duration-1000 ${i === current ? "opacity-100" : "opacity-0"
                        }`}
                >
                    <img
                        src={getImageUrl(slide.backgroundImage)}
                        alt={slide.title}
                        className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50" />

                    {i === current && (
                        <div className="relative z-10 h-full flex items-center">
                            <div className="container mx-auto px-8 max-w-7xl">
                                <div className="max-w-2xl text-white">
                                    <h1 className="text-4xl md:text-6xl font-black mb-6 leading-tight animate-in fade-in slide-in-from-bottom-4 duration-700">
                                        {slide.title}
                                    </h1>
                                    <p className="text-lg md:text-xl text-white/90 mb-10 leading-relaxed animate-in fade-in slide-in-from-bottom-6 duration-700 delay-200">
                                        {slide.subtitle}
                                    </p>
                                    <div className="flex flex-wrap gap-4 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-400">
                                        {slide.ctaLink && (
                                            <Link to={slide.ctaLink}>
                                                <Button size="lg" className="bg-[#00599C] hover:bg-[#004a82] text-white rounded-full px-8 py-6 font-bold border-none">
                                                    {slide.ctaText || "En savoir plus"}
                                                </Button>
                                            </Link>
                                        )}
                                        {slide.cta2Link && (
                                            <Link to={slide.cta2Link}>
                                                <Button size="lg" variant="outline" className="bg-white text-[#00599C] hover:bg-white/90 rounded-full px-8 py-6 font-bold border-none shadow-xl">
                                                    {slide.cta2Text || "Contact"}
                                                </Button>
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            ))}

            {slides.length > 1 && (
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
                    {slides.map((_: any, i: number) => (
                        <button
                            key={i}
                            onClick={() => setCurrent(i)}
                            className={`transition-all duration-500 rounded-full bg-white/90 ${i === current ? "w-10 h-2" : "w-2 h-2 opacity-50 hover:opacity-100"
                                }`}
                            aria-label={`Aller à la diapositive ${i + 1}`}
                        />
                    ))}
                </div>

            )}
        </section>
    );
}
