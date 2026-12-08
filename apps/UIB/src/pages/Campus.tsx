import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";
import SmoothScroll from "../components/SmoothScroll";
import AnimatedReveal from "../components/AnimatedReveal";
import Header from "../reusable_sections/Header";
import Footer from "../reusable_sections/Footer";
import { fetchCampuses, fetchSchools, getImageUrl } from "../lib/api";
import type { CampusDocument, School } from "../lib/payloadTypes";

const cityKey = (city: string) =>
  city
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();

// Approximate pin positions (% of the map card) for /UIB/morocco-map.png.
// The pin's tip sits exactly on this point. Tweak values if needed.
// Coordinates set in the CMS (locationCoords) take priority over these.
const CITY_COORDS: Record<string, { top: string; left: string }> = {
  tanger: { top: "19.4%", left: "69.1%" },
  tetouan: { top: "19.5%", left: "71.7%" },
  oujda: { top: "23.8%", left: "85.9%" },
  kenitra: { top: "25.1%", left: "65.7%" },
  rabat: { top: "26%", left: "62.3%" },
  fes: { top: "26%", left: "73.5%" },
  meknes: { top: "26.7%", left: "70.6%" },
  casablanca: { top: "28.9%", left: "57.8%" },
  "el jadida": { top: "29.4%", left: "55.8%" },
  "beni mellal": { top: "33.3%", left: "66.6%" },
  safi: { top: "33.5%", left: "52.2%" },
  marrakech: { top: "36.4%", left: "58.5%" },
  agadir: { top: "41.6%", left: "50%" },
  laayoune: { top: "55.7%", left: "33.2%" },
  dakhla: { top: "70.4%", left: "20.2%" },
};

// Accepts 26, "26", "26%", "120px"… and returns a valid CSS length.
const toCssPosition = (value?: string | number | null) => {
  if (value === null || value === undefined || value === "") return undefined;
  const str = String(value).trim();
  if (!str) return undefined;
  return /^-?\d+(\.\d+)?$/.test(str) ? `${str}%` : str;
};

type MapMarker = {
  id: CampusDocument["id"];
  city: string;
  mapLink?: string | null;
  top: string;
  left: string;
};

function MoroccoMap({ campuses }: { campuses: CampusDocument[] }) {
  const markers: MapMarker[] = [];
  for (const campus of campuses) {
    const fallback = CITY_COORDS[cityKey(campus.city ?? "")];
    const top = toCssPosition(campus.locationCoords?.top) ?? fallback?.top;
    const left = toCssPosition(campus.locationCoords?.left) ?? fallback?.left;
    if (!top || !left) continue;
    markers.push({
      id: campus.id,
      city: campus.city,
      mapLink: campus.mapLink,
      top,
      left,
    });
  }

  return (
    <div className="relative aspect-[4/5] w-full max-w-md rounded-3xl border border-slate-100 bg-white p-2 shadow-2xl lg:p-4">
      <img
        src="/UIB/morocco-map.png"
        alt="Carte du Maroc"
        className="h-full w-full object-contain mix-blend-multiply opacity-90"
      />
      {markers.map(({ id, city, mapLink, top, left }) => (
        <a
          key={id}
          href={mapLink || `#campus-${id}`}
          target={mapLink ? "_blank" : undefined}
          rel={mapLink ? "noopener noreferrer" : undefined}
          aria-label={city}
          style={{ top, left }}
          className="group absolute z-10 -translate-x-1/2 -translate-y-full text-[#00599C] hover:z-20 focus-visible:z-20"
        >
          <MapPin
            aria-hidden="true"
            className="h-8 w-8 fill-white drop-shadow-md transition-transform group-hover:-translate-y-1"
          />
          <span className="absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2 py-0.5 text-xs font-bold opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            {city}
          </span>
        </a>
      ))}
    </div>
  );
}

function CampusHero({ campuses }: { campuses: CampusDocument[] }) {
  return (
    <section className="relative overflow-hidden bg-white pb-24 pt-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <AnimatedReveal>
            <div className="max-w-3xl">
              <span className="mb-4 inline-block rounded-full bg-[#00599C]/5 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#00599C]">
                Nos Établissements
              </span>
              <h1 className="mt-3 text-5xl font-extrabold leading-[1.1] tracking-tight text-[#00599C] sm:text-6xl">
                Nos Campus &<br />
                <span className="text-slate-400">Écoles</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
                Découvrez les campus et les écoles de l'Université
                Internationale Bleu.
              </p>
            </div>
          </AnimatedReveal>
          <AnimatedReveal delay={0.2}>
            <div className="flex justify-center lg:justify-end">
              <MoroccoMap campuses={campuses} />
            </div>
          </AnimatedReveal>
        </div>
      </div>
    </section>
  );
}

