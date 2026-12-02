import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import AnimatedReveal from "@/components/AnimatedReveal";
import LUm6SsEnChiffres from "@/pages/Home/sections/LUm6SsEnChiffres";

export default function Chiffres() {
    return (
        <div className="min-h-screen bg-white">
            <Header />
            <main className="pt-32 pb-24">
                <div className="container mx-auto px-6 max-w-7xl">
                    <AnimatedReveal>
                        <div className="text-center mb-16">
                            <span className="text-[#00599C] font-bold uppercase tracking-widest text-sm mb-3 block">
                                Statistiques
                            </span>
                            <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-6">L'UIB en chiffres</h1>
                            <p className="text-slate-600 text-lg max-w-2xl mx-auto">
                                Notre impact mesuré à travers les chiffres clés qui font la force de notre institution.
                            </p>
                        </div>
                    </AnimatedReveal>
                    
                    {/* Reusing the existing statistics component from the Home page */}
                    <div className="mt-8 rounded-3xl overflow-hidden shadow-xl border border-slate-100">
                        <LUm6SsEnChiffres />
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
