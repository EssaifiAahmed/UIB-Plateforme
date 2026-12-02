import type { ElementType } from "react";
import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import AnimatedReveal from "@/components/AnimatedReveal";
import { BookOpen, BriefcaseBusiness, FlaskConical, GraduationCap, Network, Users, WalletCards } from "lucide-react";

const services = [
    { title: "Service RH", icon: Users },
    { title: "Service Finance", icon: WalletCards },
    { title: "Service Scolarité", icon: BookOpen },
];

export default function Organigramme() {
    return (
        <div className="min-h-screen bg-white">
            <Header />
            <main className="pt-32 pb-24">
                <div className="container mx-auto px-6 max-w-7xl">
                    <AnimatedReveal>
                        <div className="text-center mb-16">
                            <span className="text-[#009B4D] font-bold uppercase tracking-widest text-sm flex justify-center items-center gap-2 mb-3">
                                <Network size={18} /> Structure
                            </span>
                            <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-6">Organigramme</h1>
                            <p className="text-slate-600 text-lg max-w-2xl mx-auto">
                                L'UIB est organisée autour d'une gouvernance claire qui coordonne les pôles académiques, administratifs et scientifiques.
                            </p>
                        </div>
                    </AnimatedReveal>

                    <AnimatedReveal delay={0.2}>
                        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg md:p-10">
                            <div className="mx-auto max-w-5xl">
                                <div className="flex justify-center">
                                    <MainNode
                                        title="Président"
                                        subtitle="Hicham Medromi"
                                        icon={BriefcaseBusiness}
                                    />
                                </div>

                                <Connector />

                                <div className="grid gap-6 md:grid-cols-2">
                                    <LargeNode
                                        title="Directeurs Pédagogiques"
                                        subtitle="Coordination académique"
                                        icon={GraduationCap}
                                        tone="green"
                                    />
                                    <LargeNode
                                        title="Pôle de Recherche"
                                        subtitle="Innovation, projets et production scientifique"
                                        icon={FlaskConical}
                                        tone="blue"
                                    />
                                </div>

                                <Connector />

                                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 md:p-6">
                                    <h2 className="mb-5 text-center text-sm font-black uppercase tracking-widest text-slate-500">
                                        Services Administratifs
                                    </h2>
                                    <div className="grid gap-4 md:grid-cols-3">
                                        {services.map((service) => (
                                            <ServiceNode key={service.title} title={service.title} icon={service.icon} />
                                        ))}
                                    </div>
                                </div>

                                <Connector />

                                <div className="flex justify-center">
                                    <LargeNode
                                        title="Professeurs"
                                        subtitle="Enseignement, encadrement et accompagnement des étudiants"
                                        icon={Users}
                                        tone="neutral"
                                    />
                                </div>
                            </div>
                        </section>
                    </AnimatedReveal>
                </div>
            </main>
            <Footer />
        </div>
    );
}

function Connector() {
    return <div className="mx-auto h-10 w-px bg-slate-300" />;
}

function MainNode({ title, subtitle, icon: Icon }: { title: string; subtitle: string; icon: ElementType }) {
    return (
        <div className="w-full max-w-md rounded-2xl bg-[#00599C] px-8 py-6 text-center text-white shadow-xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/15">
                <Icon size={28} />
            </div>
            <h2 className="text-2xl font-black">{title}</h2>
            <p className="mt-1 text-sm font-semibold text-white/80">{subtitle}</p>
        </div>
    );
}

function LargeNode({
    title,
    subtitle,
    icon: Icon,
    tone,
}: {
    title: string;
    subtitle: string;
    icon: ElementType;
    tone: "blue" | "green" | "neutral";
}) {
    const styles = {
        blue: "border-[#00599C] bg-blue-50 text-[#00599C]",
        green: "border-[#009B4D] bg-emerald-50 text-[#007A3D]",
        neutral: "border-slate-300 bg-slate-50 text-slate-800",
    };

    return (
        <div className={`rounded-2xl border-2 p-6 text-center shadow-sm ${styles[tone]}`}>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
                <Icon size={24} />
            </div>
            <h2 className="text-xl font-black">{title}</h2>
            <p className="mt-2 text-sm font-medium text-slate-600">{subtitle}</p>
        </div>
    );
}

function ServiceNode({ title, icon: Icon }: { title: string; icon: ElementType }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#00599C]/10 text-[#00599C]">
                <Icon size={20} />
            </div>
            <h3 className="font-extrabold text-slate-900">{title}</h3>
        </div>
    );
}
