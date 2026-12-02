import Header from "@/reusable_sections/Header";
import Footer from "@/reusable_sections/Footer";
import AnimatedReveal from "@/components/AnimatedReveal";
import { Users, Trophy, Coffee, Home, Music, Palette, CheckCircle2 } from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const detailedActivities = [
    {
        id: "sport",
        title: "Sport & Bien-être",
        subtitle: "Un esprit sain dans un corps sain",
        description: "À l'UIB, le sport fait partie intégrante de votre développement personnel. Nous mettons à votre disposition des infrastructures sportives de pointe et un programme complet d'activités encadrées par des professionnels.",
        points: [
            "Terrains omnisports (Football, Basket-ball, Volley-ball)",
            "Salles de fitness et de musculation équipées",
            "Tournois inter-campus et championnats universitaires",
            "Séances de Yoga et activités de bien-être"
        ],
        icon: <Trophy className="h-8 w-8 text-[#009B4D]" />,
        image: "/vie-etudiante/sport-bien-etre-gym.jpg",
        reverse: false
    },
    {
        id: "clubs",
        title: "Clubs & Associations",
        subtitle: "Révélez votre leadership et vos passions",
        description: "Engagez-vous dans la vie associative ! C'est l'occasion idéale de développer vos compétences en gestion de projet, de créer un réseau solide et de vivre des expériences humaines inoubliables au sein de notre communauté.",
        points: [
            "Clubs technologiques (Robotique, IT, Cybersécurité)",
            "Clubs associatifs et actions citoyennes (Bénévolat)",
            "Clubs de débat et de prise de parole en public",
            "Organisation d'événements et de hackathons"
        ],
        icon: <Users className="h-8 w-8 text-[#00599C]" />,
        image: "https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&q=80&w=1000",
        reverse: true
    },
    {
        id: "culture",
        title: "Événements Culturels",
        subtitle: "L'art et la culture au cœur du campus",
        description: "La vie universitaire à l'UIB est rythmée par une programmation culturelle riche et diversifiée. Laissez libre cours à votre créativité et participez à nos nombreux événements tout au long de l'année.",
        points: [
            "Ateliers artistiques (Théâtre, Musique, Peinture)",
            "Expositions d'art et conférences inspirantes",
            "Galas étudiants et soirées d'intégration",
            "Sorties culturelles et voyages d'études"
        ],
        icon: <Palette className="h-8 w-8 text-[#00599C]" />,
        image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80&w=1000",
        reverse: false
    }
];

const services = [
    { title: "Restauration", icon: <Coffee />, desc: "Cafétérias modernes proposant des menus équilibrés." },
    { title: "Résidences", icon: <Home />, desc: "Logements sécurisés à proximité immédiate des campus." },
    { title: "Événements", icon: <Music />, desc: "Soirées d'intégration, galas et conférences." }
];

