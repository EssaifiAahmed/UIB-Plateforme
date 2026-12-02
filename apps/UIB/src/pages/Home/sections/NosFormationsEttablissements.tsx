import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, Landmark, Microscope, Computer } from "lucide-react";

export default function NosFormationsEttablissements() {
    const formations = [
        {
            title: "Faculté de Management & Business",
            icon: <Landmark className="w-12 h-12 text-[#00599C]" />,
            description: "Formez-vous aux enjeux du management moderne et de l'entrepreneuriat."
        },
        {
            title: "École de Santé Internationale",
            icon: <Microscope className="w-12 h-12 text-[#009B4D]" />,
            description: "Une formation d'excellence pour les futurs professionnels de la santé."
        },
        {
            title: "Ingénierie & Technologies Bleues",
            icon: <Computer className="w-12 h-12 text-[#00599C]" />,
            description: "Maîtrisez les technologies de demain et l'innovation durable."
        },
        {
            title: "Faculté des Sciences Humaines",
            icon: <GraduationCap className="w-12 h-12 text-[#009B4D]" />,
            description: "Développez une vision critique et globale des enjeux sociétaux."
        }
    ];

    return (
        <section className="py-24 bg-white">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <h2 className="text-4xl font-bold text-gray-900 mb-4">Nos Établissements & Formations</h2>
                    <div className="w-24 h-1 bg-[#00599C] mx-auto"></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {formations.map((f, i) => (
                        <Card key={i} className="hover:shadow-xl transition-shadow border-none bg-gray-50">
                            <CardHeader className="text-center pt-10">
                                <div className="flex justify-center mb-4">{f.icon}</div>
                                <CardTitle className="text-xl font-bold text-gray-800">{f.title}</CardTitle>
                            </CardHeader>
                            <CardContent className="text-center pb-10">
                                <p className="text-gray-600">{f.description}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </section>
    );
}
