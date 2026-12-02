import { Link } from "react-router-dom";

export default function VieEstudiantine() {
    const activities = [
        { title: "Sport & Bien-être", link: "/vie-estudiantine#sport", image: "/vie-etudiante/sport-bien-etre-gym.jpg" },
        { title: "Clubs & Associations", link: "/vie-estudiantine#clubs", image: "https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=800&auto=format&fit=crop&q=60" },
        { title: "Événements Culturels", link: "/vie-estudiantine#culture", image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&auto=format&fit=crop&q=60" },
    ];

    return (
        <section className="py-24 bg-gray-50">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <h2 className="text-4xl font-bold text-gray-900 mb-4">Vie Étudiante à l'UIB</h2>
                    <p className="text-gray-600 max-w-2xl mx-auto">
                        Découvrez un environnement dynamique où l'apprentissage dépasse les salles de classe.
                    </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {activities.map((a, i) => (
                        <Link to={a.link} key={i}>
                            <div className="overflow-hidden rounded-2xl shadow-lg group hover:-translate-y-2 transition-all duration-300 h-full cursor-pointer">
                                <div className="relative h-64">
                                    <img src={a.image} alt={a.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                    <div className="absolute inset-0 bg-black/30 group-hover:bg-black/50 transition-colors"></div>
                                    <div className="absolute bottom-6 left-6 text-white text-2xl font-bold">
                                        {a.title}
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}
