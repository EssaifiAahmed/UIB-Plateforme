import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import { useSearchParams, Link } from "react-router-dom";
import { useQuery } from '@tanstack/react-query';
import { fetchFormations } from '@/lib/api';
import { Search, MapPin, Building2, Clock, ChevronRight, ChevronDown, SlidersHorizontal } from "lucide-react";
import AnimatedReveal from "@/components/AnimatedReveal";
import { useMemo } from "react";
import uibCampus from "@/assets/uib-campus.png";

const images = [
    "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&q=80&w=800",
];

const getTypeLabel = (type: string) => {
    switch (type) {
        case 'LICENCE': return 'Licences';
        case 'MASTER': return 'Masters';
        case 'CYCLE_INGENIEUR': return 'Cycles d\'Ingénieur';
        case 'CLASSE_PREPA': return 'Classes Préparatoires';
        default: return type;
    }
};

const getFormationSchools = (formation: any) => {
    if (Array.isArray(formation.school)) {
        return formation.school.filter((school: any) => school && typeof school === 'object');
    }

    return formation.school && typeof formation.school === 'object' ? [formation.school] : [];
};

const normalizeFormationRows = (formationsList: any[]) => {
    const allFormations = new Map<string, any>();

    formationsList.forEach((formation: any) => {
        const schools = getFormationSchools(formation);
        const normalizedSchools = schools.length ? schools : [null];

        normalizedSchools.forEach((school: any) => {
            const campusId = school?.campusId || school?.campus_id || school?.campus || 'global';
            const ecoleSlug = school?.slug || '';
            const resultKey = `${formation.code}-${ecoleSlug || school?.id || 'global'}-${campusId}`;

            allFormations.set(resultKey, {
                ...formation,
                resultKey,
                ecoleNom: school?.nom || school?.shortName || 'École',
                campus: school?.campus || 'Campus',
                campusId: school?.campusId || school?.campus_id || null,
                ecoleSlug,
                accentColor: school?.accentColor || 'text-[#00599C]'
            });
        });
    });

    return Array.from(allFormations.values());
};

