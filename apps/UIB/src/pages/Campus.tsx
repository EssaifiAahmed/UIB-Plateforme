import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import SmoothScroll from '../components/SmoothScroll';
import AnimatedReveal from '../components/AnimatedReveal';
import Header from '../reusable_sections/Header';
import Footer from '../reusable_sections/Footer';

const mohammediaEcoles = [
  {
    name: 'SUPTECH Santé',
    slug: 'suptech-sante',
    url: 'https://suptech-sante.ma/',
    description: "Pôle d'excellence en génie biomédical et sciences infirmières. Forme les professionnels de santé de demain avec une expertise technique de pointe."
  },
  {
    name: 'SUPTECH Environnement',
    slug: 'suptech-environnement',
    url: 'https://www.suptech-environnement.ma/',
    description: "Dédié au développement durable et aux sciences environnementales pour relever les défis écologiques contemporains."
  },
  {
    name: 'SUPTECH Sciences Informatique',
    slug: 'sciences-informatique',
    url: 'https://www.suptech-sciences-informatiques.ma/',
    description: "Ingénierie digitale, intelligence artificielle et cybersécurité. Prépare aux métiers du numérique au cœur de l'innovation."
  }
];

const essaouiraEcoles = [
  {
    name: 'SUPTECH Santé',
    slug: 'suptech-sante-essaouira',
    url: 'https://suptech-sante.ma/',
    description: "Extension de notre expertise en santé sur la côte atlantique, offrant des formations d'excellence en soins et technologies médicales."
  },
  {
    name: 'Faculté de Métiers de Santé',
    slug: 'faculte-metiers-sante',
    url: '#',
    description: "Une faculté dédiée à la professionnalisation et à la spécialisation dans les métiers paramédicaux et de support à la santé."
  }
];

const sidiBennourEcoles = [
  {
    name: 'SUPTECH Santé',
    slug: 'suptech-sante-sidi-bennour',
    url: 'https://suptech-sante.ma/',
    description: "Un pôle de formation de proximité dédié aux sciences de la santé pour répondre aux besoins croissants de la région de Sidi Bennour."
  }
];

function MoroccoMap() {
  return (
    <div className="relative aspect-[4/5] w-full max-w-md overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-2xl p-2 lg:p-4">
      <img
        src="/UIB/morocco-map.png"
        alt="Carte du Maroc"
        className="h-full w-full object-contain mix-blend-multiply opacity-90"
      />

      {/* Mohammedia Pin */}
      <div className="absolute left-[215px] top-[140px]">
        <AnimatedReveal delay={0.4}>
          <a
            href="https://maps.app.goo.gl/ffJKwqWFfsvqSYLT7"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col items-center transition-all hover:-translate-y-1"
          >
            <div className="absolute left-[20px] top-[0px]">
              <div className="absolute -inset-2 left-[-21px] top-[2px] animate-ping rounded-full bg-[#00599C] opacity-20" />
              <MapPin className="h-8 w-8 text-[#00599C] fill-white" />
            </div>
            <span className="absolute left-[-8px] top-[28px] mt-1 rounded-lg border border-slate-100 bg-white/80 px-2 py-0.5 text-[9px] font-black uppercase tracking-tighter text-[#00599C] shadow-sm backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100 group-hover:bg-[#00599C] group-hover:text-white">
              Mohammédia
            </span>
          </a>
        </AnimatedReveal>
      </div>

      {/* Sidi Bennour Pin */}
      <div className="absolute left-[195px] top-[168px]">
        <AnimatedReveal delay={0.5}>
          <a
            href="#"
            className="group flex flex-col items-center transition-all hover:-translate-y-1"
          >
            <div className="relative">
              <div className="absolute -inset-2 animate-ping rounded-full bg-[#00599C] opacity-10" />
              <MapPin className="h-7 w-7 text-[#00599C] fill-white" />
            </div>
            <span className="mt-1 rounded-lg border border-slate-100 bg-white/80 px-2 py-0.5 text-[8px] font-black uppercase tracking-tighter text-[#00599C] shadow-sm backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100 group-hover:bg-[#00599C] group-hover:text-white">
              Sidi Bennour
            </span>
          </a>
        </AnimatedReveal>
      </div>

      {/* Essaouira Pin */}
      <div className="absolute left-[183px] top-[195px]">
        <AnimatedReveal delay={0.6}>
          <a
            href="https://maps.app.goo.gl/DdzcLjr6MaXiAr9x6"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col items-center transition-all hover:-translate-y-1"
          >
            <div className="relative">
              <div className="absolute -inset-2 animate-ping rounded-full bg-[#009B4D] opacity-20" />
              <MapPin className="h-8 w-8 text-[#009B4D] fill-white" />
            </div>
            <span className="mt-1 rounded-lg border border-slate-100 bg-white/80 px-2 py-0.5 text-[9px] font-black uppercase tracking-tighter text-[#00599C] shadow-sm backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100 group-hover:bg-[#009B4D] group-hover:text-white">
              Essaouira
            </span>
          </a>
        </AnimatedReveal>
      </div>

      <div className="absolute bottom-4 left-0 right-0">
        <p className="text-center text-[9px] font-bold uppercase tracking-widest text-[#00599C]/40">
          Cliquez sur un marqueur pour voir l'itinéraire
        </p>
      </div>
    </div>
  );
}

