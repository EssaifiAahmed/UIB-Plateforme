import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import AnimatedReveal from '@/components/AnimatedReveal';
import { useQuery } from '@tanstack/react-query';
import { fetchFormations } from '@/lib/api';
import uibLogo from "@/assets/uib-logo.png";

const getFormationSchools = (formation: any) => {
  if (Array.isArray(formation.school)) {
    return formation.school.filter((school: any) => school && typeof school === 'object');
  }

  return formation.school && typeof formation.school === 'object' ? [formation.school] : [];
};

export default function FormationsSearch() {
  const [searchType, setSearchType] = useState<'initiale' | 'continue'>('initiale');
  const [selectedCampus, setSelectedCampus] = useState('');
  const [selectedInstitution, setSelectedInstitution] = useState('');
  const navigate = useNavigate();

  const { data: formations = [] } = useQuery({
    queryKey: ['all-formations'],
    queryFn: fetchFormations
  });

  const schoolOptions = useMemo(() => {
    const schools = new Map<string, { slug: string; nom: string; campus: string }>();

    formations.forEach((formation: any) => {
      getFormationSchools(formation).forEach((school: any) => {
        const slug = school.slug || String(school.id || school.nom || '');
        const campus = school.campus || '';

        if (slug && school.nom) {
          schools.set(`${slug}-${campus}`, {
            slug,
            nom: school.nom,
            campus,
          });
        }
      });
    });

    return Array.from(schools.values()).sort((a, b) => a.nom.localeCompare(b.nom));
  }, [formations]);

  const filteredEcoles = useMemo(() => {
    const schoolsBySlug = new Map<string, { slug: string; nom: string; campus: string }>();

    schoolOptions
      .filter((school) => !selectedCampus || school.campus === selectedCampus)
      .forEach((school) => {
        if (!schoolsBySlug.has(school.slug)) {
          schoolsBySlug.set(school.slug, school);
        }
      });

    return Array.from(schoolsBySlug.values()).sort((a, b) => a.nom.localeCompare(b.nom));
  }, [schoolOptions, selectedCampus]);

  const campusOptions = Array.from(
    new Set(schoolOptions.map((e) => e.campus).filter(Boolean))
  ).sort();

  const buildSearchUrl = (options?: { includeModalite?: boolean; campusOnly?: boolean }) => {
    const params = new URLSearchParams();

    if (options?.includeModalite !== false) {
      params.set('modalite', searchType);
    }

    if (selectedCampus) {
      params.set('campus', selectedCampus);
    }

    if (!options?.campusOnly && selectedInstitution) {
      params.set('ecole', selectedInstitution);
    }

    const query = params.toString();
    return query ? `/recherche?${query}` : '/recherche';
  };

  const handleSearch = () => {
    navigate(buildSearchUrl());
  };

  const handleViewAll = () => {
    navigate('/recherche');
  };

  const handleViewCampus = () => {
    navigate(buildSearchUrl({ includeModalite: false, campusOnly: true }));
  };

  const handleReset = () => {
    setSearchType('initiale');
    setSelectedCampus('');
    setSelectedInstitution('');
  };

  return (
    <section className="bg-slate-50 py-24 lg:py-32" id="formations-search">
      <div className="mx-auto max-w-7xl px-6">
        <AnimatedReveal>
          <div className="mb-12 text-center">
            <h2 className="text-4xl font-extrabold text-[#00599C]">Nos Formations</h2>
            <p className="mt-4 text-lg text-slate-600">Recherchez et découvrez le parcours qui correspond à vos ambitions.</p>
          </div>
        </AnimatedReveal>

        <AnimatedReveal>
          {/* SEARCH WIDGET CONTAINER */}
          <div className="flex flex-col md:flex-row overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-[#00599C]/5">

            {/* LEFT SIDE (Logo) */}
            <div className="flex w-full items-center justify-center bg-slate-50/50 p-10 md:w-1/3 border-r border-slate-100">
              <img src={uibLogo} alt="UIB Logo" className="h-24 w-auto object-contain opacity-50 grayscale transition-opacity hover:opacity-100 hover:grayscale-0" />
            </div>

            {/* RIGHT SIDE (Form) */}
            <div className="flex-1 p-8 md:p-10">
              {/* Radio buttons */}
              <div className="mb-8 flex flex-wrap gap-8">
                <label 
                  className="group flex cursor-pointer items-center gap-3"
                  onClick={() => setSearchType('initiale')}
                >
                  <div className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors ${searchType === 'initiale' ? 'border-[#00599C]' : 'border-slate-300 group-hover:border-slate-400'}`}>
                    {searchType === 'initiale' && <div className="h-2.5 w-2.5 rounded-full bg-[#00599C]" />}
                  </div>
                  <span className={`text-sm font-bold uppercase tracking-wider ${searchType === 'initiale' ? 'text-slate-900' : 'text-slate-500'}`}>
                    Formation Initiale
                  </span>
                </label>
                <label 
                  className="group flex cursor-pointer items-center gap-3"
                  onClick={() => setSearchType('continue')}
                >
                  <div className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors ${searchType === 'continue' ? 'border-[#00599C]' : 'border-slate-300 group-hover:border-slate-400'}`}>
                    {searchType === 'continue' && <div className="h-2.5 w-2.5 rounded-full bg-[#00599C]" />}
                  </div>
                  <span className={`text-sm font-bold uppercase tracking-wider ${searchType === 'continue' ? 'text-slate-900' : 'text-slate-500'}`}>
                    Formation Continue
                  </span>
                </label>
              </div>

              {/* Inputs */}
              <div className="mb-8 grid gap-4 sm:grid-cols-2">
                {/* Dropdown Campus */}
                <div className="relative">
                  <select
                    value={selectedCampus}
                    onChange={(e) => {
                      setSelectedCampus(e.target.value);
                      setSelectedInstitution(''); // Reset ecole if campus changes
                    }}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-slate-900 transition-colors focus:border-[#00599C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00599C]/20"
                  >
                    <option value="">- Tous les Campus -</option>
                    {campusOptions.map((campus) => (
                      <option key={campus as string} value={campus as string}>Campus {campus as string}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                </div>

                {/* Dropdown Ecoles */}
                <div className="relative">
                  <select
                    value={selectedInstitution}
                    onChange={(e) => setSelectedInstitution(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-slate-900 transition-colors focus:border-[#00599C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00599C]/20"
                  >
                    <option value="">- Toutes les Écoles -</option>
                    {filteredEcoles.map((e) => (
                      <option key={e.slug} value={e.slug}>{e.nom}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex flex-wrap items-center justify-end gap-4 border-t border-slate-100 pt-6">
                <button
                  onClick={handleViewAll}
                  className="rounded-xl border border-[#00599C]/20 bg-[#00599C]/5 px-6 py-3 text-sm font-bold text-[#00599C] transition-colors hover:bg-[#00599C]/10"
                >
                  VOIR TOUTES LES FORMATIONS
                </button>
                {selectedCampus && (
                  <button
                    onClick={handleViewCampus}
                    className="rounded-xl border border-[#009B4D]/20 bg-[#009B4D]/5 px-6 py-3 text-sm font-bold text-[#008040] transition-colors hover:bg-[#009B4D]/10"
                  >
                    FORMATIONS DU CAMPUS
                  </button>
                )}
                <button
                  onClick={handleReset}
                  className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                >
                  RÉINITIALISER
                </button>
                <button
                  onClick={handleSearch}
                  className="rounded-xl bg-[#00599C] px-8 py-3 text-sm font-bold text-white shadow-md shadow-[#00599C]/20 transition-all hover:bg-[#004680] hover:-translate-y-0.5"
                >
                  RECHERCHER
                </button>
              </div>
            </div>

          </div>
        </AnimatedReveal>
      </div>
    </section>
  );
}
