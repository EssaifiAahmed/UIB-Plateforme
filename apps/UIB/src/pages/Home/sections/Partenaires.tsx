import AnimatedReveal from '@/components/AnimatedReveal';
import { useQuery } from '@tanstack/react-query';
import { fetchPartners, getImageUrl } from '@/lib/api';

export default function Partenaires() {
    const { data: partners = [], isLoading } = useQuery({
        queryKey: ['partners'],
        queryFn: fetchPartners
    });

    if (isLoading || partners.length === 0) return null;

    // Duplicate the partners list to ensure a seamless infinite scroll
    const scrollingPartners = [...partners, ...partners, ...partners];

    return (
        <section className="bg-white py-16 border-t border-slate-50 overflow-hidden relative">
            <div className="container mx-auto px-6 max-w-7xl mb-10">
                <AnimatedReveal>
                    <div className="text-center">
                        <span className="text-[#009B4D] text-xs font-bold uppercase tracking-widest">Collaborations</span>
                        <h2 className="text-2xl font-extrabold text-black mt-2">Nos Partenaires Stratégiques</h2>
                    </div>
                </AnimatedReveal>
            </div>

            <div className="relative">
                {/* Fade overlays for smooth scrolling entry/exit */}
                <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-32 bg-gradient-to-r from-white to-transparent" />
                <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-32 bg-gradient-to-l from-white to-transparent" />

                <div className="flex w-max animate-scroll gap-16 px-6 items-center transition-opacity duration-700 hover:[animation-play-state:paused]">
                    {scrollingPartners.map((partner: any, i: number) => (
                        <a 
                            key={i} 
                            href={partner.website || "#"} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="flex h-16 w-32 items-center justify-center transition-all duration-300 hover:scale-110 shrink-0"
                            title={partner.name}
                        >
                            <img 
                                src={getImageUrl(partner.logo)} 
                                alt={partner.name} 
                                className="max-h-full max-w-full object-contain"
                            />
                        </a>
                    ))}
                </div>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes scroll {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-33.33%); }
                }
                .animate-scroll {
                    animation: scroll 30s linear infinite;
                }
            `}} />
        </section>
    );
}
