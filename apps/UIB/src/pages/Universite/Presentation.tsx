import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import AnimatedReveal from "@/components/AnimatedReveal";
import { Building2, Target, Globe } from "lucide-react";

export default function Presentation() {
    return (
        <div className="min-h-screen bg-white">
            <Header />
            <main className="pt-32 pb-24">
                <div className="container mx-auto px-6 max-w-7xl">
                    <AnimatedReveal>
                        <div className="text-center mb-16">
                            <span className="text-[#009B4D] font-bold uppercase tracking-widest text-sm flex justify-center items-center gap-2 mb-3">
                                <Building2 size={18} /> L'Université
                            </span>
                            <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-6">Présentation de l'UIB</h1>
                            <p className="text-slate-600 text-lg max-w-3xl mx-auto">
                                L'Université Internationale Bleu (UIB) est une institution de premier plan dédiée à l'excellence académique, l'innovation technologique et la recherche scientifique de pointe.
                            </p>
                        </div>
                    </AnimatedReveal>

                    <div className="grid md:grid-cols-2 gap-12 items-center mb-24">
                        <AnimatedReveal>
                            <img 
                                src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=800" 
                                alt="Campus UIB" 
                                className="rounded-3xl shadow-xl w-full"
                            />
                        </AnimatedReveal>
                        <AnimatedReveal delay={0.2}>
                            <h2 className="text-3xl font-bold text-slate-900 mb-6">Notre Histoire et Notre Vision</h2>
                            <p className="text-slate-600 mb-6 leading-relaxed">
                                Fondée avec l'ambition de devenir un hub continental pour l'éducation supérieure, l'UIB s'efforce de former les leaders de demain. Nous croyons fermement que l'éducation est le principal moteur du développement socio-économique.
                            </p>
                            <p className="text-slate-600 mb-6 leading-relaxed">
                                Notre université se distingue par une approche pédagogique innovante, combinant rigueur académique, expérience pratique et ouverture à l'international.
                            </p>
                            <ul className="space-y-4">
                                <li className="flex items-center gap-3 text-slate-800 font-medium">
                                    <Target className="text-[#00599C]" size={20} /> Excellence académique reconnue
                                </li>
                                <li className="flex items-center gap-3 text-slate-800 font-medium">
                                    <Globe className="text-[#00599C]" size={20} /> Ouverture sur le monde et partenariats globaux
                                </li>
                            </ul>
                        </AnimatedReveal>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