function CampusHero() {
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
                L'Université Internationale Bleu déploie ses activités sur trois campus stratégiques
                et six grandes écoles thématiques, chacune ancrée dans son domaine d'excellence.
              </p>
            </div>
          </AnimatedReveal>

          <AnimatedReveal delay={0.2}>
            <div className="flex justify-center lg:justify-end">
              <MoroccoMap />
            </div>
          </AnimatedReveal>
        </div>
      </div>
    </section>
  );
}

function MohammediaCampus() {
  return (
    <section className="bg-slate-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <AnimatedReveal>
          <div className="mb-14 flex items-end justify-between border-b border-slate-200 pb-8">
            <div>
              <h2 className="text-3xl font-extrabold text-[#00599C]">Campus Mohammedia</h2>
              <p className="mt-2 text-slate-500">MH6V+RGJ, Mohammédia — Siège Principal</p>
            </div>
            <span className="hidden rounded-full bg-[#00599C] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white sm:inline-block">
              Pôle Principal
            </span>
          </div>
        </AnimatedReveal>

        <div className="grid gap-8 lg:grid-cols-3">
          {mohammediaEcoles.map((ecole, i) => (
            <AnimatedReveal key={ecole.name} delay={i * 0.1}>
              <div className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-[#00599C]/30 hover:shadow-xl">
                <div className="flex-1 p-8 pb-6">
                  <h3 className="mb-4 text-2xl font-extrabold text-slate-900">{ecole.name}</h3>
                  <p className="text-base leading-relaxed text-slate-500">{ecole.description}</p>
                </div>
                <div className="mt-auto p-8 pt-0">
                  <a
                    href={ecole.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-100 px-4 py-3.5 text-sm font-bold text-[#00599C] transition-colors hover:bg-[#00599C]/5 hover:text-[#00599C]"
                  >
                    Découvrir l'école
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </AnimatedReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function EssaouiraCampus() {
  return (
    <section className="bg-white py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <AnimatedReveal>
          <div className="mb-14 flex items-end justify-between border-b border-slate-200 pb-8">
            <div>
              <h2 className="text-3xl font-extrabold text-slate-900">Campus Essaouira</h2>
              <p className="mt-2 text-slate-500">R9F6+9F3, Essaouira — Pôle Annexe</p>
            </div>
          </div>
        </AnimatedReveal>

        <div className="grid gap-8 lg:grid-cols-2">
          {essaouiraEcoles.map((ecole, i) => (
            <AnimatedReveal key={ecole.name} delay={i * 0.1}>
              <div className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-[#009B4D]/30 hover:shadow-xl">
                <div className="flex-1 p-8 pb-6">
                  <h3 className="mb-4 text-2xl font-extrabold text-slate-900">{ecole.name}</h3>
                  <p className="text-base leading-relaxed text-slate-500">{ecole.description}</p>
                </div>
                <div className="mt-auto p-8 pt-0">
                  <a
                    href={ecole.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-100 px-4 py-3.5 text-sm font-bold text-[#009B4D] transition-colors hover:bg-[#009B4D]/5 hover:text-[#009B4D]"
                  >
                    Découvrir l'école
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </AnimatedReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function SidiBennourCampus() {
  return (
    <section className="bg-slate-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <AnimatedReveal>
          <div className="mb-14 flex items-end justify-between border-b border-slate-200 pb-8">
            <div>
              <h2 className="text-3xl font-extrabold text-[#00599C]">Campus Sidi Bennour</h2>
              <p className="mt-2 text-slate-500">Sidi Bennour — Pôle Santé de Proximité</p>
            </div>
          </div>
        </AnimatedReveal>

        <div className="grid gap-8 lg:grid-cols-3">
          {sidiBennourEcoles.map((ecole, i) => (
            <AnimatedReveal key={ecole.name} delay={i * 0.1}>
              <div className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-[#00599C]/30 hover:shadow-xl">
                <div className="flex-1 p-8 pb-6">
                  <h3 className="mb-4 text-2xl font-extrabold text-slate-900">{ecole.name}</h3>
                  <p className="text-base leading-relaxed text-slate-500">{ecole.description}</p>
                </div>
                <div className="mt-auto p-8 pt-0">
                  <a
                    href={ecole.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-100 px-4 py-3.5 text-sm font-bold text-[#00599C] transition-colors hover:bg-[#00599C]/5 hover:text-[#00599C]"
                  >
                    Découvrir l'école
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </AnimatedReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Campus() {
  return (
    <SmoothScroll>
      <div className="min-h-screen bg-white">
        <Header />
        <main>
          <CampusHero />
          <MohammediaCampus />
          <EssaouiraCampus />
          <SidiBennourCampus />
        </main>
        <Footer />
      </div>
    </SmoothScroll>
  );
}
