import { useState, useEffect, useRef } from 'react';
import AnimatedReveal from '@/components/AnimatedReveal';

function Counter({ end, suffix = '' }: { end: number; suffix?: string }) {
    const ref = useRef<HTMLSpanElement>(null);
    const [val, setVal] = useState(0);
    const [started, setStarted] = useState(false);

    useEffect(() => {
        const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setStarted(true); }, { threshold: 0.2 });
        if (ref.current) obs.observe(ref.current);
        return () => obs.disconnect();
    }, []);

    useEffect(() => {
        if (!started) return;
        const step = Math.max(1, Math.floor(end / 60));
        const id = setInterval(() => {
            setVal(v => {
                const next = v + step;
                if (next >= end) { clearInterval(id); return end; }
                return next;
            });
        }, 25);
        return () => clearInterval(id);
    }, [started, end]);

    return <span ref={ref}>{val.toLocaleString('fr-FR')}{suffix}</span>;
}

export default function UIBEnChiffres() {
    return (
        <section className="py-20 bg-white">
            <div className="container mx-auto px-6 max-w-6xl">

                {/* Titre */}
                <AnimatedReveal>
                    <div className="mb-16">
                        <p className="text-[#009B4D] font-semibold text-sm tracking-wide uppercase mb-2">Quelques repères</p>
                        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight">
                            L'UIB en chiffres
                        </h2>
                        <div className="w-12 h-0.5 bg-[#00599C] mt-4" />
                    </div>
                </AnimatedReveal>

                {/* Grands chiffres phares */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 rounded-2xl overflow-hidden mb-16">
                    {[
                        { val: 2500, suf: '+', label: 'Étudiants', sub: 'inscrits en 2024-2025' },
                        { val: 3, suf: '', label: 'Campus', sub: 'Mohammedia · Essaouira · Sidi Bennour' },
                        { val: 22, suf: '', label: 'Filières', sub: 'accréditées par l\'État' },
                        { val: 150, suf: '+', label: 'Enseignants', sub: 'permanents et vacataires' },
                    ].map((item, i) => (
                        <AnimatedReveal key={i} delay={i * 0.05}>
                            <div className="bg-white p-8 text-center h-full flex flex-col justify-center">
                                <div className="text-4xl md:text-5xl font-extrabold text-[#00599C] leading-none">
                                    <Counter end={item.val} suffix={item.suf} />
                                </div>
                                <div className="text-base font-semibold text-slate-800 mt-3">{item.label}</div>
                                <div className="text-xs text-slate-400 mt-1">{item.sub}</div>
                            </div>
                        </AnimatedReveal>
                    ))}
                </div>

                {/* Deux colonnes : Formation / Campus */}
                <div className="grid md:grid-cols-2 gap-10 mb-16">

                    {/* Formation */}
                    <AnimatedReveal>
                        <div>
                            <h3 className="text-lg font-bold text-slate-800 mb-5 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-[#00599C]" />
                                Formation
                            </h3>
                            <div className="space-y-4">
                                {[
                                    { val: 10, label: 'Licences professionnelles' },
                                    { val: 3, label: 'Masters spécialisés' },
                                    { val: 3, label: 'Cycles d\'ingénieur' },
                                    { val: 2, label: 'Années de classes préparatoires' },
                                    { val: 10, label: 'Parcours en formation continue' },
                                ].map((row, i) => (
                                    <div key={i} className="flex items-baseline justify-between border-b border-slate-100 pb-3">
                                        <span className="text-sm text-slate-600">{row.label}</span>
                                        <span className="text-xl font-bold text-[#00599C] tabular-nums">
                                            <Counter end={row.val} />
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </AnimatedReveal>

                    {/* Campus & Infrastructure */}
                    <AnimatedReveal delay={0.1}>
                        <div>
                            <h3 className="text-lg font-bold text-slate-800 mb-5 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-[#009B4D]" />
                                Campus & Infrastructure
                            </h3>
                            <div className="space-y-4">
                                {[
                                    { val: 7, label: 'Écoles et facultés' },
                                    { val: 15, label: 'Laboratoires équipés' },
                                    { val: 8, label: 'Salles informatiques' },
                                    { val: 3, label: 'Bibliothèques' },
                                    { val: 5, label: 'Blocs de simulation clinique' },
                                ].map((row, i) => (
                                    <div key={i} className="flex items-baseline justify-between border-b border-slate-100 pb-3">
                                        <span className="text-sm text-slate-600">{row.label}</span>
                                        <span className="text-xl font-bold text-[#009B4D] tabular-nums">
                                            <Counter end={row.val} />
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </AnimatedReveal>
                </div>

                {/* Bandeau Vie étudiante + Partenariats */}
                <AnimatedReveal>
                    <div className="bg-slate-50 rounded-2xl p-8 md:p-10 mb-16">
                        <div className="grid md:grid-cols-3 gap-8">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800 mb-5 flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-[#7C3AED]" />
                                    Vie étudiante
                                </h3>
                                <div className="space-y-3">
                                    {[
                                        { val: 15, suf: '+', label: 'Nationalités' },
                                        { val: 500, suf: '+', label: 'Diplômés / an' },
                                        { val: 30, suf: '+', label: 'Clubs étudiants' },
                                    ].map((r, i) => (
                                        <div key={i} className="flex items-center gap-3">
                                            <span className="text-2xl font-bold text-slate-800 w-16 text-right tabular-nums">
                                                <Counter end={r.val} suffix={r.suf} />
                                            </span>
                                            <span className="text-sm text-slate-500">{r.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <h3 className="text-lg font-bold text-slate-800 mb-5 flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-[#E11D48]" />
                                    Partenariats
                                </h3>
                                <div className="space-y-3">
                                    {[
                                        { val: 40, suf: '+', label: 'Partenaires industriels' },
                                        { val: 25, suf: '+', label: 'Conventions hospitalières' },
                                        { val: 10, suf: '+', label: 'Accords internationaux' },
                                    ].map((r, i) => (
                                        <div key={i} className="flex items-center gap-3">
                                            <span className="text-2xl font-bold text-slate-800 w-16 text-right tabular-nums">
                                                <Counter end={r.val} suffix={r.suf} />
                                            </span>
                                            <span className="text-sm text-slate-500">{r.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <h3 className="text-lg font-bold text-slate-800 mb-5 flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
                                    Insertion
                                </h3>
                                <div className="space-y-3">
                                    {[
                                        { val: 85, suf: '%', label: 'Taux d\'insertion' },
                                        { val: 95, suf: '%', label: 'Taux de réussite' },
                                        { val: 100, suf: '%', label: 'Stages garantis' },
                                    ].map((r, i) => (
                                        <div key={i} className="flex items-center gap-3">
                                            <span className="text-2xl font-bold text-slate-800 w-16 text-right tabular-nums">
                                                <Counter end={r.val} suffix={r.suf} />
                                            </span>
                                            <span className="text-sm text-slate-500">{r.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </AnimatedReveal>

                {/* Note */}
                <p className="text-xs text-slate-400 text-center">
                    Données indicatives — Année universitaire 2024-2025
                </p>
            </div>
        </section>
    );
}
