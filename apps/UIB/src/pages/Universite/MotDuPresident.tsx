import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import AnimatedReveal from "@/components/AnimatedReveal";
import { Quote } from "lucide-react";

export default function MotDuPresident() {
    return (
        <div className="min-h-screen bg-white">
            <Header />
            <main className="pt-32 pb-24">
                <div className="container mx-auto px-6 max-w-7xl">
                    <AnimatedReveal>
                        <div className="text-center mb-16">
                            <span className="text-[#00599C] font-bold uppercase tracking-widest text-sm flex justify-center items-center gap-2 mb-3">
                                Gouvernance
                            </span>
                            <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-6">Mot du Président</h1>
                        </div>
                    </AnimatedReveal>

                    <div className="max-w-4xl mx-auto bg-slate-50 rounded-3xl p-8 md:p-12 border border-slate-100 shadow-xl relative mt-16">
                        <div className="absolute -top-16 left-1/2 transform -translate-x-1/2">
                            <img
                                src="/president/hicham-medromi.jpg"
                                alt="Hicham Medromi"
                                className="w-32 h-32 rounded-full border-4 border-white shadow-lg object-cover"
                            />
                        </div>

                        <AnimatedReveal delay={0.2}>
                            <div className="mt-12 text-center mb-10">
                                <h2 className="text-2xl font-bold text-slate-900">Hicham Medromi</h2>
                                <p className="text-[#009B4D] font-semibold mt-1">Président de l'Université Internationale Bleu</p>
                            </div>

                            <div className="relative">
                                <Quote className="absolute -top-6 -left-6 text-[#00599C]/10 w-16 h-16 transform -rotate-12" />
                                <div className="space-y-6 text-slate-700 text-lg leading-relaxed relative z-10 px-4 md:px-8">
                                    <p>
                                        "Bienvenue à l'Université Internationale Bleu. Notre ambition est de construire un environnement académique exigeant, ouvert sur les métiers d'avenir et attentif à l'épanouissement de chaque étudiant."
                                    </p>
                                    <p>
                                        "À l'UIB, la formation ne se limite pas aux savoirs théoriques. Elle associe compétences professionnelles, innovation, culture de projet et accompagnement de proximité afin de préparer des profils responsables et opérationnels."
                                    </p>
                                    <p>
                                        "Notre mission est d'offrir aux jeunes un cadre de confiance où ils peuvent apprendre, entreprendre, expérimenter et contribuer au développement de leurs territoires."
                                    </p>
                                    <p className="font-semibold italic pt-4">
                                        "Nous vous invitons à rejoindre une communauté engagée, ambitieuse et tournée vers l'avenir."
                                    </p>
                                </div>
                                <Quote className="absolute -bottom-6 -right-6 text-[#009B4D]/10 w-16 h-16 transform rotate-12" />
                            </div>
                        </AnimatedReveal>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