function SchoolCard({ school }: { school: School }) {
  const linkClassName =
    "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-100 px-4 py-3.5 text-sm font-bold text-[#00599C] transition-colors hover:bg-[#00599C]/5";
  const search = new URLSearchParams({
    campus: school.campus,
    ecole: school.slug,
  });

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-[#00599C]/30 hover:shadow-xl">
      <div className="flex-1 p-8 pb-6">
        <h3 className="mb-4 text-2xl font-extrabold text-slate-900">
          {school.nom}
        </h3>
        {school.description && (
          <p className="text-base leading-relaxed text-slate-500">
            {school.description}
          </p>
        )}
      </div>
      <div className="mt-auto p-8 pt-0">
        {school.externalUrl ? (
          <a
            href={school.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClassName}
          >
            Découvrir l'école <ArrowRight className="h-4 w-4" />
          </a>
        ) : (
          <Link to={`/recherche?${search}`} className={linkClassName}>
            Voir les formations <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </article>
  );
}

function CampusSection({
  campus,
  city,
  schools,
  shaded,
}: {
  campus?: CampusDocument;
  city: string;
  schools: School[];
  shaded: boolean;
}) {
  const image = typeof campus?.image === "object" ? campus.image : null;
  const imageUrl = getImageUrl(image);
  const features = campus?.features?.filter(({ item }) => item?.trim()) ?? [];

  return (
    <section
      id={campus ? `campus-${campus.id}` : undefined}
      className={`scroll-mt-24 py-20 lg:py-28 ${shaded ? "bg-slate-50" : "bg-white"}`}
    >
      <div className="mx-auto max-w-7xl px-6">
        <AnimatedReveal>
          <div className="mb-14 flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-8">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-extrabold text-[#00599C]">
                {campus?.name || `Campus ${city}`}
              </h2>
              {campus?.description && (
                <p className="mt-2 text-slate-600">{campus.description}</p>
              )}
              {features.length > 0 && (
                <ul className="mt-4 list-inside list-disc space-y-1 text-slate-600">
                  {features.map(({ id, item }, index) => (
                    <li key={id ?? index}>{item}</li>
                  ))}
                </ul>
              )}
              {campus?.mapLink && (
                <a
                  href={campus.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#00599C] hover:underline"
                >
                  <MapPin className="h-4 w-4" /> Voir l'itinéraire
                </a>
              )}
            </div>
            {imageUrl && (
              <img
                src={imageUrl}
                alt={image?.alt || ""}
                loading="lazy"
                className="h-44 w-full rounded-xl object-cover sm:w-64"
              />
            )}
          </div>
        </AnimatedReveal>

        {schools.length > 0 && (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {schools.map((school, index) => (
              <AnimatedReveal key={school.id} delay={index * 0.1}>
                <SchoolCard school={school} />
              </AnimatedReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default function Campus() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["campuses-and-schools"],
    queryFn: async () => {
      const [campuses, schools] = await Promise.all([
        fetchCampuses(),
        fetchSchools(),
      ]);
      return { campuses, schools };
    },
  });

  const campuses = data?.campuses ?? [];
  const schoolsByCity = new Map<string, School[]>();
  for (const school of data?.schools ?? []) {
    if (!school.campus?.trim()) continue;
    const key = cityKey(school.campus);
    const schools = schoolsByCity.get(key) ?? [];
    schools.push(school);
    schoolsByCity.set(key, schools);
  }
  const campusCities = new Set(campuses.map(({ city }) => cityKey(city)));
  const otherCities = Array.from(schoolsByCity).filter(
    ([city]) => !campusCities.has(city),
  );

  return (
    <SmoothScroll>
      <div className="min-h-screen bg-white">
        <Header />
        <main>
          <CampusHero campuses={campuses} />
          {isPending && (
            <p role="status" className="px-6 py-16 text-center text-slate-600">
              Chargement des campus…
            </p>
          )}
          {isError && (
            <p role="alert" className="px-6 py-16 text-center text-slate-600">
              Impossible de charger les campus. Réessayez dans quelques
              instants.
            </p>
          )}
          {data && !campuses.length && !otherCities.length && (
            <p className="px-6 py-16 text-center text-slate-600">
              Aucun campus disponible.
            </p>
          )}
          {campuses.map((campus, index) => (
            <CampusSection
              key={campus.id}
              campus={campus}
              city={campus.city}
              schools={schoolsByCity.get(cityKey(campus.city)) ?? []}
              shaded={index % 2 === 0}
            />
          ))}
          {otherCities.map(([key, schools], index) => (
            <CampusSection
              key={key}
              city={schools[0].campus}
              schools={schools}
              shaded={(campuses.length + index) % 2 === 0}
            />
          ))}
        </main>
        <Footer />
      </div>
    </SmoothScroll>
  );
}