export default function Recherche() {
    const [searchParams, setSearchParams] = useSearchParams();
    const legacyTypeQuery = searchParams.get("type");
    const modaliteQuery = searchParams.get("modalite") || (legacyTypeQuery === 'initiale' || legacyTypeQuery === 'continue' ? legacyTypeQuery : '');
    const formationTypeQuery = searchParams.get("formationType") || (legacyTypeQuery && legacyTypeQuery !== 'initiale' && legacyTypeQuery !== 'continue' ? legacyTypeQuery : '');
    const campusQuery = searchParams.get("campus");
    const ecoleQuery = searchParams.get("ecole");

    // UIB Recherche fetches ALL formations across all schools (not tenant-filtered)
    const { data: formationsList = [], isLoading, isError } = useQuery({
        queryKey: ['all-formations'],
        queryFn: fetchFormations
    });

    const allFormations = useMemo(() => normalizeFormationRows(formationsList), [formationsList]);

    const campusOptions = useMemo(() => (
        Array.from(new Set(allFormations.map((formation) => formation.campus).filter((campus) => campus && campus !== 'Campus'))).sort()
    ), [allFormations]);

    const ecoleOptions = useMemo(() => {
        const schools = new Map<string, { slug: string; nom: string }>();

        allFormations.forEach((formation) => {
            if (!formation.ecoleSlug || !formation.ecoleNom) return;
            if (campusQuery && formation.campus !== campusQuery) return;

            schools.set(formation.ecoleSlug, {
                slug: formation.ecoleSlug,
                nom: formation.ecoleNom,
            });
        });

        return Array.from(schools.values()).sort((a, b) => a.nom.localeCompare(b.nom));
    }, [allFormations, campusQuery]);

    const typeOptions = useMemo(() => (
        Array.from(new Set(allFormations.map((formation) => formation.type).filter(Boolean))).sort()
    ), [allFormations]);

    const results = useMemo(() => {
        return allFormations.filter(f => {
            // Filtre par modalité (initiale ou continue)
            const formationModalite = f.modalite || 'initiale';
            if (modaliteQuery && formationModalite !== modaliteQuery) return false;

            // Filtre par type de formation (Licence, Master, Cycle...)
            if (formationTypeQuery && f.type !== formationTypeQuery) return false;
            
            // Filtre par campus
            if (campusQuery && f.campus !== campusQuery) return false;
            
            // Filtre par école
            if (ecoleQuery && f.ecoleSlug !== ecoleQuery) return false;
            
            return true;
        });
    }, [allFormations, modaliteQuery, formationTypeQuery, campusQuery, ecoleQuery]);

    const updateFilter = (key: string, value: string) => {
        const next = new URLSearchParams(searchParams);

        if (value) {
            next.set(key, value);
        } else {
            next.delete(key);
        }

        if (key === 'campus') {
            next.delete('ecole');
        }

        // Keep old links readable, but write the new explicit filter names.
        if (key === 'modalite' || key === 'formationType') {
            next.delete('type');
        }

        setSearchParams(next);
    };

    const resetFilters = () => {
        setSearchParams(new URLSearchParams());
    };

    // Grouper les résultats par type
    const groupedResults = useMemo(() => {
        return results.reduce((acc, formation) => {
            if (!acc[formation.type]) {
                acc[formation.type] = [];
            }
            acc[formation.type].push(formation);
            return acc;
        }, {} as Record<string, any[]>);
    }, [results]);

    return (
        <div className="min-h-screen bg-slate-50">
            <Header />
            <main className="pt-32 pb-24">
                <div className="container mx-auto px-6 max-w-7xl">
                    <AnimatedReveal>
                        <div className="mb-12">
                            <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-4 flex items-center gap-3">
                                <Search className="text-[#00599C]" size={36} />
                                Résultats de la recherche
                            </h1>
                            <div className="flex flex-wrap gap-3 text-sm">
                                {modaliteQuery && (
                                    <span className="bg-white border border-slate-200 px-4 py-2 rounded-full font-bold text-slate-700 shadow-sm">
                                        Modalité : <span className="text-[#00599C] capitalize">{modaliteQuery}</span>
                                    </span>
                                )}
                                {formationTypeQuery && (
                                    <span className="bg-white border border-slate-200 px-4 py-2 rounded-full font-bold text-slate-700 shadow-sm">
                                        Type : <span className="text-[#00599C]">{getTypeLabel(formationTypeQuery)}</span>
                                    </span>
                                )}
                                {campusQuery && (
                                    <span className="bg-white border border-slate-200 px-4 py-2 rounded-full font-bold text-slate-700 shadow-sm flex items-center gap-2">
                                        <MapPin size={14} className="text-[#009B4D]"/> {campusQuery}
                                    </span>
                                )}
                                {ecoleQuery && (
                                    <span className="bg-white border border-slate-200 px-4 py-2 rounded-full font-bold text-slate-700 shadow-sm flex items-center gap-2">
                                        <Building2 size={14} className="text-[#00599C]"/> {ecoleOptions.find((ecole) => ecole.slug === ecoleQuery)?.nom || ecoleQuery}
                                    </span>
                                )}
                            </div>
                        </div>
                    </AnimatedReveal>

                    <AnimatedReveal delay={0.05}>
                        <div className="mb-10 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="mb-4 flex items-center justify-between gap-4">
                                <div className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-[#00599C]">
                                    <SlidersHorizontal size={18} />
                                    Filtres
                                </div>
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900"
                                >
                                    Réinitialiser
                                </button>
                            </div>

                            <div className="grid gap-4 md:grid-cols-4">
                                <div className="relative">
                                    <select
                                        value={campusQuery || ''}
                                        onChange={(e) => updateFilter('campus', e.target.value)}
                                        className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 outline-none transition-colors focus:border-[#00599C] focus:bg-white focus:ring-2 focus:ring-[#00599C]/20"
                                    >
                                        <option value="">Tous les campus</option>
                                        {campusOptions.map((campus) => (
                                            <option key={campus} value={campus}>Campus {campus}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                </div>

                                <div className="relative">
                                    <select
                                        value={ecoleQuery || ''}
                                        onChange={(e) => updateFilter('ecole', e.target.value)}
                                        className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 outline-none transition-colors focus:border-[#00599C] focus:bg-white focus:ring-2 focus:ring-[#00599C]/20"
                                    >
                                        <option value="">Toutes les écoles</option>
                                        {ecoleOptions.map((ecole) => (
                                            <option key={ecole.slug} value={ecole.slug}>{ecole.nom}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                </div>

                                <div className="relative">
                                    <select
                                        value={formationTypeQuery || ''}
                                        onChange={(e) => updateFilter('formationType', e.target.value)}
                                        className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 outline-none transition-colors focus:border-[#00599C] focus:bg-white focus:ring-2 focus:ring-[#00599C]/20"
                                    >
                                        <option value="">Tous les types</option>
                                        {typeOptions.map((type) => (
                                            <option key={type} value={type}>{getTypeLabel(type)}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                </div>

                                <div className="relative">
                                    <select
                                        value={modaliteQuery || ''}
                                        onChange={(e) => updateFilter('modalite', e.target.value)}
                                        className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 outline-none transition-colors focus:border-[#00599C] focus:bg-white focus:ring-2 focus:ring-[#00599C]/20"
                                    >
                                        <option value="">Toutes les modalités</option>
                                        <option value="initiale">Formation Initiale</option>
                                        <option value="continue">Formation Continue</option>
                                    </select>
                                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                </div>
                            </div>
                        </div>
                    </AnimatedReveal>

                    <div className="space-y-16">
                        {isLoading ? (
                            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm">
                                <h3 className="text-xl font-bold text-slate-900 mb-2">Chargement des formations...</h3>
                            </div>
                        ) : isError ? (
                            <AnimatedReveal>
                                <div className="bg-white rounded-3xl p-12 text-center border border-red-100 shadow-sm">
                                    <Search className="mx-auto text-red-200 mb-4" size={64} />
                                    <h3 className="text-xl font-bold text-slate-900 mb-2">Recherche momentanément indisponible</h3>
                                    <p className="text-slate-500">Les formations sont récupérées depuis la base principale. Réessayez dans quelques instants.</p>
                                </div>
                            </AnimatedReveal>
                        ) : results.length === 0 ? (
                            <AnimatedReveal>
                                <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm">
                                    <Search className="mx-auto text-slate-300 mb-4" size={64} />
                                    <h3 className="text-xl font-bold text-slate-900 mb-2">Aucune formation trouvée</h3>
                                    <p className="text-slate-500">Essayez de modifier vos critères de recherche.</p>
                                </div>
                            </AnimatedReveal>
                        ) : (
                            <>
                                {Object.keys(groupedResults).sort().map((type, groupIdx) => (
                                    <div key={type} className="space-y-6">
                                        <AnimatedReveal delay={0.1}>
                                            <h2 className="text-2xl font-extrabold text-[#00599C] border-b-2 border-slate-200 pb-3">
                                                {getTypeLabel(type)}
                                                <span className="ml-3 text-sm font-medium text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
                                                    {groupedResults[type].length} formation{groupedResults[type].length > 1 ? 's' : ''}
                                                </span>
                                            </h2>
                                        </AnimatedReveal>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                            {groupedResults[type].map((formation, idx) => {
                                                const imageSrc = images[(groupIdx * 10 + idx) % images.length];
                                                
                                                return (
                                                    <AnimatedReveal key={formation.resultKey || formation.code} delay={idx * 0.1}>
                                                        <div className="bg-white rounded-2xl flex flex-col h-full overflow-hidden shadow-sm border border-slate-200 hover:shadow-lg transition-all duration-300 group hover:-translate-y-1">
                                                            
                                                            {/* Image Header with Badges */}
                                                            <div className="relative h-48 w-full overflow-hidden">
                                                                <div className="absolute inset-0 bg-[#00599C]/20 group-hover:bg-transparent transition-colors z-10" />
                                                                <img 
                                                                    src={imageSrc} 
                                                                    alt={formation.nom} 
                                                                    onError={(event) => {
                                                                        event.currentTarget.src = uibCampus;
                                                                    }}
                                                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                                />
                                                                <div className="absolute bottom-4 left-4 z-20 flex flex-wrap gap-2">
                                                                    <span className="bg-[#009B4D] text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-sm">
                                                                        {formation.type}
                                                                    </span>
                                                                    <span className="bg-white text-slate-800 text-xs font-bold px-3 py-1.5 rounded-full shadow-sm">
                                                                        {formation.campus}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            
                                                            {/* Content */}
                                                            <div className="p-6 flex flex-col flex-grow">
                                                                <h3 className="text-xl font-bold text-slate-900 mb-4 line-clamp-2 leading-tight group-hover:text-[#00599C] transition-colors">
                                                                    {formation.nom}
                                                                </h3>
                                                                
                                                                <div className="space-y-3 mb-8 flex-grow">
                                                                    <div className="flex items-center gap-2 text-sm text-slate-500">
                                                                        <Clock size={16} /> 
                                                                        <span>Durée : {formation.duree} an{formation.duree > 1 ? 's' : ''}</span>
                                                                    </div>
                                                                    <div className="flex items-start gap-2 text-sm text-[#009B4D] font-medium">
                                                                        <Building2 size={16} className="mt-0.5 shrink-0" />
                                                                        <span className="line-clamp-2">{formation.ecoleNom}</span>
                                                                    </div>
                                                                </div>
                                                                
                                                                {/* Action Link */}
                                                                {formation.externalUrl ? (
                                                                    <a
                                                                        href={formation.externalUrl}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                        className="mt-auto inline-flex items-center gap-1 text-[#009B4D] font-bold text-sm hover:underline hover:text-[#008040] transition-colors"
                                                                    >
                                                                        En savoir plus <ChevronRight size={16} />
                                                                    </a>
                                                                ) : (
                                                                    <Link 
                                                                        to={`/filiere/${formation.code}`} 
                                                                        className="mt-auto inline-flex items-center gap-1 text-[#009B4D] font-bold text-sm hover:underline hover:text-[#008040] transition-colors"
                                                                    >
                                                                        En savoir plus <ChevronRight size={16} />
                                                                    </Link>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </AnimatedReveal>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