export default function VieEstudiantine() {
    const { hash } = useLocation();

    useEffect(() => {
        if (hash) {
            setTimeout(() => {
                const id = hash.replace('#', '');
                const element = document.getElementById(id);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                }
            }, 100);
        } else {
            window.scrollTo(0, 0);
        }
    }, [hash]);

    return (
        <div className="min-h-screen bg-white">
            <Header />
            <main>
                {/* Hero Section */}
                <section className="relative h-[400px] md:h-[500px] flex items-center justify-center overflow-hidden">
                    <img 
                        src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=1920" 
                        className="absolute inset-0 w-full h-full object-cover"
                        alt="Vie Étudiante à l'UIB"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/40" />
                    <div className="relative z-10 text-center container mx-auto px-6">
                        <AnimatedReveal>
                            <h1 className="text-5xl md:text-6xl font-black text-white mb-6 tracking-tight">Vie Étudiante à l'UIB</h1>
                            <p className="text-xl text-white/90 max-w-3xl mx-auto font-light leading-relaxed">
                                Découvrez un environnement dynamique où l'épanouissement personnel rencontre l'excellence académique. L'apprentissage dépasse largement les salles de classe.
                            </p>
                        </AnimatedReveal>
                    </div>
                </section>

                {/* Detailed Activities Sections */}
                <section className="py-20 bg-slate-50 space-y-32">
                    {detailedActivities.map((act, i) => (
                        <div key={i} id={act.id} className="scroll-mt-32">
                            <div className="container mx-auto px-6 max-w-7xl">
                                <AnimatedReveal>
                                    <div className={`flex flex-col gap-12 lg:gap-20 ${act.reverse ? 'lg:flex-row-reverse' : 'lg:flex-row'} items-center`}>
                                        
                                        {/* Image Block */}
                                        <div className="w-full lg:w-1/2 relative group">
                                            <div className={`absolute inset-0 bg-[#00599C] rounded-[40px] opacity-10 translate-y-6 ${act.reverse ? '-translate-x-6' : 'translate-x-6'} transition-transform group-hover:translate-x-0 group-hover:translate-y-0`} />
                                            <div className="relative rounded-[40px] overflow-hidden shadow-2xl aspect-[4/3]">
                                                <img 
                                                    src={act.image} 
                                                    alt={act.title} 
                                                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                                                />
                                            </div>
                                        </div>

                                        {/* Content Block */}
                                        <div className="w-full lg:w-1/2 space-y-8">
                                            <div>
                                                <div className="mb-4 inline-flex items-center justify-center p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
                                                    {act.icon}
                                                </div>
                                                <h2 className="text-4xl font-extrabold text-slate-900 mb-2">{act.title}</h2>
                                                <p className="text-[#009B4D] font-bold uppercase tracking-widest text-sm">{act.subtitle}</p>
                                            </div>
                                            
                                            <p className="text-lg text-slate-600 leading-relaxed text-justify">
                                                {act.description}
                                            </p>
                                            
                                            <ul className="space-y-4 pt-4 border-t border-slate-200">
                                                {act.points.map((point, pIdx) => (
                                                    <li key={pIdx} className="flex items-start gap-4 text-slate-700 font-medium">
                                                        <CheckCircle2 className="h-6 w-6 text-[#00599C] shrink-0" />
                                                        <span>{point}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </AnimatedReveal>
                            </div>
                        </div>
                    ))}
                </section>

                {/* Campus Services */}
                <section className="py-24 bg-white border-t border-slate-100">
                    <div className="container mx-auto px-6 max-w-7xl">
                        <AnimatedReveal>
                            <div className="grid lg:grid-cols-2 gap-16 items-center">
                                <div>
                                    <span className="text-[#00599C] font-bold uppercase tracking-widest text-sm">Infrastructures</span>
                                    <h2 className="text-4xl font-extrabold text-slate-900 mb-6 mt-2">Services & Cadre de Vie</h2>
                                    <p className="text-slate-600 text-lg mb-10 leading-relaxed text-justify">
                                        Nous mettons tout en œuvre pour que votre passage à l'UIB soit une expérience inoubliable. Nos campus sont pensés comme de véritables lieux de vie offrant des services de proximité de haute qualité pour garantir votre confort au quotidien.
                                    </p>
                                    <div className="space-y-8">
                                        {services.map((item, i) => (
                                            <div key={i} className="flex items-start gap-5 p-6 rounded-2xl border border-slate-100 bg-slate-50 hover:border-[#00599C]/30 hover:bg-blue-50/50 transition-colors">
                                                <div className="p-4 bg-white shadow-sm rounded-xl text-[#00599C]">
                                                    {item.icon}
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-slate-900 text-lg mb-1">{item.title}</h4>
                                                    <p className="text-slate-600">{item.desc}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="relative lg:pl-10">
                                    <img 
                                        src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=800" 
                                        className="rounded-[40px] shadow-2xl w-full"
                                        alt="Campus Life"
                                    />
                                    <div className="absolute -bottom-10 -left-6 bg-[#009B4D] text-white p-8 rounded-[30px] hidden md:block shadow-xl">
                                        <p className="text-4xl font-black mb-1">100%</p>
                                        <p className="text-sm opacity-90 uppercase font-bold tracking-widest">Épanouissement</p>
                                    </div>
                                </div>
                            </div>
                        </AnimatedReveal>
                    </div>
                </section>
            </main>
            <Footer />
        </div>
    );
}
